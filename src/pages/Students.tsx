import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useStudyLab } from "@/context/StudyLabContext";
import { Student, Payment, generatePin, hashPin } from "@/lib/store";
import { generateReceipt } from "@/lib/pdf";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import {
  UserPlus,
  Search,
  CheckCircle2,
  FileText,
  Pencil,
  Trash2,
  History,
  Printer,
  Download,
} from "lucide-react";
import { toast } from "sonner";

type FilterType = "All" | "Paid" | "Unpaid" | "Overdue";
type SortType = "name" | "date" | "status";

interface StudentFormProps {
  formName: string;
  setFormName: (v: string) => void;
  formPhone: string;
  setFormPhone: (v: string) => void;
  formEmail: string;
  setFormEmail: (v: string) => void;
  formFee: string;
  setFormFee: (v: string) => void;
  formJoining: string;
  setFormJoining: (v: string) => void;
  formStatus: "Active" | "Inactive";
  setFormStatus: (v: "Active" | "Inactive") => void;
  formSeat: string;
  setFormSeat: (v: string) => void;
  formPin: string;
  setFormPin: (v: string) => void;
  totalSeats: number;
  onSubmit: () => void;
  submitLabel: string;
}

function StudentForm({
  formName, setFormName,
  formPhone, setFormPhone,
  formEmail, setFormEmail,
  formFee, setFormFee,
  formJoining, setFormJoining,
  formStatus, setFormStatus,
  formSeat, setFormSeat,
  formPin, setFormPin,
  totalSeats,
  onSubmit,
  submitLabel,
}: StudentFormProps) {
  return (
    <div className="grid gap-4 py-2 max-h-[60vh] overflow-y-auto">
      <div className="grid gap-2">
        <Label className="text-muted-foreground text-xs uppercase tracking-wider">Name *</Label>
        <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Student name" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Phone (10 digits) *</Label>
          <Input value={formPhone} onChange={(e) => setFormPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="9876543210" />
        </div>
        <div className="grid gap-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Email</Label>
          <Input value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="email@example.com" type="email" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="grid gap-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Monthly Fee (₹) *</Label>
          <Input value={formFee} onChange={(e) => setFormFee(e.target.value.replace(/\D/g, ""))} placeholder="500" />
        </div>
        <div className="grid gap-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Seat #</Label>
          <Input type="number" min={1} max={totalSeats} value={formSeat} onChange={(e) => setFormSeat(e.target.value)} placeholder={`1-${totalSeats}`} />
        </div>
        <div className="grid gap-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">PIN (4-digit)</Label>
          <Input value={formPin} onChange={(e) => setFormPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="Auto" maxLength={4} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Joining Date *</Label>
          <Input type="date" value={formJoining} onChange={(e) => setFormJoining(e.target.value)} />
        </div>
        <div className="grid gap-2">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Status</Label>
          <Select value={formStatus} onValueChange={(v) => setFormStatus(v as "Active" | "Inactive")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <DialogFooter>
        <Button variant="neon" onClick={onSubmit}>{submitLabel}</Button>
      </DialogFooter>
    </div>
  );
}

export default function Students() {
  const {
    students,
    settings,
    addStudent,
    updateStudent,
    deleteStudent,
    addPayment,
    bulkAddPayment,
    getStatus,
    getOverdue,
    getLastPay,
    getLateFee,
    isSeatTaken,
  } = useStudyLab();

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("All");
  const [sort, setSort] = useState<SortType>("name");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showPayDialog, setShowPayDialog] = useState<Student | null>(null);
  const [showEditDialog, setShowEditDialog] = useState<Student | null>(null);
  const [showHistoryDialog, setShowHistoryDialog] = useState<Student | null>(null);
  const [showBulkPayDialog, setShowBulkPayDialog] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formFee, setFormFee] = useState("");
  const [formJoining, setFormJoining] = useState(format(new Date(), "yyyy-MM-dd"));
  const [formStatus, setFormStatus] = useState<"Active" | "Inactive">("Active");
  const [formSeat, setFormSeat] = useState("");
  const [formPin, setFormPin] = useState("");

  const [payDate, setPayDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<"Cash" | "Online" | "Cheque">("Cash");
  const [payNotes, setPayNotes] = useState("");

  useEffect(() => {
    if (searchParams.get("action") === "add") {
      setShowAddDialog(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    let list = students.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(search.toLowerCase()) || s.phone.includes(search);
      if (!matchSearch) return false;
      if (filter === "All") return true;
      return getStatus(s) === filter;
    });

    list.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "date") {
        const da = getLastPay(a) || "0";
        const db = getLastPay(b) || "0";
        return db.localeCompare(da);
      }
      const order = { Overdue: 0, Unpaid: 1, Paid: 2 };
      return order[getStatus(a)] - order[getStatus(b)];
    });

    return list;
  }, [students, search, filter, sort, getStatus, getLastPay]);

  function resetForm() {
    setFormName("");
    setFormPhone("");
    setFormEmail("");
    setFormFee("");
    setFormJoining(format(new Date(), "yyyy-MM-dd"));
    setFormStatus("Active");
    setFormSeat("");
    setFormPin("");
  }

  function handleAdd() {
    if (!formName.trim() || !formPhone.trim() || !formFee) {
      toast.error("Please fill all required fields");
      return;
    }
    if (!/^\d{10}$/.test(formPhone)) {
      toast.error("Phone must be 10 digits");
      return;
    }
    const seatNum = formSeat ? Number(formSeat) : undefined;
    if (seatNum && (seatNum < 1 || seatNum > settings.totalSeats)) {
      toast.error(`Seat must be between 1 and ${settings.totalSeats}`);
      return;
    }
    if (seatNum && isSeatTaken(seatNum)) {
      toast.error("This seat is already taken");
      return;
    }
    const pin = formPin || generatePin();
    addStudent({
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim(),
      monthlyFee: Number(formFee),
      joiningDate: formJoining,
      status: formStatus,
      seat: seatNum,
      pin: hashPin(pin),
    });
    toast.success(`Student added! PIN: ${pin}`, { duration: 8000 });
    setShowAddDialog(false);
    resetForm();
  }

  function handleEdit() {
    if (!showEditDialog) return;
    if (!formName.trim() || !formPhone.trim() || !formFee) {
      toast.error("Please fill all required fields");
      return;
    }
    const seatNum = formSeat ? Number(formSeat) : undefined;
    if (seatNum && (seatNum < 1 || seatNum > settings.totalSeats)) {
      toast.error(`Seat must be between 1 and ${settings.totalSeats}`);
      return;
    }
    if (seatNum && isSeatTaken(seatNum, showEditDialog.id)) {
      toast.error("This seat is already taken");
      return;
    }
    const updates: Partial<Student> = {
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim(),
      monthlyFee: Number(formFee),
      joiningDate: formJoining,
      status: formStatus,
      seat: seatNum,
    };
    if (formPin) {
      updates.pin = hashPin(formPin);
    }
    updateStudent(showEditDialog.id, updates);
    if (formPin) {
      toast.success(`Updated! New PIN: ${formPin}`, { duration: 8000 });
    } else {
      toast.success("Student updated");
    }
    setShowEditDialog(null);
    resetForm();
  }

  function openEdit(s: Student) {
    setFormName(s.name);
    setFormPhone(s.phone);
    setFormEmail(s.email);
    setFormFee(s.monthlyFee.toString());
    setFormJoining(s.joiningDate);
    setFormStatus(s.status);
    setFormSeat(s.seat?.toString() || "");
    setFormPin("");
    setShowEditDialog(s);
  }

  function handlePayment() {
    if (!showPayDialog || !payAmount) return;
    const lateFee = getLateFee(showPayDialog);
    addPayment(showPayDialog.id, {
      date: payDate,
      amount: Number(payAmount),
      mode: payMode,
      notes: payNotes,
      lateFee,
    });
    toast.success("Payment recorded");
    setShowPayDialog(null);
    setPayNotes("");
  }

  function openPayDialog(s: Student) {
    const lateFee = getLateFee(s);
    setPayAmount((s.monthlyFee + lateFee).toString());
    setPayDate(format(new Date(), "yyyy-MM-dd"));
    setPayMode("Cash");
    setPayNotes(lateFee > 0 ? `Includes ₹${lateFee} late fee` : "");
    setShowPayDialog(s);
  }

  function handleDelete(s: Student) {
    if (confirm(`Delete ${s.name}? This cannot be undone.`)) {
      deleteStudent(s.id);
      toast.success("Student deleted");
    }
  }

  function handleReceipt(s: Student) {
    const lastPayment =
      s.payments.length > 0
        ? [...s.payments].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          )[0]
        : null;
    generateReceipt(s, lastPayment, settings);
    toast.success("Receipt downloaded");
  }

  // Bulk actions
  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((s) => s.id)));
    }
  }

  function handleBulkPay() {
    if (selectedIds.size === 0 || !payAmount) return;
    bulkAddPayment(Array.from(selectedIds), {
      date: payDate,
      amount: Number(payAmount),
      mode: payMode,
      notes: payNotes || "Bulk payment",
    });
    toast.success(`${selectedIds.size} payments recorded`);
    setShowBulkPayDialog(false);
    setSelectedIds(new Set());
  }

  function handleBulkDelete() {
    if (!confirm(`Delete ${selectedIds.size} students? This cannot be undone.`)) return;
    selectedIds.forEach((id) => deleteStudent(id));
    toast.success(`${selectedIds.size} students deleted`);
    setSelectedIds(new Set());
  }

  function handleBulkReceipts() {
    const selected = students.filter((s) => selectedIds.has(s.id));
    selected.forEach((s) => {
      const lastPayment = s.payments.length > 0
        ? [...s.payments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
        : null;
      generateReceipt(s, lastPayment, settings);
    });
    toast.success(`${selected.length} receipts generated`);
  }

  function getStatusBadge(s: Student) {
    const status = getStatus(s);
    if (status === "Paid") return <Badge className="status-paid border-0 text-[11px]">Paid</Badge>;
    if (status === "Overdue")
      return <Badge className="status-overdue border-0 text-[11px]">Overdue</Badge>;
    return <Badge className="status-unpaid border-0 text-[11px]">Unpaid</Badge>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up">
        <h2 className="text-2xl font-cyber font-bold tracking-tight text-neon-green">Students</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
          <Button variant="neon" onClick={() => { resetForm(); setShowAddDialog(true); }}>
            <UserPlus className="mr-2 h-4 w-4" /> Add Student
          </Button>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 p-3 bg-secondary/40 rounded-lg border border-primary/20 animate-fade-up print:hidden">
          <span className="text-sm text-neon-cyan font-medium">{selectedIds.size} selected</span>
          <Button size="sm" variant="neon" onClick={() => {
            setPayDate(format(new Date(), "yyyy-MM-dd"));
            setPayAmount("");
            setPayMode("Cash");
            setPayNotes("");
            setShowBulkPayDialog(true);
          }}>
            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Mark Paid
          </Button>
          <Button size="sm" variant="outline" onClick={handleBulkReceipts}>
            <Download className="mr-1 h-3.5 w-3.5" /> Receipts
          </Button>
          <Button size="sm" variant="outline" onClick={handleBulkDelete} className="hover:border-neon-pink hover:text-neon-pink">
            <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
          </Button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 animate-fade-up-1 print:hidden">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by name or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All</SelectItem>
            <SelectItem value="Paid">Paid</SelectItem>
            <SelectItem value="Unpaid">Unpaid</SelectItem>
            <SelectItem value="Overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as SortType)}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Sort: Name</SelectItem>
            <SelectItem value="date">Sort: Payment Date</SelectItem>
            <SelectItem value="status">Sort: Status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="animate-fade-up-2 overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="w-10 print:hidden">
                    <Checkbox
                      checked={filtered.length > 0 && selectedIds.size === filtered.length}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="text-muted-foreground text-[11px] uppercase tracking-wider">Name</TableHead>
                  <TableHead className="hidden sm:table-cell text-muted-foreground text-[11px] uppercase tracking-wider">Phone</TableHead>
                  <TableHead className="text-muted-foreground text-[11px] uppercase tracking-wider">Seat</TableHead>
                  <TableHead className="text-muted-foreground text-[11px] uppercase tracking-wider">Fee</TableHead>
                  <TableHead className="text-muted-foreground text-[11px] uppercase tracking-wider">Status</TableHead>
                  <TableHead className="hidden md:table-cell text-muted-foreground text-[11px] uppercase tracking-wider">Last Payment</TableHead>
                  <TableHead className="hidden md:table-cell text-muted-foreground text-[11px] uppercase tracking-wider">Overdue</TableHead>
                  <TableHead className="text-right text-muted-foreground text-[11px] uppercase tracking-wider print:hidden">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      <p className="font-cyber text-sm">No students found</p>
                      <p className="text-xs mt-1">Add your first student to get started</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((s) => {
                    const status = getStatus(s);
                    const lateFee = getLateFee(s);
                    const rowBorder =
                      status === "Overdue"
                        ? "border-l-2 border-l-neon-pink"
                        : status === "Unpaid"
                        ? "border-l-2 border-l-neon-orange"
                        : "border-l-2 border-l-neon-green";
                    return (
                      <TableRow key={s.id} className={`${rowBorder} border-b border-border/30 hover:bg-primary/5 transition-colors`}>
                        <TableCell className="print:hidden">
                          <Checkbox checked={selectedIds.has(s.id)} onCheckedChange={() => toggleSelect(s.id)} />
                        </TableCell>
                        <TableCell className="font-medium">
                          {s.name}
                          {s.status === "Inactive" && <Badge variant="secondary" className="ml-2 text-[10px]">Inactive</Badge>}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">{s.phone}</TableCell>
                        <TableCell className="text-muted-foreground">{s.seat || "—"}</TableCell>
                        <TableCell>
                          <span className="text-neon-cyan font-medium">₹{s.monthlyFee}</span>
                          {lateFee > 0 && (
                            <span className="block text-[10px] text-neon-pink">+₹{lateFee} late</span>
                          )}
                        </TableCell>
                        <TableCell>{getStatusBadge(s)}</TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                          {getLastPay(s) ? format(new Date(getLastPay(s)!), "dd MMM yyyy") : "—"}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {status !== "Paid" ? (
                            <span className={status === "Overdue" ? "text-neon-pink font-medium" : "text-neon-orange"}>
                              {getOverdue(s)} days
                            </span>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="print:hidden">
                          <div className="flex justify-end gap-1 flex-wrap">
                            {status !== "Paid" && (
                              <Button size="sm" variant="outline" onClick={() => openPayDialog(s)} title="Mark Paid" className="hover:border-neon-green hover:text-neon-green">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => handleReceipt(s)} title="Receipt" className="hover:border-neon-cyan hover:text-neon-cyan">
                              <FileText className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setShowHistoryDialog(s)} title="History" className="hover:border-neon-cyan hover:text-neon-cyan">
                              <History className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => openEdit(s)} title="Edit" className="hover:border-neon-cyan hover:text-neon-cyan">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleDelete(s)} title="Delete" className="hover:border-neon-pink hover:text-neon-pink">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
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

      {/* Add Student Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="cyber-glass border-primary/20 max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-cyber text-neon-green tracking-wider">Add New Student</DialogTitle>
          </DialogHeader>
          <StudentForm
            formName={formName} setFormName={setFormName}
            formPhone={formPhone} setFormPhone={setFormPhone}
            formEmail={formEmail} setFormEmail={setFormEmail}
            formFee={formFee} setFormFee={setFormFee}
            formJoining={formJoining} setFormJoining={setFormJoining}
            formStatus={formStatus} setFormStatus={setFormStatus}
            formSeat={formSeat} setFormSeat={setFormSeat}
            formPin={formPin} setFormPin={setFormPin}
            totalSeats={settings.totalSeats}
            onSubmit={handleAdd}
            submitLabel="Add Student"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Student Dialog */}
      <Dialog open={!!showEditDialog} onOpenChange={(o) => !o && setShowEditDialog(null)}>
        <DialogContent className="cyber-glass border-primary/20 max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-cyber text-neon-cyan tracking-wider">Edit Student</DialogTitle>
          </DialogHeader>
          <StudentForm
            formName={formName} setFormName={setFormName}
            formPhone={formPhone} setFormPhone={setFormPhone}
            formEmail={formEmail} setFormEmail={setFormEmail}
            formFee={formFee} setFormFee={setFormFee}
            formJoining={formJoining} setFormJoining={setFormJoining}
            formStatus={formStatus} setFormStatus={setFormStatus}
            formSeat={formSeat} setFormSeat={setFormSeat}
            formPin={formPin} setFormPin={setFormPin}
            totalSeats={settings.totalSeats}
            onSubmit={handleEdit}
            submitLabel="Save Changes"
          />
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={!!showPayDialog} onOpenChange={(o) => !o && setShowPayDialog(null)}>
        <DialogContent className="cyber-glass border-primary/20">
          <DialogHeader>
            <DialogTitle className="font-cyber text-neon-green tracking-wider text-sm">
              Payment Gateway — {showPayDialog?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {showPayDialog && getLateFee(showPayDialog) > 0 && (
              <div className="p-3 bg-[hsl(var(--neon-pink)/0.1)] rounded-lg border border-[hsl(var(--neon-pink)/0.3)]">
                <p className="text-xs text-neon-pink font-medium">LATE FEE APPLIED</p>
                <p className="text-sm mt-1">
                  Original: ₹{showPayDialog.monthlyFee} + Late: ₹{getLateFee(showPayDialog)} = <span className="text-neon-pink font-bold">₹{showPayDialog.monthlyFee + getLateFee(showPayDialog)}</span>
                </p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Payment Date</Label>
                <Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Amount (₹)</Label>
                <Input value={payAmount} onChange={(e) => setPayAmount(e.target.value.replace(/\D/g, ""))} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Payment Mode</Label>
              <Select value={payMode} onValueChange={(v) => setPayMode(v as "Cash" | "Online" | "Cheque")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Online">Online</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Notes</Label>
              <Input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="Optional notes" />
            </div>
            <DialogFooter>
              <Button variant="neon" onClick={handlePayment}>Record Payment</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Payment Dialog */}
      <Dialog open={showBulkPayDialog} onOpenChange={setShowBulkPayDialog}>
        <DialogContent className="cyber-glass border-primary/20 max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-cyber text-neon-green tracking-wider text-sm">
              Bulk Payment — {selectedIds.size} students
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="max-h-[200px] overflow-y-auto space-y-1">
              {students.filter((s) => selectedIds.has(s.id)).map((s) => (
                <div key={s.id} className="flex justify-between text-sm p-2 bg-secondary/30 rounded">
                  <span>{s.name}</span>
                  <span className="text-neon-cyan">₹{s.monthlyFee}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Date</Label>
                <Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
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
            </div>
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Notes</Label>
              <Input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="Bulk payment notes" />
            </div>
            <DialogFooter>
              <Button variant="neon" onClick={() => {
                if (selectedIds.size === 0) return;
                // Use each student's fee
                students.filter((s) => selectedIds.has(s.id)).forEach((s) => {
                  addPayment(s.id, {
                    date: payDate,
                    amount: s.monthlyFee,
                    mode: payMode,
                    notes: payNotes || "Bulk payment",
                  });
                });
                toast.success(`${selectedIds.size} payments recorded`);
                setShowBulkPayDialog(false);
                setSelectedIds(new Set());
              }}>
                Mark All as Paid
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment History Dialog */}
      <Dialog open={!!showHistoryDialog} onOpenChange={(o) => !o && setShowHistoryDialog(null)}>
        <DialogContent className="cyber-glass border-primary/20">
          <DialogHeader>
            <DialogTitle className="font-cyber text-neon-cyan tracking-wider text-sm">
              Payment History — {showHistoryDialog?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {showHistoryDialog && showHistoryDialog.payments.length === 0 ? (
              <p className="text-muted-foreground text-center py-6 font-cyber text-xs">No payments recorded</p>
            ) : (
              [...(showHistoryDialog?.payments || [])]
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-secondary/40 rounded-lg border border-border/50 hover:border-primary/20 transition-colors">
                    <div>
                      <p className="font-medium text-sm">{format(new Date(p.date), "dd MMM yyyy")}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.mode}{p.notes ? ` • ${p.notes}` : ""}
                        {p.lateFee ? ` • Late fee: ₹${p.lateFee}` : ""}
                      </p>
                    </div>
                    <p className="font-bold text-neon-green font-cyber">₹{p.amount}</p>
                  </div>
                ))
            )}
          </div>
          {showHistoryDialog && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="print:hidden"
            >
              <Printer className="mr-2 h-3.5 w-3.5" /> Print History
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
