import {
  collection,
  query,
  where,
  getDocs,
  setDoc,
  updateDoc,
  doc,
  getDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getFirebase } from "../firebase";
import { verifyPasscode } from "../passcode";
import type { SubAdminDoc, SaasStudent, SaasPayment } from "./types";

export async function findSubAdminByEmail(email: string): Promise<SubAdminDoc | null> {
  const { db } = getFirebase();
  const q = query(collection(db, "subAdmins"), where("email", "==", email.toLowerCase().trim()));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { uid: d.id, ...(d.data() as Omit<SubAdminDoc, "uid">) };
}

export async function loginSubAdmin(
  email: string,
  passcode: string
): Promise<SubAdminDoc | null> {
  const sa = await findSubAdminByEmail(email);
  if (!sa) return null;
  if (sa.status !== "active") return null;
  const ok = await verifyPasscode(passcode, sa.masterPasscodeHash);
  if (!ok) return null;
  const { db } = getFirebase();
  await updateDoc(doc(db, "subAdmins", sa.uid), { lastLogin: serverTimestamp() });
  return sa;
}

export async function getSubAdminDoc(uid: string): Promise<SubAdminDoc | null> {
  const { db } = getFirebase();
  const snap = await getDoc(doc(db, "subAdmins", uid));
  return snap.exists() ? ({ uid, ...(snap.data() as Omit<SubAdminDoc, "uid">) }) : null;
}

/**
 * Ensures a `subAdmins/{uid}` document exists for a Firebase-authenticated
 * lab owner. Used by email/password and Google sign-in flows so each
 * authenticated user automatically owns a single lab.
 */
export async function ensureSubAdminFromAuth(
  uid: string,
  email: string,
  displayName?: string | null
): Promise<SubAdminDoc> {
  const { db } = getFirebase();
  const ref = doc(db, "subAdmins", uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return { uid, ...(snap.data() as Omit<SubAdminDoc, "uid">) };
  }

  const data: Omit<SubAdminDoc, "uid"> = {
    labName: displayName ? `${displayName}'s Lab` : "My Library",
    ownerName: displayName || email.split("@")[0] || "Owner",
    email: email.toLowerCase().trim(),
    phone: "",
    adminUid: uid, // self-owned (no super-admin)
    masterPasscodeHash: "",
    customPrice: null,
    customOverdueThreshold: null,
    customLateFee: null,
    totalSeats: 60,
    status: "active",
    createdAt: new Date(),
  };
  await setDoc(ref, { ...data, createdAt: serverTimestamp(), lastLogin: serverTimestamp() });
  return { uid, ...data };
}

export async function updateSubAdminSettings(
  uid: string,
  patch: Partial<Pick<SubAdminDoc, "customPrice" | "customOverdueThreshold" | "customLateFee" | "labName" | "ownerName" | "phone">>
): Promise<void> {
  const { db } = getFirebase();
  await updateDoc(doc(db, "subAdmins", uid), patch);
}

export async function listStudentsForSubAdmin(subAdminUid: string): Promise<SaasStudent[]> {
  const { db } = getFirebase();
  const q = query(collection(db, "students"), where("subAdminUid", "==", subAdminUid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<SaasStudent, "uid">) }));
}

export interface AddStudentInput {
  name: string;
  phone: string;
  email: string;
  seatNumber: number | null;
  joiningDate: string;
  monthlyFee: number;
}

export async function addStudent(
  subAdminUid: string,
  adminUid: string,
  input: AddStudentInput
): Promise<string> {
  const { db } = getFirebase();
  const uid = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const data: Omit<SaasStudent, "uid"> = {
    subAdminUid,
    adminUid,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    seatNumber: input.seatNumber,
    joiningDate: input.joiningDate,
    monthlyFee: input.monthlyFee,
    status: "active",
    payments: [],
    currentMonthPaid: false,
    lastPaymentDate: null,
    daysOverdue: 0,
    isLocked: false,
    lockPasscodeEntered: false,
    createdAt: new Date(),
  };
  await setDoc(doc(db, "students", uid), { ...data, createdAt: serverTimestamp() });
  return uid;
}

export async function updateStudent(
  uid: string,
  patch: Partial<SaasStudent>
): Promise<void> {
  const { db } = getFirebase();
  await updateDoc(doc(db, "students", uid), patch as Record<string, unknown>);
}

export async function deleteStudent(uid: string): Promise<void> {
  const { db } = getFirebase();
  await deleteDoc(doc(db, "students", uid));
}

export interface MarkPaymentInput {
  month: string; // YYYY-MM
  fee: number;
  lateFee?: number;
  amount: number;
  mode: "Cash" | "Online" | "Cheque";
}

export async function markPayment(
  studentUid: string,
  input: MarkPaymentInput
): Promise<void> {
  const { db } = getFirebase();
  const ref = doc(db, "students", studentUid);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Student not found");
  const student = snap.data() as Omit<SaasStudent, "uid">;
  const payments: SaasPayment[] = [
    ...(student.payments || []),
    {
      month: input.month,
      originalFee: input.fee,
      lateFee: input.lateFee || 0,
      totalFee: input.fee + (input.lateFee || 0),
      paid: true,
      paidDate: new Date(),
      amount: input.amount,
      mode: input.mode,
      receiptId: `REC_${Date.now()}`,
    },
  ];
  await updateDoc(ref, {
    payments,
    currentMonthPaid: true,
    lastPaymentDate: new Date(),
    daysOverdue: 0,
    isLocked: false,
    lockPasscodeEntered: false,
  });
}
