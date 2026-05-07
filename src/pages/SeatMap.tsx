import { useMemo, useState } from "react";
import { useStudyLab } from "@/context/StudyLabContext";
import { Student } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Printer, MapPin, Users, IndianRupee, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export default function SeatMap() {
  const { students, settings, getStatus, addPayment, isSeatTaken } = useStudyLab();
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
  const [showPayDialog, setShowPayDialog] = useState<Student | null>(null);
  const [payDate, setPayDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<"Cash" | "Online" | "Cheque">("Cash");

  const seatMap = useMemo(() => {
    const map: Record<number, Student | null> = {};
    for (let i = 1; i <= settings.totalSeats; i++) map[i] = null;
    students
      .filter((s) => s.status === "Active" && s.seat)
      .forEach((s) => {
        if (s.seat) map[s.seat] = s;
      });
    return map;
  }, [students, settings.totalSeats]);

  const selectedStudent = selectedSeat ? seatMap[selectedSeat] : null;
  const occupiedCount = Object.values(seatMap).filter(Boolean).length;
  const occupancyRate = settings.totalSeats
    ? ((occupiedCount / settings.totalSeats) * 100).toFixed(0)
    : "0";

  function getSeatColor(seat: number) {
    const student = seatMap[seat];
    if (!student) return "bg-secondary/40 border-border/50 hover:border-muted-foreground/50";
    const status = getStatus(student);
    if (status === "Paid") return "bg-[hsl(var(--neon-green)/0.12)] border-[hsl(var(--neon-green)/0.5)] hover:cyber-glow-green";
    if (status === "Overdue") return "bg-[hsl(var(--neon-pink)/0.12)] border-[hsl(var(--neon-pink)/0.5)] hover:cyber-glow-pink";
    return "bg-[hsl(var(--neon-orange)/0.12)] border-[hsl(var(--neon-orange)/0.5)] hover:cyber-glow-orange";
  }

  function handlePay() {
    if (!showPayDialog || !payAmount) return;
    addPayment(showPayDialog.id, {
      date: payDate,
      amount: Number(payAmount),
      mode: payMode,
      notes: "",
    });
    toast.success("Payment recorded");
    setShowPayDialog(null);
  }

  const cols = settings.totalSeats <= 60 ? 10 : 8;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up">
        <h2 className="text-2xl font-cyber font-bold tracking-tight text-neon-green">
          Seat Map
        </h2>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">
          <Printer className="mr-2 h-4 w-4" /> Print Seat Map
        </Button>
      </div>

      {/* Analytics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-fade-up-1 print:hidden">
        <Card className="neon-border-top-cyan">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <MapPin className="h-3 w-3" /> Total Seats
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold font-cyber text-neon-cyan">{settings.totalSeats}</p></CardContent>
        </Card>
        <Card className="neon-border-top-green">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Users className="h-3 w-3" /> Occupied
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold font-cyber text-neon-green">{occupiedCount}</p></CardContent>
        </Card>
        <Card className="neon-border-top-orange">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <BarChart3 className="h-3 w-3" /> Occupancy
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold font-cyber text-neon-orange">{occupancyRate}%</p></CardContent>
        </Card>
        <Card className="neon-border-top-pink">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <IndianRupee className="h-3 w-3" /> Vacant
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold font-cyber text-neon-pink">{settings.totalSeats - occupiedCount}</p></CardContent>
        </Card>
      </div>

      {/* Seat Grid */}
      <Card className="animate-fade-up-2">
        <CardContent className="p-4">
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: settings.totalSeats }, (_, i) => i + 1).map((seat) => {
              const student = seatMap[seat];
              return (
                <button
                  key={seat}
                  onClick={() => setSelectedSeat(seat)}
                  className={`relative p-2 rounded-lg border text-center transition-all duration-200 hover:scale-105 cursor-pointer ${getSeatColor(seat)} ${selectedSeat === seat ? "ring-2 ring-primary" : ""}`}
                >
                  <span className="text-[10px] font-cyber text-muted-foreground block">{seat}</span>
                  {student && (
                    <span className="text-[9px] truncate block mt-0.5 text-foreground">
                      {student.name.split(" ")[0]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground animate-fade-up-3">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[hsl(var(--neon-green)/0.3)] border border-[hsl(var(--neon-green)/0.5)]" /> Paid</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[hsl(var(--neon-orange)/0.3)] border border-[hsl(var(--neon-orange)/0.5)]" /> Unpaid</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[hsl(var(--neon-pink)/0.3)] border border-[hsl(var(--neon-pink)/0.5)]" /> Overdue</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-secondary/40 border border-border/50" /> Vacant</span>
      </div>

      {/* Student Detail Dialog */}
      <Dialog open={selectedSeat !== null} onOpenChange={(o) => !o && setSelectedSeat(null)}>
        <DialogContent className="cyber-glass border-primary/20">
          <DialogHeader>
            <DialogTitle className="font-cyber text-neon-cyan tracking-wider text-sm">
              Seat #{selectedSeat}
            </DialogTitle>
          </DialogHeader>
          {selectedStudent ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground text-xs">Name:</span><p className="font-medium">{selectedStudent.name}</p></div>
                <div><span className="text-muted-foreground text-xs">Phone:</span><p className="font-medium">{selectedStudent.phone}</p></div>
                <div><span className="text-muted-foreground text-xs">Fee:</span><p className="font-medium text-neon-cyan">₹{selectedStudent.monthlyFee}</p></div>
                <div><span className="text-muted-foreground text-xs">Status:</span>
                  <p>{getStatus(selectedStudent) === "Paid" ? <Badge className="status-paid border-0">Paid</Badge> : getStatus(selectedStudent) === "Overdue" ? <Badge className="status-overdue border-0">Overdue</Badge> : <Badge className="status-unpaid border-0">Unpaid</Badge>}</p>
                </div>
              </div>
              {getStatus(selectedStudent) !== "Paid" && (
                <Button
                  variant="neon"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setPayAmount(selectedStudent.monthlyFee.toString());
                    setPayDate(format(new Date(), "yyyy-MM-dd"));
                    setShowPayDialog(selectedStudent);
                    setSelectedSeat(null);
                  }}
                >
                  Mark as Paid
                </Button>
              )}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">
              <span className="text-neon-green font-cyber">VACANT</span>
              <br />
              <span className="text-xs">Assign a student to this seat from the Students page</span>
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* Quick Payment Dialog */}
      <Dialog open={!!showPayDialog} onOpenChange={(o) => !o && setShowPayDialog(null)}>
        <DialogContent className="cyber-glass border-primary/20">
          <DialogHeader>
            <DialogTitle className="font-cyber text-neon-green tracking-wider text-sm">
              Payment — {showPayDialog?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Date</Label>
                <Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Amount (₹)</Label>
                <Input value={payAmount} onChange={(e) => setPayAmount(e.target.value.replace(/\D/g, ""))} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Mode</Label>
              <Select value={payMode} onValueChange={(v) => setPayMode(v as "Cash" | "Online" | "Cheque")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Online">Online</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="neon" onClick={handlePay}>Record Payment</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
