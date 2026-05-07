import jsPDF from "jspdf";
import { format } from "date-fns";
import type { SaasStudent, SaasPayment, SubAdminDoc } from "./types";

function tsToDate(v: unknown): Date {
  if (!v) return new Date();
  if (v instanceof Date) return v;
  // Firestore Timestamp
  if (typeof v === "object" && v !== null && "toDate" in v && typeof (v as { toDate: () => Date }).toDate === "function") {
    return (v as { toDate: () => Date }).toDate();
  }
  return new Date(v as string);
}

export function generateSaasReceipt(
  student: SaasStudent,
  payment: SaasPayment | null,
  lab: SubAdminDoc
) {
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const w = doc.internal.pageSize.getWidth();
  let y = 18;

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(`${lab.labName.toUpperCase()}`, w / 2, y, { align: "center" });
  y += 6;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Membership Payment Receipt", w / 2, y, { align: "center" });

  y += 6;
  doc.setDrawColor(60, 60, 60);
  doc.line(15, y, w - 15, y);
  y += 8;

  const paidDate = payment ? tsToDate(payment.paidDate) : new Date();
  const info: [string, string][] = [
    ["Receipt ID", payment?.receiptId || `REC_${Date.now()}`],
    ["Date", format(paidDate, "dd MMM yyyy")],
    ["Student", student.name],
    ["Phone", student.phone],
    ["Seat", student.seatNumber != null ? String(student.seatNumber) : "-"],
    ["Month", payment?.month || format(new Date(), "yyyy-MM")],
    ["Original Fee", `Rs. ${payment?.originalFee ?? student.monthlyFee}`],
    ["Late Fee", `Rs. ${payment?.lateFee ?? 0}`],
    ["Total Paid", `Rs. ${payment?.amount ?? student.monthlyFee}`],
    ["Mode", payment?.mode || "—"],
    ["Status", payment ? "PAID" : "UNPAID"],
  ];

  doc.setFontSize(10);
  info.forEach(([k, v]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${k}:`, 18, y);
    doc.setFont("helvetica", "normal");
    doc.text(v, 65, y);
    y += 6;
  });

  y += 4;
  doc.line(15, y, w - 15, y);
  y += 6;
  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.text(payment ? "Thank you for your payment!" : "Pending — please pay soon.", w / 2, y, {
    align: "center",
  });
  y += 5;
  doc.text(`Owner: ${lab.ownerName}  •  ${lab.phone}`, w / 2, y, { align: "center" });

  const safeName = student.name.replace(/\s+/g, "_");
  const month = (payment?.month || format(new Date(), "yyyy-MM")).replace("-", "_");
  doc.save(`${safeName}_Receipt_${month}.pdf`);
}

export function generateSaasMonthlyReportPdf(
  lab: SubAdminDoc,
  students: SaasStudent[],
  monthLabel: string,
  stats: {
    total: number;
    paid: number;
    unpaid: number;
    overdue: number;
    revenue: number;
    pending: number;
  }
) {
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  let y = 18;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(`${lab.labName} — Monthly Report`, w / 2, y, { align: "center" });
  y += 7;
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(monthLabel, w / 2, y, { align: "center" });

  y += 8;
  doc.line(15, y, w - 15, y);
  y += 8;

  const rows: [string, string][] = [
    ["Total Students", String(stats.total)],
    ["Paid", String(stats.paid)],
    ["Unpaid", String(stats.unpaid)],
    ["Overdue", String(stats.overdue)],
    ["Revenue", `Rs. ${stats.revenue.toLocaleString("en-IN")}`],
    ["Pending Revenue", `Rs. ${stats.pending.toLocaleString("en-IN")}`],
    ["Default Rate", `${stats.total ? ((stats.overdue / stats.total) * 100).toFixed(1) : 0}%`],
  ];
  rows.forEach(([k, v]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${k}:`, 22, y);
    doc.setFont("helvetica", "normal");
    doc.text(v, 100, y);
    y += 7;
  });

  y += 4;
  doc.line(15, y, w - 15, y);
  y += 8;

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Student List", 15, y);
  y += 6;

  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Name", 15, y);
  doc.text("Phone", 70, y);
  doc.text("Seat", 105, y);
  doc.text("Fee", 125, y);
  doc.text("Status", 150, y);
  y += 4;
  doc.line(15, y, w - 15, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  for (const s of students) {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(String(s.name).slice(0, 28), 15, y);
    doc.text(s.phone, 70, y);
    doc.text(s.seatNumber != null ? String(s.seatNumber) : "-", 105, y);
    doc.text(`Rs.${s.monthlyFee}`, 125, y);
    const status = s.isLocked ? "LOCKED" : s.currentMonthPaid ? "PAID" : "UNPAID";
    doc.text(status, 150, y);
    y += 6;
  }

  y += 6;
  doc.setFontSize(8);
  doc.text(`Generated ${format(new Date(), "dd MMM yyyy, hh:mm a")}`, w / 2, 290, {
    align: "center",
  });

  doc.save(`${lab.labName.replace(/\s+/g, "_")}_Report_${monthLabel.replace(/\s+/g, "_")}.pdf`);
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
