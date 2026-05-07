import { useRef } from "react";
import { useStudyLab } from "@/context/StudyLabContext";
import { exportBackup, importBackup } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Upload, Shield } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export default function Backup() {
  const { students, settings, importData } = useStudyLab();
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleExport() {
    const json = exportBackup();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `StudyLab_Backup_${format(new Date(), "yyyy_MM_dd")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup exported successfully");
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const { students: stu, settings: sett } = importBackup(ev.target?.result as string);
        if (!confirm(`Import ${stu.length} students? This will replace all current data.`)) return;
        importData(stu, sett);
        toast.success(`Imported ${stu.length} students successfully`);
      } catch {
        toast.error("Invalid backup file");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-cyber font-bold tracking-tight text-neon-green animate-fade-up">
        Backup & Restore
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="neon-border-top-green animate-fade-up-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neon-green">
              <Download className="h-5 w-5" />
              <span className="font-cyber text-sm tracking-wider">Export Backup</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Download all data as a JSON file. Includes {students.length} students and all payment records.
            </p>
            <Button variant="neon" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export Backup
            </Button>
          </CardContent>
        </Card>

        <Card className="neon-border-top-cyan animate-fade-up-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neon-cyan">
              <Upload className="h-5 w-5" />
              <span className="font-cyber text-sm tracking-wider">Import Backup</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Restore data from a previously exported JSON file. This will replace all current data.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" />
              Import Backup
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="neon-border-top-green animate-fade-up-3">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-neon-green">
            <Shield className="h-5 w-5" />
            <span className="font-cyber text-sm tracking-wider">Auto-Save Active</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            All changes are automatically saved to your browser's local storage. No manual save needed.
            We recommend exporting a backup regularly for safety.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
