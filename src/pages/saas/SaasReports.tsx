import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useSaasAuth } from "@/context/SaasAuthContext";
import { listStudentsForSubAdmin } from "@/lib/saas/subAdminService";
import type { SaasStudent } from "@/lib/saas/types";
import { generateSaasMonthlyReportPdf, downloadCSV } from "@/lib/saas/saasPdf";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import { FileDown, FileText, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "@/components/ui/sonner";

export default function SaasReports() {
  const { subAdmin } = useSaasAuth();
  const [students, setStudents] = useState<SaasStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  useEffect(() => {
    if (!subAdmin) return;
    setLoading(true);
    listStudentsForSubAdmin(subAdmin.uid)
      .then(setStudents)
      .catch((e) => toast.error("Load failed: " + (e as Error).message))
      .finally(() => setLoading(false));
  }, [subAdmin]);

  const stats = useMemo(() => {
    const total = students.length;
    const paidThisMonth = students.filter((s) =>
      (s.payments || []).some((p) => p.month === month)
    );
    const paid = paidThisMonth.length;
    const unpaid = total - paid;
    const overdue = students.filter((s) => s.isLocked || (s.daysOverdue || 0) > 5).length;
    const revenue = paidThisMonth.reduce((sum, s) => {
      const p = s.payments.find((x) => x.month === month);
      return sum + (p?.amount ?? 0);
    }, 0);
    const pending = students
      .filter((s) => !s.payments?.some((p) => p.month === month))
      .reduce((sum, s) => sum + (s.monthlyFee || 0), 0);
    return { total, paid, unpaid, overdue, revenue, pending };
  }, [students, month]);

  const pieData = [
    { name: "Paid", value: stats.paid, color: "hsl(155,100%,50%)" },
    { name: "Unpaid", value: stats.unpaid, color: "hsl(30,100%,50%)" },
  ];

  const trendData = useMemo(() => {
    // last 6 months revenue
    const out: { month: string; revenue: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const rev = students.reduce((sum, s) => {
        const p = s.payments?.find((x) => x.month === key);
        return sum + (p?.amount ?? 0);
      }, 0);
      out.push({ month: format(d, "MMM"), revenue: rev });
    }
    return out;
  }, [students]);

  const handleExportPdf = () => {
    if (!subAdmin) return;
    generateSaasMonthlyReportPdf(subAdmin, students, month, stats);
  };

  const handleExportCsv = () => {
    const rows = students.map((s) => {
      const p = s.payments?.find((x) => x.month === month);
      return [
        s.name,
        s.phone,
        s.seatNumber ?? "",
        s.monthlyFee,
        p ? "PAID" : s.isLocked ? "LOCKED" : "UNPAID",
        p ? p.amount : "",
        p?.mode ?? "",
      ];
    });
    downloadCSV(
      `${subAdmin?.labName.replace(/\s+/g, "_")}_${month}.csv`,
      ["Name", "Phone", "Seat", "Fee", "Status", "Amount Paid", "Mode"],
      rows
    );
  };

  if (!subAdmin) return null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <Link to="/saas/subadmin/dashboard" className="text-xs text-neon-cyan hover:underline">
            <ArrowLeft className="inline h-3 w-3" /> Back to dashboard
          </Link>
          <h1 className="font-cyber text-2xl md:text-3xl font-bold text-neon-green uppercase tracking-widest mt-1">
            Reports
          </h1>
        </div>
        <div className="flex gap-2 items-end">
          <div>
            <Label className="text-xs">Month</Label>
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <Button variant="outline" onClick={handleExportCsv}>
            <FileDown className="h-4 w-4 mr-1" /> CSV
          </Button>
          <Button variant="neon" onClick={handleExportPdf}>
            <FileText className="h-4 w-4 mr-1" /> PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Students" value={stats.total} color="text-neon-cyan" />
        <StatCard label="Paid" value={stats.paid} color="text-neon-green" />
        <StatCard label="Unpaid" value={stats.unpaid} color="text-neon-orange" />
        <StatCard label="Overdue" value={stats.overdue} color="text-neon-pink" />
        <StatCard
          label="Revenue"
          value={`₹${stats.revenue.toLocaleString("en-IN")}`}
          color="text-neon-green"
        />
        <StatCard
          label="Pending"
          value={`₹${stats.pending.toLocaleString("en-IN")}`}
          color="text-neon-orange"
        />
        <StatCard
          label="Default Rate"
          value={`${stats.total ? ((stats.overdue / stats.total) * 100).toFixed(1) : 0}%`}
          color="text-neon-pink"
        />
        <StatCard
          label="Collection %"
          value={`${stats.total ? ((stats.paid / stats.total) * 100).toFixed(0) : 0}%`}
          color="text-neon-cyan"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="cyber-glass">
          <CardHeader>
            <CardTitle className="text-sm font-cyber tracking-wider text-neon-green">
              Paid vs Unpaid
            </CardTitle>
          </CardHeader>
          <CardContent style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <ReTooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="cyber-glass">
          <CardHeader>
            <CardTitle className="text-sm font-cyber tracking-wider text-neon-cyan">
              Revenue (last 6 months)
            </CardTitle>
          </CardHeader>
          <CardContent style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <XAxis dataKey="month" stroke="hsl(220,20%,55%)" fontSize={11} />
                <YAxis stroke="hsl(220,20%,55%)" fontSize={11} />
                <ReTooltip
                  contentStyle={{
                    background: "hsl(230,50%,10%)",
                    border: "1px solid hsl(155,100%,50%)",
                  }}
                />
                <Bar dataKey="revenue" fill="hsl(190,100%,50%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-cyber tracking-wider">
            Students — {month}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="py-2 px-2">Name</th>
                    <th className="py-2 px-2">Phone</th>
                    <th className="py-2 px-2">Seat</th>
                    <th className="py-2 px-2">Fee</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2">Paid On</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const p = s.payments?.find((x) => x.month === month);
                    return (
                      <tr key={s.uid} className="border-b border-border/50">
                        <td className="py-2 px-2 font-medium">{s.name}</td>
                        <td className="py-2 px-2 text-muted-foreground">{s.phone}</td>
                        <td className="py-2 px-2">{s.seatNumber ?? "—"}</td>
                        <td className="py-2 px-2">₹{s.monthlyFee}</td>
                        <td className="py-2 px-2">
                          {p ? (
                            <span className="text-neon-green">PAID</span>
                          ) : s.isLocked ? (
                            <span className="text-neon-pink">LOCKED</span>
                          ) : (
                            <span className="text-neon-orange">UNPAID</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-xs text-muted-foreground">
                          {p ? format(new Date(p.paidDate as never), "dd MMM") : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <Card className="cyber-glass">
      <CardContent className="p-4">
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
        <div className={`text-2xl font-cyber font-bold mt-1 ${color}`}>{value}</div>
      </CardContent>
    </Card>
  );
}
