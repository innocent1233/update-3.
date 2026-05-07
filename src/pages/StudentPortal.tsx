import { useState } from "react";
import { useStudyLab } from "@/context/StudyLabContext";
import { hashPin, Student } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { generateReceipt } from "@/lib/pdf";
import { format } from "date-fns";
import {
  GraduationCap,
  LogOut,
  FileText,
  MapPin,
  IndianRupee,
  Calendar,
  Phone,
} from "lucide-react";

export default function StudentPortal() {
  const { students, settings, getStatus, getLastPay, getOutstanding } = useStudyLab();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [loggedIn, setLoggedIn] = useState<Student | null>(null);
  const [error, setError] = useState("");

  function handleLogin() {
    setError("");
    const student = students.find((s) => s.phone === phone && s.status === "Active");
    if (!student) {
      setError("Student not found or inactive");
      return;
    }
    if (!student.pin) {
      setError("No PIN set. Contact admin.");
      return;
    }
    if (hashPin(pin) !== student.pin) {
      setError("Invalid PIN");
      return;
    }
    setLoggedIn(student);
  }

  function handleLogout() {
    setLoggedIn(null);
    setPhone("");
    setPin("");
  }

  if (!settings.studentPortalEnabled) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full neon-border-top-pink">
          <CardContent className="py-12 text-center">
            <p className="text-neon-pink font-cyber text-lg">PORTAL DISABLED</p>
            <p className="text-muted-foreground text-sm mt-2">
              The student portal is currently disabled by the administrator.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <Card className="max-w-sm w-full neon-border-top-green animate-fade-up">
          <CardHeader className="text-center">
            <div className="mx-auto p-3 rounded-xl bg-primary/10 cyber-glow-green w-fit mb-3">
              <GraduationCap className="h-8 w-8 text-neon-green" />
            </div>
            <CardTitle className="font-cyber text-neon-green tracking-wider text-lg">
              Student Login
            </CardTitle>
            <p className="text-xs text-muted-foreground">{settings.labName}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Phone Number</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="10 digit phone number"
                maxLength={10}
              />
            </div>
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">PIN</Label>
              <Input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="4-digit PIN"
                maxLength={4}
              />
            </div>
            {error && <p className="text-neon-pink text-xs">{error}</p>}
            <Button variant="neon" onClick={handleLogin} className="w-full">
              Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const status = getStatus(loggedIn);
  const lastPay = getLastPay(loggedIn);
  const outstanding = getOutstanding(loggedIn);
  const totalDue = outstanding.reduce((sum, o) => sum + o.fee + o.lateFee, 0);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between animate-fade-up">
        <div>
          <h2 className="text-2xl font-cyber font-bold tracking-tight text-neon-green">
            Welcome, {loggedIn.name.split(" ")[0]}!
          </h2>
          <p className="text-muted-foreground text-sm">{settings.labName}</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" /> Logout
        </Button>
      </div>

      {/* Membership Card */}
      <Card className="neon-border-top-cyan animate-fade-up-1">
        <CardHeader>
          <CardTitle className="font-cyber text-sm text-neon-cyan tracking-wider">
            Membership Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-neon-cyan mt-0.5" />
              <div><p className="text-muted-foreground text-xs">Seat</p><p className="font-medium">{loggedIn.seat || "—"}</p></div>
            </div>
            <div className="flex items-start gap-2">
              <IndianRupee className="h-4 w-4 text-neon-cyan mt-0.5" />
              <div><p className="text-muted-foreground text-xs">Monthly Fee</p><p className="font-medium">₹{loggedIn.monthlyFee}</p></div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-neon-cyan mt-0.5" />
              <div>
                <p className="text-muted-foreground text-xs">Status</p>
                <p>{status === "Paid" ? <Badge className="status-paid border-0">Paid ✅</Badge> : status === "Overdue" ? <Badge className="status-overdue border-0">Overdue 🚨</Badge> : <Badge className="status-unpaid border-0">Unpaid ⏳</Badge>}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="h-4 w-4 text-neon-cyan mt-0.5" />
              <div><p className="text-muted-foreground text-xs">Phone</p><p className="font-medium">{loggedIn.phone}</p></div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-neon-cyan mt-0.5" />
              <div><p className="text-muted-foreground text-xs">Last Paid</p><p className="font-medium">{lastPay ? format(new Date(lastPay), "dd MMM yyyy") : "—"}</p></div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-neon-cyan mt-0.5" />
              <div><p className="text-muted-foreground text-xs">Joined</p><p className="font-medium">{format(new Date(loggedIn.joiningDate), "dd MMM yyyy")}</p></div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Outstanding Dues */}
      {totalDue > 0 && (
        <Card className="neon-border-top-pink animate-fade-up-2">
          <CardHeader>
            <CardTitle className="font-cyber text-sm text-neon-pink tracking-wider">
              Outstanding: ₹{totalDue.toLocaleString("en-IN")} ({outstanding.length} months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {outstanding.map((o) => (
                <div key={`${o.year}-${o.monthNum}`} className="flex justify-between text-sm p-2 bg-secondary/30 rounded-lg">
                  <span>{o.month} {o.year}</span>
                  <span className="text-neon-pink font-medium">
                    ₹{o.fee}{o.lateFee > 0 && <span className="text-xs"> + ₹{o.lateFee} late</span>}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment History */}
      <Card className="neon-border-top-green animate-fade-up-3">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-cyber text-sm text-neon-green tracking-wider">
            Payment History
          </CardTitle>
          {loggedIn.payments.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const lastPayment = [...loggedIn.payments].sort(
                  (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
                )[0];
                generateReceipt(loggedIn, lastPayment, settings);
              }}
            >
              <FileText className="mr-2 h-3.5 w-3.5" /> Download Receipt
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {loggedIn.payments.length === 0 ? (
              <p className="text-center text-muted-foreground py-4 text-sm">No payments yet</p>
            ) : (
              [...loggedIn.payments]
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg border border-border/30">
                    <div>
                      <p className="font-medium text-sm">{format(new Date(p.date), "dd MMM yyyy")}</p>
                      <p className="text-xs text-muted-foreground">{p.mode}{p.notes ? ` • ${p.notes}` : ""}</p>
                    </div>
                    <p className="font-bold text-neon-green font-cyber">₹{p.amount}</p>
                  </div>
                ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
