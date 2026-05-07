import type { Timestamp } from "firebase/firestore";
import type { SaasStudent, SaasPayment } from "./types";
import type { Student, Payment } from "@/lib/store";

function tsToISO(t: Timestamp | Date | null | undefined): string {
  if (!t) return new Date().toISOString();
  if (t instanceof Date) return t.toISOString();
  // Firestore Timestamp
  if (typeof (t as Timestamp).toDate === "function") {
    return (t as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

/** Convert a Firestore SaasStudent doc into the Solo `Student` shape that all UI pages consume. */
export function saasStudentToSolo(s: SaasStudent): Student {
  const payments: Payment[] = (s.payments || []).map((p) => ({
    id: p.receiptId || `${p.month}-${tsToISO(p.paidDate)}`,
    date: tsToISO(p.paidDate),
    amount: p.amount,
    mode: p.mode,
    notes: `Receipt ${p.receiptId || ""} (${p.month})`.trim(),
    lateFee: p.lateFee || 0,
  }));

  return {
    id: s.uid,
    name: s.name,
    phone: s.phone,
    email: s.email,
    monthlyFee: s.monthlyFee,
    joiningDate: s.joiningDate,
    status: s.status === "active" ? "Active" : "Inactive",
    seat: s.seatNumber ?? undefined,
    pin: s.pinHash ?? undefined,
    payments,
  };
}

/** Build a SaasPayment from a Solo Payment (used when sub-admin records a payment). */
export function soloPaymentToSaas(
  p: Omit<Payment, "id">,
  monthlyFee: number
): SaasPayment {
  const d = new Date(p.date);
  const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const lateFee = p.lateFee || 0;
  return {
    month,
    originalFee: monthlyFee,
    lateFee,
    totalFee: monthlyFee + lateFee,
    paid: true,
    paidDate: d,
    amount: p.amount,
    mode: p.mode,
    receiptId: `REC_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  };
}

/** Solo Student → Firestore document fields when creating/updating a student. */
export function soloStudentToSaasFields(
  s: Partial<Student>
): Partial<Omit<SaasStudent, "uid" | "subAdminUid" | "adminUid" | "payments" | "createdAt">> {
  const out: Record<string, unknown> = {};
  if (s.name !== undefined) out.name = s.name;
  if (s.phone !== undefined) out.phone = s.phone;
  if (s.email !== undefined) out.email = s.email;
  if (s.monthlyFee !== undefined) out.monthlyFee = s.monthlyFee;
  if (s.joiningDate !== undefined) out.joiningDate = s.joiningDate;
  if (s.status !== undefined) out.status = s.status === "Active" ? "active" : "inactive";
  if (s.seat !== undefined) out.seatNumber = s.seat ?? null;
  if (s.pin !== undefined) out.pinHash = s.pin ?? null;
  return out as Partial<Omit<SaasStudent, "uid" | "subAdminUid" | "adminUid" | "payments" | "createdAt">>;
}