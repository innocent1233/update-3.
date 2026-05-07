import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  GraduationCap,
  AlertCircle,
  LogOut,
  ArrowLeft,
  FileText,
  IndianRupee,
  Phone,
  Calendar,
  MapPin,
} from "lucide-react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import { hashPasscode, verifyPasscode } from "@/lib/passcode";
import { getSubAdminDoc } from "@/lib/saas/subAdminService";
import { generateSaasReceipt } from "@/lib/saas/saasPdf";
import type { SaasStudent, SubAdminDoc } from "@/lib/saas/types";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { toast } from "@/components/ui/sonner";

export default function SaasStudentPortal() {
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [student, setStudent] = useState<SaasStudent | null>(null);
  const [lab, setLab] = useState<SubAdminDoc | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { db } = getFirebase();
      const q = query(collection(db, "students"), where("phone", "==", phone.trim()));
      const snap = await getDocs(q);
      if (snap.empty) {
        setError("Student not found");
        return;
      }
      // try every match (in case phone is shared); pick first whose PIN matches
      let found: SaasStudent | null = null;
      for (const d of snap.docs) {
        const data = { uid: d.id, ...(d.data() as Omit<SaasStudent, "uid">) };
        if (!data.pinHash) continue;
        if (await verifyPasscode(pin.trim(), data.pinHash)) {
          found = data;
          break;
        }
      }
      if (!found) {
        setError("Invalid PIN, or no PIN set. Contact your lab owner.");
        return;
      }
      const labDoc = await getSubAdminDoc(found.subAdminUid);
      if (!labDoc) {
        setError("Lab not found");
        return;
      }
      setStudent(found);
      setLab(labDoc);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    setStudent(null);
    setLab(null);
    setPhone("");
    setPin("");
  };

  if (!student || !lab) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <Link to="/saas/login" className="text-xs text-neon-cyan hover:underline inline-flex items-center mb-4">
            <ArrowLeft className="h-3 w-3 mr-1" /> Back to login
          </Link>
          <Card className="cyber-glass cyber-glow-cyan border-neon-cyan/30">
            <CardHeader className="text-center">
              <div className="mx-auto p-3 rounded-xl bg-neon-cyan/10 cyber-glow-cyan w-fit mb-2">
                <GraduationCap className="h-8 w-8 text-neon-cyan" />
              </div>
              <CardTitle className="font-cyber text-neon-cyan tracking-wider text-lg uppercase">
                Student Portal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs uppercase tracking-wider">Phone</Label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="10-digit phone"
                    maxLength={10}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs uppercase tracking-wider">PIN</Label>
                  <Input
                    type="password"
                    inputMode="numeric"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="4-digit PIN"
                    maxLength={4}
                    className="text-center text-xl tracking-widest"
                    required
                  />
                </div>
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <Button type="submit" variant="neon" className="w-full" disabled={busy}>
                  {busy ? "Signing in..." : "Login"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const sortedPayments = [...(student.payments || [])].sort(
    (a, b) => new Date(b.paidDate as never).getTime() - new Date(a.paidDate as never).getTime()
  );
  const lastPayment = sortedPayments[0] ?? null;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-cyber text-xl md:text-2xl font-bold text-neon-green tracking-widest">
              Hi, {student.name.split(" ")[0]}!
            </h1>
            <p className="text-xs text-muted-foreground">{lab.labName}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-3 w-3 mr-1" /> Logout
          </Button>
        </div>

        <Card className="cyber-glass border-neon-cyan/30 cyber-glow-cyan">
          <CardHeader>
            <CardTitle className="text-sm font-cyber text-neon-cyan tracking-wider">
              Membership
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Field icon={<MapPin className="h-4 w-4 text-neon-cyan" />} label="Seat" value={student.seatNumber ?? "—"} />
              <Field icon={<IndianRupee className="h-4 w-4 text-neon-cyan" />} label="Fee" value={`₹${student.monthlyFee}`} />
              <Field icon={<Phone className="h-4 w-4 text-neon-cyan" />} label="Phone" value={student.phone} />
              <Field
                icon={<Calendar className="h-4 w-4 text-neon-cyan" />}
                label="Status"
                value={
                  student.isLocked ? (
                    <Badge variant="destructive">🔒 Locked</Badge>
                  ) : student.currentMonthPaid ? (
                    <Badge className="bg-neon-green/15 text-neon-green border-neon-green/40">Paid</Badge>
                  ) : (
                    <Badge variant="secondary" className="text-neon-orange">Unpaid</Badge>
                  )
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card className="cyber-glass">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-cyber text-neon-green tracking-wider">
              Payment History
            </CardTitle>
            {lastPayment && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => generateSaasReceipt(student, lastPayment, lab)}
              >
                <FileText className="h-3 w-3 mr-1" /> Latest Receipt
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {sortedPayments.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-4">No payments yet</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {sortedPayments.map((p, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg border border-border/30"
                  >
                    <div>
                      <p className="font-medium text-sm">{p.month}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(p.paidDate as never), "dd MMM yyyy")} • {p.mode}
                        {p.lateFee > 0 && ` • +₹${p.lateFee} late`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-neon-green font-cyber">₹{p.amount}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => generateSaasReceipt(student, p, lab)}
                      >
                        <FileText className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5">{icon}</div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}

// Re-export hashPasscode so admin/sub-admin pages can set student PINs
export { hashPasscode };
