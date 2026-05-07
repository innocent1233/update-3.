import { doc, updateDoc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { getFirebase } from "../firebase";
import { verifyPasscode } from "../passcode";
import type { SaasStudent, SubAdminDoc } from "./types";

export async function isStudentLocked(studentUid: string): Promise<boolean> {
  const { db } = getFirebase();
  const snap = await getDoc(doc(db, "students", studentUid));
  return snap.exists() ? !!(snap.data() as SaasStudent).isLocked : false;
}

export async function verifySubAdminPasscode(
  subAdminUid: string,
  enteredPasscode: string
): Promise<boolean> {
  const { db } = getFirebase();
  const snap = await getDoc(doc(db, "subAdmins", subAdminUid));
  if (!snap.exists()) return false;
  const sa = snap.data() as SubAdminDoc;
  return verifyPasscode(enteredPasscode, sa.masterPasscodeHash);
}

export async function unlockStudent(studentUid: string): Promise<void> {
  const { db } = getFirebase();
  await updateDoc(doc(db, "students", studentUid), {
    isLocked: false,
    lockPasscodeEntered: true,
  });
}

export async function checkAndLockExpired(adminUid: string, overdueThreshold = 5): Promise<number> {
  const { db } = getFirebase();
  const q = query(
    collection(db, "students"),
    where("adminUid", "==", adminUid),
    where("currentMonthPaid", "==", false)
  );
  const snap = await getDocs(q);
  const now = Date.now();
  let locked = 0;
  for (const d of snap.docs) {
    const s = d.data() as SaasStudent;
    const lastPaidMs = s.lastPaymentDate ? new Date(s.lastPaymentDate as never).getTime() : new Date(s.joiningDate).getTime();
    const daysLate = Math.floor((now - lastPaidMs) / (1000 * 60 * 60 * 24));
    if (daysLate > overdueThreshold) {
      await updateDoc(doc(db, "students", d.id), { isLocked: true, daysOverdue: daysLate });
      locked++;
    }
  }
  return locked;
}
