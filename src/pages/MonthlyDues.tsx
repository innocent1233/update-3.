import { useMemo, useState } from "react";
import { useStudyLab } from "@/context/StudyLabContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function MonthlyDues() {
  const { students, settings, getMonthStatus, getOutstanding } = useStudyLab();
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear().toString());

  const months = useMemo(() => {
    const y = parseInt(selectedYear);
    const result: { year: number; month: number; label: string }[] = [];
    for (let m = 0; m < 12; m++) {
      if (y === now.getFullYear() && m > now.getMonth()) break;
      result.push({ year: y, month: m, label: monthNames[m] });
    }
    return result;
  }, [selectedYear]);

  const activeStudents = students.filter((s) => s.status === "Active");
  const years = [now.getFullYear(), now.getFullYear() - 1];

  function getStatusCell(status: "Paid" | "Unpaid" | "Overdue" | "N/A") {
    switch (status) {
      case "Paid":
        return <Badge className="status-paid border-0 text-[10px]">✅</Badge>;
      case "Unpaid":
        return <Badge className="status-unpaid border-0 text-[10px]">⏳</Badge>;
      case "Overdue":
        return <Badge className="status-overdue border-0 text-[10px]">🚨</Badge>;
      case "N/A":
        return <span className="text-muted-foreground text-xs">—</span>;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up">
        <h2 className="text-2xl font-cyber font-bold tracking-tight text-neon-green">
          Monthly Dues
        </h2>
        <div className="flex gap-3">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={y.toString()}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => window.print()} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-fade-up-1 print:hidden">
        {(() => {
          let totalOutstanding = 0;
          let studentsWithDues = 0;
          activeStudents.forEach((s) => {
            const out = getOutstanding(s);
            if (out.length > 0) {
              studentsWithDues++;
              totalOutstanding += out.reduce((sum, o) => sum + o.fee + o.lateFee, 0);
            }
          });
          return (
            <>
              <Card className="neon-border-top-pink">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[10px] text-muted-foreground uppercase tracking-wider">Students With Dues</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold font-cyber text-neon-pink">{studentsWithDues}</p>
                </CardContent>
              </Card>
              <Card className="neon-border-top-orange">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Outstanding</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold font-cyber text-neon-orange">₹{totalOutstanding.toLocaleString("en-IN")}</p>
                </CardContent>
              </Card>
            </>
          );
        })()}
      </div>

      {/* Monthly Breakdown Table */}
      <Card className="animate-fade-up-2 overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="text-muted-foreground text-[11px] uppercase tracking-wider sticky left-0 bg-card z-10">Student</TableHead>
                  {months.map((m) => (
                    <TableHead key={m.month} className="text-center text-muted-foreground text-[11px] uppercase tracking-wider min-w-[60px]">
                      {m.label}
                    </TableHead>
                  ))}
                  <TableHead className="text-right text-muted-foreground text-[11px] uppercase tracking-wider">Outstanding</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={months.length + 2} className="text-center py-12 text-muted-foreground">
                      <p className="font-cyber text-sm">No students found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  activeStudents.map((s) => {
                    const outstanding = getOutstanding(s);
                    const totalDue = outstanding.reduce((sum, o) => sum + o.fee + o.lateFee, 0);
                    return (
                      <TableRow key={s.id} className="border-b border-border/30 hover:bg-primary/5">
                        <TableCell className="font-medium sticky left-0 bg-card z-10">{s.name}</TableCell>
                        {months.map((m) => (
                          <TableCell key={m.month} className="text-center">
                            {getStatusCell(getMonthStatus(s, m.year, m.month))}
                          </TableCell>
                        ))}
                        <TableCell className="text-right">
                          {totalDue > 0 ? (
                            <span className="text-neon-pink font-medium text-sm">
                              ₹{totalDue.toLocaleString("en-IN")}
                              <span className="text-xs text-muted-foreground ml-1">
                                ({outstanding.length}mo)
                              </span>
                            </span>
                          ) : (
                            <span className="text-neon-green text-sm">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex gap-4 text-xs text-muted-foreground animate-fade-up-3">
        <span className="flex items-center gap-1"><Badge className="status-paid border-0 text-[10px]">✅</Badge> Paid</span>
        <span className="flex items-center gap-1"><Badge className="status-unpaid border-0 text-[10px]">⏳</Badge> Unpaid</span>
        <span className="flex items-center gap-1"><Badge className="status-overdue border-0 text-[10px]">🚨</Badge> Overdue</span>
        <span>— N/A</span>
      </div>
    </div>
  );
}
