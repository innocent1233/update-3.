import jsPDF from "jspdf";
import "jspdf-autotable";
import { Student, Payment, AppSettings } from "./store";
import { format } from "date-fns";

declare module "jspdf" {
  interface jsPDF {
    autoTable: (options: unknown) => jsPDF;
  }
}

export function generateReceipt(
  student: Student,
  payment: Payment | null,
  settings: AppSettings
) {
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const w = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(`${settings.labName.toUpperCase()} RECEIPT`, w / 2, y, { align: "center" });

  y += 12;
  doc.setDrawColor(41, 128, 185);
  doc.setLineWidth(0.5);
  doc.line(15, y, w - 15, y);

  y += 10;
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");

  const info = [
    ["Student Name", student.name],
    ["Phone", student.phone],
    ["Receipt Date", format(new Date(), "dd MMM yyyy")],
    ["Membership Fee", `Rs. ${student.monthlyFee}`],
    ["Payment Mode", payment?.mode || "N/A"],
    ["Amount Paid", payment ? `Rs. ${payment.amount}` : "N/A"],
    ["Month Covered", format(new Date(), "MMMM yyyy")],
    ["Status", payment ? "PAID" : "UNPAID"],
  ];

  info.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, 20, y);
    doc.setFont("helvetica", "normal");
    doc.text(value, 75, y);
    y += 7;
  });

  y += 5;
  doc.line(15, y, w - 15, y);
  y += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "italic");
  const footer = payment
    ? "Thank you for your payment!"
    : "Pending Payment Reminder - Please pay at the earliest.";
  doc.text(footer, w / 2, y, { align: "center" });

  const month = format(new Date(), "MM_yyyy");
  const safeName = student.name.replace(/\s+/g, "_");
  doc.save(`${safeName}_Receipt_${month}.pdf`);
}

export function generateMonthlyReport(
  students: Student[],
  settings: AppSettings,
  stats: {
    totalStudents: number;
    paidCount: number;
    unpaidCount: number;
    overdueCount: number;
    totalRevenue: number;
    pendingRevenue: number;
  }
) {
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text(`${settings.labName} - Monthly Report`, w / 2, y, { align: "center" });

  y += 8;
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(format(new Date(), "MMMM yyyy"), w / 2, y, { align: "center" });

  y += 15;
  doc.setDrawColor(41, 128, 185);
  doc.setLineWidth(0.5);
  doc.line(15, y, w - 15, y);

  y += 10;
  doc.setFontSize(13);

  const rows = [
    ["Total Students", `${stats.totalStudents}`],
    ["Students Paid", `${stats.paidCount}`],
    ["Students Unpaid", `${stats.unpaidCount}`],
    ["Overdue Students", `${stats.overdueCount}`],
    ["Total Revenue", `Rs. ${stats.totalRevenue}`],
    ["Pending Revenue", `Rs. ${stats.pendingRevenue}`],
    [
      "Default Rate",
      `${stats.totalStudents ? ((stats.overdueCount / stats.totalStudents) * 100).toFixed(1) : 0}%`,
    ],
  ];

  rows.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.text(label + ":", 25, y);
    doc.setFont("helvetica", "normal");
    doc.text(value, 110, y);
    y += 9;
  });

  y += 10;
  doc.line(15, y, w - 15, y);
  y += 8;

  doc.setFontSize(10);
  doc.text(`Generated on ${format(new Date(), "dd MMM yyyy, hh:mm a")}`, w / 2, y, {
    align: "center",
  });

  doc.save(`StudyLab_Report_${format(new Date(), "MM_yyyy")}.pdf`);
}

export function generateCSVReport(
  students: Student[],
  getStatusFn: (s: Student) => string,
  getOverdueFn: (s: Student) => number,
  getLastPayFn: (s: Student) => string | null
) {
  const headers = [
    "Name",
    "Phone",
    "Email",
    "Monthly Fee",
    "Status",
    "Last Payment",
    "Days Overdue",
  ];
  const rows = students.map((s) => [
    s.name,
    s.phone,
    s.email || "",
    s.monthlyFee.toString(),
    getStatusFn(s),
    getLastPayFn(s) || "N/A",
    getOverdueFn(s).toString(),
  ]);

  const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `StudyLab_Report_${format(new Date(), "MM_yyyy")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
