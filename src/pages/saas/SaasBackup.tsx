import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Upload, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import { useSaasAuth } from "@/context/SaasAuthContext";
import { listStudentsForSubAdmin, addStudent } from "@/lib/saas/subAdminService";
import { downloadJSON } from "@/lib/saas/saasPdf";
import { toast } from "@/components/ui/sonner";
import type { SaasStudent } from "@/lib/saas/types";

export default function SaasBackup() {
  const { subAdmin } = useSaasAuth();
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    if (!subAdmin) return;
    setBusy(true);
    try {
      const students = await listStudentsForSubAdmin(subAdmin.uid);
      downloadJSON(
        `${subAdmin.labName.replace(/\s+/g, "_")}_Backup_${new Date().toISOString().slice(0, 10)}.json`,
        {
          version: 1,
          exportedAt: new Date().toISOString(),
          lab: {
            uid: subAdmin.uid,
            labName: subAdmin.labName,
            ownerName: subAdmin.ownerName,
            email: subAdmin.email,
          },
          students,
        }
      );
      toast.success(`Exported ${students.length} students`);
    } catch (e) {
      toast.error("Export failed: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (file: File) => {
    if (!subAdmin) return;
    if (!confirm("Import will ADD students from the backup. Continue?")) return;
    setBusy(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text) as { students?: SaasStudent[] };
      if (!Array.isArray(data.students)) throw new Error("Invalid backup file");
      let added = 0;
      for (const s of data.students) {
        await addStudent(subAdmin.uid, subAdmin.adminUid, {
          name: s.name,
          phone: s.phone,
          email: s.email,
          seatNumber: s.seatNumber ?? null,
          joiningDate: s.joiningDate,
          monthlyFee: s.monthlyFee,
        });
        added++;
      }
      toast.success(`Imported ${added} students`);
    } catch (e) {
      toast.error("Import failed: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!subAdmin) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link to="/saas/subadmin/dashboard" className="text-xs text-neon-cyan hover:underline">
          <ArrowLeft className="inline h-3 w-3" /> Back
        </Link>
        <h1 className="font-cyber text-2xl md:text-3xl font-bold text-neon-green uppercase tracking-widest mt-1">
          Backup &amp; Restore
        </h1>
      </div>

      <Card className="cyber-glass">
        <CardHeader>
          <CardTitle className="text-sm font-cyber text-neon-cyan tracking-wider">
            Export Lab Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Downloads a JSON file containing all students and their payment history for{" "}
            <span className="text-foreground font-medium">{subAdmin.labName}</span>.
          </p>
          <Button variant="neon" onClick={handleExport} disabled={busy}>
            <Download className="h-4 w-4 mr-1" /> {busy ? "Exporting..." : "Export Backup"}
          </Button>
        </CardContent>
      </Card>

      <Card className="cyber-glass">
        <CardHeader>
          <CardTitle className="text-sm font-cyber text-neon-orange tracking-wider">
            Import Backup
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-2 p-3 rounded bg-neon-orange/10 border border-neon-orange/30 text-xs">
            <AlertTriangle className="h-4 w-4 text-neon-orange shrink-0 mt-0.5" />
            <p>
              Importing creates new student records (does not overwrite). Existing students stay
              untouched. Use with care.
            </p>
          </div>
          <input
            type="file"
            accept="application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImport(f);
              e.target.value = "";
            }}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-secondary file:text-foreground hover:file:bg-secondary/80"
          />
        </CardContent>
      </Card>
    </div>
  );
}
