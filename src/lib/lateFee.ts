import { Student, AppSettings, calculateLateFee } from "./store";

export function getStudentTotalDue(student: Student, settings: AppSettings): {
  originalFee: number;
  lateFee: number;
  totalDue: number;
} {
  const lateFee = calculateLateFee(student, settings);
  return {
    originalFee: student.monthlyFee,
    lateFee,
    totalDue: student.monthlyFee + lateFee,
  };
}

export function formatLateFeeBreakdown(
  originalFee: number,
  lateFee: number
): string {
  if (lateFee === 0) return `₹${originalFee}`;
  return `₹${originalFee} + ₹${lateFee} (late) = ₹${originalFee + lateFee}`;
}
