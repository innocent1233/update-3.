import { addDoc, collection, getDocs, orderBy, query, where, limit, serverTimestamp } from "firebase/firestore";
import { getFirebase } from "../firebase";
import type { SaasStudent, WhatsappLog } from "./types";

/**
 * Generate a wa.me click-to-send URL.
 * No backend required — opens WhatsApp with a prefilled message.
 */
export function buildWhatsappUrl(student: SaasStudent, labName: string, amount: number): string {
  const phone = student.phone.replace(/\D/g, "");
  const text = encodeURIComponent(
    `Hi ${student.name}! 👋\n\nYour ${labName} membership fee of ₹${amount} is due.\nPlease pay at your earliest convenience.\n\n— ${labName}`
  );
  return `https://wa.me/${phone}?text=${text}`;
}

export async function logWhatsappSent(
  subAdminUid: string,
  student: SaasStudent,
  message: string,
  status: "sent" | "failed" | "delivered" = "sent",
  errorMessage: string | null = null
): Promise<void> {
  const { db } = getFirebase();
  await addDoc(collection(db, "whatsappLogs"), {
    subAdminUid,
    studentUid: student.uid,
    studentPhone: student.phone,
    studentName: student.name,
    message,
    sentAt: serverTimestamp(),
    status,
    errorMessage,
  });
}

export async function listRecentLogs(
  subAdminUid: string,
  max = 50
): Promise<WhatsappLog[]> {
  const { db } = getFirebase();
  const q = query(
    collection(db, "whatsappLogs"),
    where("subAdminUid", "==", subAdminUid),
    orderBy("sentAt", "desc"),
    limit(max)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<WhatsappLog, "uid">) }));
}
