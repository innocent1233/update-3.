import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import {
  Student,
  AppSettings,
  getStudents,
  saveStudents,
  getSettings,
  saveSettings,
  generateId,
  getPaymentStatus,
  getDaysOverdue,
  getLastPaymentDate,
  getMonthPaymentStatus,
  calculateLateFee,
  getOutstandingMonths,
  defaultSettings,
  Payment,
} from "@/lib/store";
import {
  collection,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  serverTimestamp,
  getDoc,
  writeBatch,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import {
  saasStudentToSolo,
  soloPaymentToSaas,
  soloStudentToSaasFields,
} from "@/lib/saas/mappers";
import type { SaasStudent, SaasPayment, SubAdminDoc } from "@/lib/saas/types";
import { toast } from "sonner";

function explainFirestoreError(action: string, e: unknown) {
  const code = (e as { code?: string })?.code || "";
  const msg = (e as { message?: string })?.message || String(e);
  console.error(`[StudyLab] ${action} firebase error`, e);
  if (code === "permission-denied" || /insufficient permissions/i.test(msg)) {
    toast.error(
      "Could not save: Firestore permission denied. Update Firestore Security Rules (see FIREBASE_SETUP.md) and try again.",
      { duration: 8000 }
    );
  } else {
    toast.error(`${action} failed: ${msg}`);
  }
}

interface StudyLabContextType {
  students: Student[];
  settings: AppSettings;
  addStudent: (s: Omit<Student, "id" | "payments">) => void;
  updateStudent: (id: string, s: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  addPayment: (studentId: string, payment: Omit<Payment, "id">) => void;
  bulkAddPayment: (studentIds: string[], payment: Omit<Payment, "id">) => void;
  updateSettings: (s: AppSettings) => void;
  importData: (students: Student[], settings: AppSettings) => void;
  getStatus: (s: Student) => "Paid" | "Unpaid" | "Overdue";
  getMonthStatus: (s: Student, year: number, month: number) => "Paid" | "Unpaid" | "Overdue" | "N/A";
  getOverdue: (s: Student) => number;
  getLastPay: (s: Student) => string | null;
  getLateFee: (s: Student) => number;
  getOutstanding: (s: Student) => ReturnType<typeof getOutstandingMonths>;
  isSeatTaken: (seat: number, excludeId?: string) => boolean;
  stats: {
    totalStudents: number;
    paidCount: number;
    unpaidCount: number;
    overdueCount: number;
    totalRevenue: number;
    pendingRevenue: number;
    occupiedSeats: number;
    totalLateFees: number;
  };
}

const StudyLabContext = createContext<StudyLabContextType | null>(null);

type ProviderProps =
  | { children: React.ReactNode; source?: "local" }
  | { children: React.ReactNode; source: "firebase"; subAdminUid: string; adminUid?: string };

export function StudyLabProvider(props: ProviderProps) {
  const source = props.source || "local";
  const subAdminUid = source === "firebase" ? (props as { subAdminUid: string }).subAdminUid : null;
  const adminUid = source === "firebase" ? (props as { adminUid?: string }).adminUid || "" : "";

  const [students, setStudents] = useState<Student[]>(source === "local" ? getStudents() : []);
  const [settings, setSettingsState] = useState<AppSettings>(source === "local" ? getSettings() : defaultSettings);
  const [extraSettings, setExtraSettings] = useState<Partial<AppSettings>>({});

  // ============ LOCAL MODE: persist to localStorage ============
  useEffect(() => {
    if (source !== "local") return;
    saveStudents(students);
  }, [students, source]);

  // ============ FIREBASE MODE: live snapshots ============
  useEffect(() => {
    if (source !== "firebase" || !subAdminUid) return;
    const { db } = getFirebase();

    // Students live query
    const qStu = query(collection(db, "students"), where("subAdminUid", "==", subAdminUid));
    const unsubStu = onSnapshot(qStu, (snap) => {
      const list: Student[] = snap.docs.map((d) =>
        saasStudentToSolo({ uid: d.id, ...(d.data() as Omit<SaasStudent, "uid">) })
      );
      setStudents(list);
    }, (err) => console.error("[StudyLab] students snapshot error", err));

    // Sub-admin doc → settings
    const unsubSa = onSnapshot(doc(db, "subAdmins", subAdminUid), (snap) => {
      if (!snap.exists()) return;
      const sa = snap.data() as Omit<SubAdminDoc, "uid">;
      setSettingsState((prev) => ({
        ...prev,
        labName: sa.labName || prev.labName,
        totalSeats: sa.totalSeats || prev.totalSeats,
        overdueDays: sa.customOverdueThreshold ?? prev.overdueDays,
        lateFee: {
          ...prev.lateFee,
          enabled: (sa.customLateFee ?? 0) > 0,
          amount: sa.customLateFee ?? prev.lateFee.amount,
        },
      }));
    }, (err) => console.error("[StudyLab] subAdmin snapshot error", err));

    // Extra settings sub-doc (notifications, dueDate, portal, lateFee details)
    const unsubMeta = onSnapshot(doc(db, "subAdmins", subAdminUid, "meta", "settings"), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as Partial<AppSettings>;
      setExtraSettings(data);
      setSettingsState((prev) => ({
        ...prev,
        dueDate: data.dueDate ?? prev.dueDate,
        notifications: data.notifications ?? prev.notifications,
        studentPortalEnabled: data.studentPortalEnabled ?? prev.studentPortalEnabled,
        lateFee: {
          ...prev.lateFee,
          afterDays: data.lateFee?.afterDays ?? prev.lateFee.afterDays,
          compound: data.lateFee?.compound ?? prev.lateFee.compound,
        },
      }));
    }, (err) => {
      // Permission-denied is expected before the meta doc exists; ignore quietly.
      const code = (err as { code?: string })?.code;
      if (code !== "permission-denied" && code !== "not-found") {
        console.error("[StudyLab] meta snapshot error", err);
      }
    });

    return () => {
      unsubStu();
      unsubSa();
      unsubMeta();
    };
  }, [source, subAdminUid]);

  const addStudent = useCallback(
    (s: Omit<Student, "id" | "payments">) => {
      if (source === "local") {
        setStudents((prev) => [...prev, { ...s, id: generateId(), payments: [] }]);
        return;
      }
      // firebase — write to /students with subAdminUid + adminUid set.
      const { db } = getFirebase();
      const uid = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const data = {
        subAdminUid: subAdminUid ?? "",
        adminUid,
        name: s.name,
        phone: s.phone,
        email: s.email,
        seatNumber: s.seat ?? null,
        joiningDate: s.joiningDate,
        monthlyFee: s.monthlyFee,
        status: s.status === "Active" ? "active" : "inactive",
        payments: [],
        currentMonthPaid: false,
        lastPaymentDate: null,
        daysOverdue: 0,
        isLocked: false,
        lockPasscodeEntered: false,
        pinHash: s.pin ?? null,
        createdAt: serverTimestamp(),
      };
      setDoc(doc(db, "students", uid), data).catch((e) =>
        explainFirestoreError("Add student", e)
      );
    },
    [source, subAdminUid, adminUid]
  );

  const updateStudent = useCallback(
    (id: string, updates: Partial<Student>) => {
      if (source === "local") {
        setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
        return;
      }
      const { db } = getFirebase();
      const fields = soloStudentToSaasFields(updates);
      updateDoc(doc(db, "students", id), fields as Record<string, unknown>).catch((e) =>
        explainFirestoreError("Update student", e)
      );
    },
    [source]
  );

  const deleteStudent = useCallback(
    (id: string) => {
      if (source === "local") {
        setStudents((prev) => prev.filter((s) => s.id !== id));
        return;
      }
      const { db } = getFirebase();
      deleteDoc(doc(db, "students", id)).catch((e) =>
        explainFirestoreError("Delete student", e)
      );
    },
    [source]
  );

  const addPayment = useCallback(
    (studentId: string, payment: Omit<Payment, "id">) => {
      if (source === "local") {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === studentId
              ? { ...s, payments: [...s.payments, { ...payment, id: generateId() }] }
              : s
          )
        );
        return;
      }
      const { db } = getFirebase();
      (async () => {
        try {
          const ref = doc(db, "students", studentId);
          const snap = await getDoc(ref);
          if (!snap.exists()) return;
          const data = snap.data() as Omit<SaasStudent, "uid">;
          const sp: SaasPayment = soloPaymentToSaas(payment, data.monthlyFee);
          await updateDoc(ref, {
            payments: [...(data.payments || []), sp],
            currentMonthPaid: true,
            lastPaymentDate: new Date(),
            daysOverdue: 0,
            isLocked: false,
          });
        } catch (e) {
          explainFirestoreError("Record payment", e);
        }
      })();
    },
    [source]
  );

  const bulkAddPayment = useCallback(
    (studentIds: string[], payment: Omit<Payment, "id">) => {
      if (source === "local") {
        setStudents((prev) =>
          prev.map((s) =>
            studentIds.includes(s.id)
              ? { ...s, payments: [...s.payments, { ...payment, id: generateId() }] }
              : s
          )
        );
        return;
      }
      const { db } = getFirebase();
      (async () => {
        try {
          const batch = writeBatch(db);
          for (const id of studentIds) {
            const ref = doc(db, "students", id);
            const snap = await getDoc(ref);
            if (!snap.exists()) continue;
            const data = snap.data() as Omit<SaasStudent, "uid">;
            const sp = soloPaymentToSaas(payment, data.monthlyFee);
            batch.update(ref, {
              payments: [...(data.payments || []), sp],
              currentMonthPaid: true,
              lastPaymentDate: new Date(),
              daysOverdue: 0,
              isLocked: false,
            });
          }
          await batch.commit();
        } catch (e) {
          explainFirestoreError("Bulk payment", e);
        }
      })();
    },
    [source]
  );

  const updateSettingsFn = useCallback(
    (s: AppSettings) => {
      if (source === "local") {
        setSettingsState(s);
        saveSettings(s);
        return;
      }
      const { db } = getFirebase();
      setSettingsState(s); // optimistic
      // firebase (sub-admin) — split between subAdmin doc and meta sub-doc
      const subAdminPatch = {
        labName: s.labName,
        totalSeats: s.totalSeats,
        customOverdueThreshold: s.overdueDays,
        customLateFee: s.lateFee.enabled ? s.lateFee.amount : 0,
      };
      const metaPatch: Partial<AppSettings> = {
        dueDate: s.dueDate,
        notifications: s.notifications,
        studentPortalEnabled: s.studentPortalEnabled,
        lateFee: s.lateFee,
      };
      updateDoc(doc(db, "subAdmins", subAdminUid!), subAdminPatch).catch((e) =>
        explainFirestoreError("Update settings", e)
      );
      setDoc(doc(db, "subAdmins", subAdminUid!, "meta", "settings"), metaPatch, { merge: true }).catch(
        (e) => explainFirestoreError("Update settings (meta)", e)
      );
    },
    [source, subAdminUid, adminUid]
  );

  const importData = useCallback(
    (stu: Student[], sett: AppSettings) => {
      if (source === "local") {
        setStudents(stu);
        setSettingsState(sett);
        saveSettings(sett);
        return;
      }
      // Firebase import: not supported via this generic API; SaasBackup handles its own import flow.
      console.warn("[StudyLab] importData not supported in firebase mode; use SaasBackup page.");
    },
    [source]
  );

  const getStatus = useCallback(
    (s: Student) => getPaymentStatus(s, settings.overdueDays),
    [settings.overdueDays]
  );

  const getMonthStatus = useCallback(
    (s: Student, year: number, month: number) =>
      getMonthPaymentStatus(s, year, month, settings.overdueDays),
    [settings.overdueDays]
  );

  const getOverdue = useCallback((s: Student) => getDaysOverdue(s), []);
  const getLastPay = useCallback((s: Student) => getLastPaymentDate(s), []);
  const getLateFee = useCallback((s: Student) => calculateLateFee(s, settings), [settings]);
  const getOutstanding = useCallback(
    (s: Student) => getOutstandingMonths(s, settings),
    [settings]
  );

  const isSeatTaken = useCallback(
    (seat: number, excludeId?: string) =>
      students.some((s) => s.seat === seat && s.id !== excludeId && s.status === "Active"),
    [students]
  );

  const activeStudents = students.filter((s) => s.status === "Active");
  const paidCount = activeStudents.filter((s) => getStatus(s) === "Paid").length;
  const overdueCount = activeStudents.filter((s) => getStatus(s) === "Overdue").length;
  const unpaidCount = activeStudents.length - paidCount;

  const now = new Date();
  const cm = now.getMonth();
  const cy = now.getFullYear();

  const totalRevenue = activeStudents.reduce((sum, s) => {
    const paid = s.payments
      .filter((p) => {
        const d = new Date(p.date);
        return d.getMonth() === cm && d.getFullYear() === cy;
      })
      .reduce((a, p) => a + p.amount, 0);
    return sum + paid;
  }, 0);

  const pendingRevenue = activeStudents
    .filter((s) => getStatus(s) !== "Paid")
    .reduce((sum, s) => sum + s.monthlyFee, 0);

  const occupiedSeats = activeStudents.filter((s) => s.seat).length;

  const totalLateFees = activeStudents.reduce((sum, s) => sum + getLateFee(s), 0);

  const stats = {
    totalStudents: activeStudents.length,
    paidCount,
    unpaidCount,
    overdueCount,
    totalRevenue,
    pendingRevenue,
    occupiedSeats,
    totalLateFees,
  };

  return (
    <StudyLabContext.Provider
      value={{
        students,
        settings,
        addStudent,
        updateStudent,
        deleteStudent,
        addPayment,
        bulkAddPayment,
        updateSettings: updateSettingsFn,
        importData,
        getStatus,
        getMonthStatus,
        getOverdue,
        getLastPay,
        getLateFee,
        getOutstanding,
        isSeatTaken,
        stats,
      }}
    >
      {props.children}
    </StudyLabContext.Provider>
  );
}

export function useStudyLab() {
  const ctx = useContext(StudyLabContext);
  if (!ctx) throw new Error("useStudyLab must be used within StudyLabProvider");
  return ctx;
}
