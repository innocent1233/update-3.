import { useState, useMemo } from "react";
import { useStudyLab } from "@/context/StudyLabContext";
import { generateMonthlyReport, generateCSVReport } from "@/lib/pdf";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, Download, Printer, IndianRupee, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

const neonColors = [
  "text-neon-cyan", "text-neon-green", "text-neon-orange",
  "text-neon-pink", "text-neon-green", "text-neon-pink", "text-neon-cyan",
];

const borderColors = [
  "neon-border-top-cyan", "neon-border-top-green", "neon-border-top-orange",
  "neon-border-top-pink", "neon-border-top-green", "neon-border-top-pink", "neon-border-top-cyan",
];

type DatePreset = "thisMonth" | "lastMonth" | "last3" | "last6" | "thisYear" | "custom";

export default function Reports() {
  const { students, settings, stats, getStatus, getOverdue, getLastPay, getLateFee } = useStudyLab();
  const [datePreset, setDatePreset] = useState<DatePreset>("thisMonth");
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const dateRange = useMemo(() => {
    const now = new Date();
    switch (datePreset) {
      case "thisMonth":
        return { start: startOfMonth(now), end: now };
      case "lastMonth":
        return { start: startOfMonth(subMonths(now, 1)), end: endOfMonth(subMonths(now, 1)) };
      case "last3":
        return { start: startOfMonth(subMonths(now, 2)), end: now };
      case "last6":
        return { start: startOfMonth(subMonths(now, 5)), end: now };
      case "thisYear":
        return { start: new Date(now.getFullYear(), 0, 1), end: now };
      case "custom":
        return { start: new Date(startDate), end: new Date(endDate) };
    }
  }, [datePreset, startDate, endDate]);

  const filteredPayments = useMemo(() => {
    const allPayments: { student: string; date: Date; amount: number; mode: string; lateFee?: number }[] = [];
    students.forEach((s) => {
      s.payments.forEach((p) => {
        const d = new Date(p.date);
        if (d >= dateRange.start && d <= dateRange.end) {
          allPayments.push({ student: s.name, date: d, amount: p.amount, mode: p.mode, lateFee: p.lateFee });
        }
      });
    });
    return allPayments.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [students, dateRange]);

  const filteredRevenue = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const filteredLateFees = filteredPayments.reduce((sum, p) => sum + (p.lateFee || 0), 0);

  // Monthly breakdown
  const monthlyBreakdown = useMemo(() => {
    const months: Record<string, { total: number; paid: number; unpaid: number; revenue: number }> = {};
    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);

    for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      const key = format(d, "MMM yyyy");
      const m = d.getMonth();
      const y = d.getFullYear();
      const activeStudents = students.filter((s) => s.status === "Active");
      let paidCount = 0;
      let revenue = 0;
      activeStudents.forEach((s) => {
        const paidInMonth = s.payments.some((p) => {
          const pd = new Date(p.date);
          return pd.getMonth() === m && pd.getFullYear() === y;
        });
        if (paidInMonth) {
          paidCount++;
          revenue += s.payments
            .filter((p) => {
              const pd = new Date(p.date);
              return pd.getMonth() === m && pd.getFullYear() === y;
            })
            .reduce((sum, p) => sum + p.amount, 0);
        }
      });
      months[key] = {
        total: activeStudents.length,
        paid: paidCount,
        unpaid: activeStudents.length - paidCount,
        revenue,
      };
    }
    return months;
  }, [students, dateRange]);

  function handlePDF() {
    generateMonthlyReport(students, settings, stats);
    toast.success("PDF report downloaded");
  }

  function handleCSV() {
    generateCSVReport(students, getStatus, getOverdue, getLastPay);
    toast.success("CSV report downloaded");
  }

  const defaultRate = stats.totalStudents
    ? ((stats.overdueCount / stats.totalStudents) * 100).toFixed(1)
    : "0";

  const items = [
    { label: "Total Students", value: stats.totalStudents },
    { label: "Paid", value: stats.paidCount },
    { label: "Unpaid", value: stats.unpaidCount },
    { label: "Overdue", value: stats.overdueCount },
    { label: "Revenue Collected", value: `₹${stats.totalRevenue.toLocaleString("en-IN")}` },
    { label: "Pending Revenue", value: `₹${stats.pendingRevenue.toLocaleString("en-IN")}` },
    { label: "Default Rate", value: `${defaultRate}%` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up">
        <h2 className="text-2xl font-cyber font-bold tracking-tight text-neon-green">Reports</h2>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">
          <Printer className="mr-2 h-4 w-4" /> Print Report
        </Button>
      </div>

      {/* Date Range Filter */}
      <Card className="neon-border-top-cyan animate-fade-up-1 print:hidden">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid gap-1.5">
              <Label className="text-muted-foreground text-[10px] uppercase tracking-wider">Period</Label>
              <Select value={datePreset} onValueChange={(v) => setDatePreset(v as DatePreset)}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="thisMonth">This Month</SelectItem>
                  <SelectItem value="lastMonth">Last Month</SelectItem>
                  <SelectItem value="last3">Last 3 Months</SelectItem>
                  <SelectItem value="last6">Last 6 Months</SelectItem>
                  <SelectItem value="thisYear">This Year</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {datePreset === "custom" && (
              <>
                <div className="grid gap-1.5">
                  <Label className="text-muted-foreground text-[10px] uppercase tracking-wider">From</Label>
                  <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-[160px]" />
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-muted-foreground text-[10px] uppercase tracking-wider">To</Label>
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-[160px]" />
                </div>
              </>
            )}
            <p className="text-xs text-muted-foreground">
              {format(dateRange.start, "dd MMM yyyy")} — {format(dateRange.end, "dd MMM yyyy")}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Current Month Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item, i) => (
          <Card key={item.label} className={`${borderColors[i]} animate-fade-up-${Math.min(i + 1, 6)}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">{item.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold font-cyber ${neonColors[i]}`}>{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Late Fee Stats */}
      {settings.lateFee.enabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-up">
          <Card className="neon-border-top-pink">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> Pending Late Fees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold font-cyber text-neon-pink">₹{stats.totalLateFees.toLocaleString("en-IN")}</p>
            </CardContent>
          </Card>
          <Card className="neon-border-top-orange">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <IndianRupee className="h-3 w-3" /> Late Fees in Period
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold font-cyber text-neon-orange">₹{filteredLateFees.toLocaleString("en-IN")}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtered Revenue */}
      <Card className="neon-border-top-green animate-fade-up">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Revenue in Selected Period</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold font-cyber text-neon-green">₹{filteredRevenue.toLocaleString("en-IN")}</p>
          <p className="text-xs text-muted-foreground mt-1">{filteredPayments.length} transactions</p>
        </CardContent>
      </Card>

      {/* Monthly Breakdown */}
      {Object.keys(monthlyBreakdown).length > 1 && (
        <Card className="animate-fade-up overflow-hidden">
          <CardHeader>
            <CardTitle className="font-cyber text-sm text-neon-cyan tracking-wider">Monthly Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/50">
                    <TableHead className="text-muted-foreground text-[11px] uppercase">Month</TableHead>
                    <TableHead className="text-muted-foreground text-[11px] uppercase">Total</TableHead>
                    <TableHead className="text-muted-foreground text-[11px] uppercase">Paid</TableHead>
                    <TableHead className="text-muted-foreground text-[11px] uppercase">Unpaid</TableHead>
                    <TableHead className="text-right text-muted-foreground text-[11px] uppercase">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(monthlyBreakdown).map(([month, data]) => (
                    <TableRow key={month} className="border-b border-border/30">
                      <TableCell className="font-medium">{month}</TableCell>
                      <TableCell>{data.total}</TableCell>
                      <TableCell className="text-neon-green">{data.paid}</TableCell>
                      <TableCell className="text-neon-orange">{data.unpaid}</TableCell>
                      <TableCell className="text-right text-neon-cyan font-medium">₹{data.revenue.toLocaleString("en-IN")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Transactions */}
      {filteredPayments.length > 0 && (
        <Card className="animate-fade-up overflow-hidden">
          <CardHeader>
            <CardTitle className="font-cyber text-sm text-neon-cyan tracking-wider">
              Transactions ({filteredPayments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/50">
                    <TableHead className="text-muted-foreground text-[11px] uppercase">Date</TableHead>
                    <TableHead className="text-muted-foreground text-[11px] uppercase">Student</TableHead>
                    <TableHead className="text-muted-foreground text-[11px] uppercase">Mode</TableHead>
                    <TableHead className="text-right text-muted-foreground text-[11px] uppercase">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.slice(0, 50).map((p, i) => (
                    <TableRow key={i} className="border-b border-border/30">
                      <TableCell className="text-sm">{format(p.date, "dd MMM yyyy")}</TableCell>
                      <TableCell className="font-medium">{p.student}</TableCell>
                      <TableCell className="text-muted-foreground">{p.mode}</TableCell>
                      <TableCell className="text-right text-neon-green font-medium">₹{p.amount}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3 animate-fade-up print:hidden">
        <Button variant="neon" onClick={handlePDF}>
          <FileText className="mr-2 h-4 w-4" /> Download PDF Report
        </Button>
        <Button variant="outline" onClick={handleCSV}>
          <Download className="mr-2 h-4 w-4" /> Download CSV
        </Button>
      </div>
    </div>
  );
}
