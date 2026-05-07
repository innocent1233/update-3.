import { Student, AppSettings, getPaymentStatus } from "./store";

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  const result = await Notification.requestPermission();
  return result === "granted";
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export function sendNotification(title: string, body: string, onClick?: () => void) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const n = new Notification(title, {
    body,
    icon: "/placeholder.svg",
    badge: "/placeholder.svg",
  });
  if (onClick) n.onclick = onClick;
}

export function sendOverdueSummaryNotification(students: Student[], settings: AppSettings) {
  const active = students.filter((s) => s.status === "Active");
  const overdueStudents = active.filter((s) => getPaymentStatus(s, settings.overdueDays) === "Overdue");
  const unpaidStudents = active.filter((s) => getPaymentStatus(s, settings.overdueDays) === "Unpaid");
  const totalPending = [...overdueStudents, ...unpaidStudents].reduce(
    (sum, s) => sum + s.monthlyFee,
    0
  );

  if (overdueStudents.length === 0 && unpaidStudents.length === 0) return;

  const body = `${overdueStudents.length} overdue, ${unpaidStudents.length} unpaid. ₹${totalPending.toLocaleString("en-IN")} pending.`;
  sendNotification("Study Lab - Payment Alert", body);
}

let notificationInterval: ReturnType<typeof setInterval> | null = null;

export function startNotificationService(students: Student[], settings: AppSettings) {
  if (notificationInterval) clearInterval(notificationInterval);
  if (!settings.notifications.enabled) return;

  // Check every hour
  notificationInterval = setInterval(() => {
    const now = new Date();
    const [h, m] = settings.notifications.time.split(":").map(Number);
    if (now.getHours() === h && now.getMinutes() < 5) {
      if (settings.notifications.notifyFor === "overdue" || settings.notifications.notifyFor === "both") {
        sendOverdueSummaryNotification(students, settings);
      }
    }
  }, 5 * 60 * 1000);
}

export function stopNotificationService() {
  if (notificationInterval) {
    clearInterval(notificationInterval);
    notificationInterval = null;
  }
}
