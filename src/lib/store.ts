export interface Payment {
  id: string;
  date: string;
  amount: number;
  mode: "Cash" | "Online" | "Cheque";
  notes: string;
  lateFee?: number;
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  email: string;
  monthlyFee: number;
  joiningDate: string;
  status: "Active" | "Inactive";
  seat?: number;
  pin?: string;
  payments: Payment[];
}

export interface LateFeeSettings {
  enabled: boolean;
  amount: number;
  afterDays: number;
  compound: boolean;
}

export interface NotificationSettings {
  enabled: boolean;
  time: string;
  notifyFor: "unpaid" | "overdue" | "both";
  sound: boolean;
}

export interface AppSettings {
  labName: string;
  totalSeats: number;
  overdueDays: number;
  dueDate: number;
  lateFee: LateFeeSettings;
  notifications: NotificationSettings;
  studentPortalEnabled: boolean;
}

const STORAGE_KEY = "studylab_students";
const SETTINGS_KEY = "studylab_settings";

export const defaultSettings: AppSettings = {
  labName: "Study Lab",
  totalSeats: 60,
  overdueDays: 5,
  dueDate: 1,
  lateFee: {
    enabled: false,
    amount: 50,
    afterDays: 5,
    compound: false,
  },
  notifications: {
    enabled: false,
    time: "09:00",
    notifyFor: "both",
    sound: true,
  },
  studentPortalEnabled: true,
};

export function getSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(s: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export function getStudents(): Student[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStudents(students: Student[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function getPaymentStatus(
  student: Student,
  overdueDays: number
): "Paid" | "Unpaid" | "Overdue" {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const paidThisMonth = student.payments.some((p) => {
    const d = new Date(p.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  if (paidThisMonth) return "Paid";
  const dueDay = getStudentDueDay(student);
  // Not yet reached the student's monthly due day → still just Unpaid.
  if (now.getDate() < dueDay) return "Unpaid";
  // Past due day; "overdueDays" is a grace period after the due day.
  if (now.getDate() > dueDay + overdueDays) return "Overdue";
  return "Unpaid";
}

/** Each student's monthly due day = day-of-month of their joining date (clamped to 1-28). */
export function getStudentDueDay(student: Student): number {
  if (!student.joiningDate) return 1;
  const d = new Date(student.joiningDate);
  const day = d.getDate();
  if (!day || isNaN(day)) return 1;
  return Math.min(Math.max(day, 1), 28);
}

export function getMonthPaymentStatus(
  student: Student,
  year: number,
  month: number,
  overdueDays: number
): "Paid" | "Unpaid" | "Overdue" | "N/A" {
  const joinDate = new Date(student.joiningDate);
  const checkDate = new Date(year, month, 1);
  
  if (checkDate < new Date(joinDate.getFullYear(), joinDate.getMonth(), 1)) {
    return "N/A";
  }
  
  const now = new Date();
  const isFuture = year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth());
  if (isFuture) return "N/A";

  const paidThisMonth = student.payments.some((p) => {
    const d = new Date(p.date);
    return d.getMonth() === month && d.getFullYear() === year;
  });

  if (paidThisMonth) return "Paid";

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const dueDay = getStudentDueDay(student);
  if (isCurrentMonth) {
    if (now.getDate() < dueDay) return "Unpaid";
    return now.getDate() > dueDay + overdueDays ? "Overdue" : "Unpaid";
  }
  
  return "Overdue";
}

export function getDaysOverdue(student: Student): number {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const paidThisMonth = student.payments.some((p) => {
    const d = new Date(p.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  if (paidThisMonth) return 0;
  const dueDay = getStudentDueDay(student);
  return Math.max(0, now.getDate() - dueDay);
}

export function getLastPaymentDate(student: Student): string | null {
  if (student.payments.length === 0) return null;
  const sorted = [...student.payments].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  return sorted[0].date;
}

export function calculateLateFee(
  student: Student,
  settings: AppSettings
): number {
  if (!settings.lateFee.enabled) return 0;
  
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const paidThisMonth = student.payments.some((p) => {
    const d = new Date(p.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  if (paidThisMonth) return 0;

  const dueDay = getStudentDueDay(student);
  const daysLate = now.getDate() - dueDay - settings.lateFee.afterDays;
  if (daysLate <= 0) return 0;

  if (settings.lateFee.compound) {
    const weeks = Math.ceil(daysLate / 7);
    return settings.lateFee.amount * weeks;
  }
  return settings.lateFee.amount;
}

export function getOutstandingMonths(
  student: Student,
  settings: AppSettings
): { month: string; year: number; monthNum: number; fee: number; lateFee: number }[] {
  const now = new Date();
  const outstanding: { month: string; year: number; monthNum: number; fee: number; lateFee: number }[] = [];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    
    const status = getMonthPaymentStatus(student, year, month, settings.overdueDays);
    if (status === "Unpaid" || status === "Overdue") {
      let lateFee = 0;
      if (settings.lateFee.enabled && status === "Overdue") {
        lateFee = settings.lateFee.amount;
      }
      outstanding.push({
        month: monthNames[month],
        year,
        monthNum: month,
        fee: student.monthlyFee,
        lateFee,
      });
    }
  }

  return outstanding;
}

export function exportBackup(): string {
  const data = {
    version: 2,
    exportDate: new Date().toISOString(),
    students: getStudents(),
    settings: getSettings(),
  };
  return JSON.stringify(data, null, 2);
}

export function importBackup(json: string): { students: Student[]; settings: AppSettings } {
  const data = JSON.parse(json);
  if (!data.students || !Array.isArray(data.students)) {
    throw new Error("Invalid backup file");
  }
  return {
    students: data.students,
    settings: { ...defaultSettings, ...data.settings },
  };
}

export function hashPin(pin: string): string {
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    const char = pin.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export function generatePin(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}
