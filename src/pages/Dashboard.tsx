import { useStudyLab } from "@/context/StudyLabContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import {
  Users,
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UserPlus,
  List,
  BarChart3,
  MapPin,
  Printer,
} from "lucide-react";

export default function Dashboard() {
  const { stats, settings } = useStudyLab();
  const navigate = useNavigate();

  const cards = [
    {
      title: "Total Active Students",
      value: stats.totalStudents,
      icon: Users,
      neonClass: "text-neon-cyan",
      borderClass: "neon-border-top-cyan",
      glowClass: "hover:cyber-glow-cyan",
      animDelay: "animate-fade-up-1",
    },
    {
      title: "Paid This Month",
      value: stats.paidCount,
      icon: CheckCircle2,
      neonClass: "text-neon-green",
      borderClass: "neon-border-top-green",
      glowClass: "hover:cyber-glow-green",
      animDelay: "animate-fade-up-2",
    },
    {
      title: "Unpaid This Month",
      value: stats.unpaidCount,
      icon: Clock,
      neonClass: "text-neon-orange",
      borderClass: "neon-border-top-orange",
      glowClass: "hover:cyber-glow-orange",
      animDelay: "animate-fade-up-3",
    },
    {
      title: "Overdue (5+ days)",
      value: stats.overdueCount,
      icon: AlertTriangle,
      neonClass: "text-neon-pink",
      borderClass: "neon-border-top-pink",
      glowClass: "hover:cyber-glow-pink",
      animDelay: "animate-fade-up-4",
    },
    {
      title: "Revenue Collected",
      value: `₹${stats.totalRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee,
      neonClass: "text-neon-green",
      borderClass: "neon-border-top-green",
      glowClass: "hover:cyber-glow-green",
      animDelay: "animate-fade-up-5",
    },
    {
      title: "Pending Revenue",
      value: `₹${stats.pendingRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee,
      neonClass: "text-neon-pink",
      borderClass: "neon-border-top-pink",
      glowClass: "hover:cyber-glow-pink",
      animDelay: "animate-fade-up-6",
    },
    {
      title: "Seats Occupied",
      value: `${stats.occupiedSeats}/${settings.totalSeats}`,
      icon: MapPin,
      neonClass: "text-neon-cyan",
      borderClass: "neon-border-top-cyan",
      glowClass: "hover:cyber-glow-cyan",
      animDelay: "animate-fade-up-1",
    },
    {
      title: "Occupancy Rate",
      value: `${settings.totalSeats ? ((stats.occupiedSeats / settings.totalSeats) * 100).toFixed(0) : 0}%`,
      icon: BarChart3,
      neonClass: "text-neon-orange",
      borderClass: "neon-border-top-orange",
      glowClass: "hover:cyber-glow-orange",
      animDelay: "animate-fade-up-2",
    },
  ];

  if (settings.lateFee.enabled) {
    cards.push({
      title: "Pending Late Fees",
      value: `₹${stats.totalLateFees.toLocaleString("en-IN")}`,
      icon: AlertTriangle,
      neonClass: "text-neon-pink",
      borderClass: "neon-border-top-pink",
      glowClass: "hover:cyber-glow-pink",
      animDelay: "animate-fade-up-3",
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between animate-fade-up">
        <div>
          <h2 className="text-3xl font-cyber font-bold tracking-tight text-neon-green">
            Dashboard
          </h2>
          <p className="text-muted-foreground text-sm mt-1 tracking-wide">
            {settings.labName} &middot; {settings.totalSeats} seats capacity
          </p>
        </div>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">
          <Printer className="mr-2 h-4 w-4" /> Print
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Card
            key={c.title}
            className={`${c.borderClass} ${c.animDelay} transition-all duration-300 hover:scale-[1.02] ${c.glowClass} group`}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {c.title}
              </CardTitle>
              <div className="p-2 rounded-lg bg-secondary/50 group-hover:bg-secondary transition-colors">
                <c.icon className={`h-4 w-4 ${c.neonClass}`} />
              </div>
            </CardHeader>
            <CardContent>
              <p className={`text-3xl font-bold font-cyber ${c.neonClass}`}>{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 animate-fade-up print:hidden">
        <Button variant="neon" onClick={() => navigate("/saas/subadmin/students?action=add")}>
          <UserPlus className="mr-2 h-4 w-4" /> Add Student
        </Button>
        <Button variant="outline" onClick={() => navigate("/saas/subadmin/students")}>
          <List className="mr-2 h-4 w-4" /> View Students
        </Button>
        <Button variant="outline" onClick={() => navigate("/saas/subadmin/reports")}>
          <BarChart3 className="mr-2 h-4 w-4" /> Reports
        </Button>
      </div>
    </div>
  );
}
