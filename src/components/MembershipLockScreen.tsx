import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lock, Phone, AlertCircle } from "lucide-react";
import { verifySubAdminPasscode, unlockStudent } from "@/lib/saas/membershipService";
import type { SaasStudent } from "@/lib/saas/types";
import { toast } from "@/components/ui/sonner";

interface Props {
  student: SaasStudent;
  subAdminUid: string;
  onUnlock: () => void;
  onClose?: () => void;
}

export default function MembershipLockScreen({ student, subAdminUid, onUnlock, onClose }: Props) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const blocked = attempts >= 3;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) return;
    setError(null);
    setBusy(true);
    try {
      const ok = await verifySubAdminPasscode(subAdminUid, passcode.trim());
      if (!ok) {
        const next = attempts + 1;
        setAttempts(next);
        setError(next >= 3 ? "Too many attempts. Refresh to try again." : `Invalid passcode (${3 - next} left)`);
        return;
      }
      await unlockStudent(student.uid);
      toast.success("Membership unlocked");
      onUnlock();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="max-w-md w-full border-neon-pink/40 cyber-glow-pink">
        <CardContent className="p-6 space-y-5">
          <div className="text-center space-y-2">
            <div className="inline-flex p-4 rounded-xl bg-neon-pink/10">
              <Lock className="h-10 w-10 text-neon-pink" />
            </div>
            <h2 className="font-cyber text-xl font-bold text-neon-pink uppercase tracking-widest">
              Membership Expired
            </h2>
          </div>

          <div className="bg-secondary/30 rounded-lg p-3 space-y-1 text-sm">
            <Row label="Student" value={student.name} />
            <Row label="Phone" value={student.phone} />
            <Row label="Days Overdue" value={`${student.daysOverdue} days`} highlight />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleUnlock} className="space-y-3">
            <div className="space-y-1">
              <Label>Lab Owner Passcode</Label>
              <Input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="text-center text-xl tracking-widest"
                required
                autoFocus
              />
            </div>
            <Button type="submit" variant="neon" className="w-full" disabled={busy || blocked}>
              {busy ? "Verifying..." : blocked ? "Locked" : "Unlock Access"}
            </Button>
            {onClose && (
              <Button type="button" variant="outline" className="w-full" onClick={onClose}>
                Cancel
              </Button>
            )}
          </form>

          <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
            <Phone className="h-3 w-3" /> Contact your lab owner for the passcode
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
      <span className={highlight ? "font-bold text-neon-pink" : "font-medium"}>{value}</span>
    </div>
  );
}
