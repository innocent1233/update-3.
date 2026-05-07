import type { Timestamp } from "firebase/firestore";

export interface AdminDoc {
  uid: string;
  email: string;
  role: "admin";
  appDefaultPrice: number;
  appOverdueThreshold: number;
  appLateFee: number;
  whatsappEnabled: boolean;
  createdAt: Timestamp | Date;
}

export interface SubAdminDoc {
  uid: string;
  labName: string;
  ownerName: string;
  email: string;
  phone: string;
  adminUid: string;
  masterPasscodeHash: string;
  customPrice: number | null;
  customOverdueThreshold: number | null;
  customLateFee: number | null;
  totalSeats: number;
  status: "active" | "inactive" | "suspended";
  createdAt: Timestamp | Date;
  lastLogin?: Timestamp | Date;
}

export interface SaasPayment {
  month: string; // YYYY-MM
  originalFee: number;
  lateFee: number;
  totalFee: number;
  paid: boolean;
  paidDate: Timestamp | Date;
  amount: number;
  mode: "Cash" | "Online" | "Cheque";
  receiptId: string;
}

export interface SaasStudent {
  uid: string;
  subAdminUid: string;
  adminUid: string;
  name: string;
  phone: string;
  email: string;
  seatNumber: number | null;
  joiningDate: string;
  monthlyFee: number;
  status: "active" | "inactive";
  payments: SaasPayment[];
  currentMonthPaid: boolean;
  lastPaymentDate: Timestamp | Date | null;
  daysOverdue: number;
  isLocked: boolean;
  lockPasscodeEntered: boolean;
  pinHash?: string | null;
  createdAt: Timestamp | Date;
}

export interface WhatsappLog {
  uid: string;
  subAdminUid: string;
  studentUid: string;
  studentPhone: string;
  studentName: string;
  message: string;
  sentAt: Timestamp | Date;
  status: "sent" | "failed" | "delivered";
  errorMessage: string | null;
}
