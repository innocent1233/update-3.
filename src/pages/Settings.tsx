import { useState } from "react";
import { useStudyLab } from "@/context/StudyLabContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings as SettingsIcon, Bell, IndianRupee, Clock } from "lucide-react";
import { toast } from "sonner";
import { requestNotificationPermission, getNotificationPermission } from "@/lib/notifications";

export default function SettingsPage() {
  const { settings, updateSettings } = useStudyLab();
  const [labName, setLabName] = useState(settings.labName);
  const [totalSeats, setTotalSeats] = useState(settings.totalSeats.toString());
  const [overdueDays, setOverdueDays] = useState(settings.overdueDays.toString());
  const [dueDate, setDueDate] = useState(settings.dueDate.toString());

  // Late fee
  const [lateFeeEnabled, setLateFeeEnabled] = useState(settings.lateFee.enabled);
  const [lateFeeAmount, setLateFeeAmount] = useState(settings.lateFee.amount.toString());
  const [lateFeeAfterDays, setLateFeeAfterDays] = useState(settings.lateFee.afterDays.toString());
  const [lateFeeCompound, setLateFeeCompound] = useState(settings.lateFee.compound);

  // Notifications
  const [notifEnabled, setNotifEnabled] = useState(settings.notifications.enabled);
  const [notifTime, setNotifTime] = useState(settings.notifications.time);
  const [notifFor, setNotifFor] = useState(settings.notifications.notifyFor);
  const [notifSound, setNotifSound] = useState(settings.notifications.sound);

  const [portalEnabled, setPortalEnabled] = useState(settings.studentPortalEnabled);

  function handleSave() {
    updateSettings({
      labName: labName.trim() || "Study Lab",
      totalSeats: Number(totalSeats) || 60,
      overdueDays: Number(overdueDays) || 5,
      dueDate: Number(dueDate) || 1,
      lateFee: {
        enabled: lateFeeEnabled,
        amount: Number(lateFeeAmount) || 50,
        afterDays: Number(lateFeeAfterDays) || 5,
        compound: lateFeeCompound,
      },
      notifications: {
        enabled: notifEnabled,
        time: notifTime,
        notifyFor: notifFor,
        sound: notifSound,
      },
      studentPortalEnabled: portalEnabled,
    });
    toast.success("Settings saved");
  }

  async function handleEnableNotifications(checked: boolean) {
    if (checked) {
      const perm = getNotificationPermission();
      if (perm === "unsupported") {
        toast.error("Notifications are not supported in this browser");
        return;
      }
      const granted = await requestNotificationPermission();
      if (!granted) {
        toast.error("Notification permission denied");
        return;
      }
    }
    setNotifEnabled(checked);
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-cyber font-bold tracking-tight text-neon-green animate-fade-up">
        Settings
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lab Configuration */}
        <Card className="neon-border-top-cyan animate-fade-up-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neon-cyan">
              <SettingsIcon className="h-5 w-5" />
              <span className="font-cyber text-sm tracking-wider">Lab Configuration</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Lab Name</Label>
              <Input value={labName} onChange={(e) => setLabName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Total Seats</Label>
                <Input type="number" value={totalSeats} onChange={(e) => setTotalSeats(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Monthly Due Date</Label>
                <Input type="number" min="1" max="28" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Overdue After (days)</Label>
              <Input type="number" value={overdueDays} onChange={(e) => setOverdueDays(e.target.value)} />
              <p className="text-xs text-muted-foreground">
                Students unpaid after this many days into the month will be flagged overdue
              </p>
            </div>
            <div className="flex items-center justify-between pt-2">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Student Portal</Label>
              <Switch checked={portalEnabled} onCheckedChange={setPortalEnabled} />
            </div>
          </CardContent>
        </Card>

        {/* Late Fee Settings */}
        <Card className="neon-border-top-orange animate-fade-up-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neon-orange">
              <IndianRupee className="h-5 w-5" />
              <span className="font-cyber text-sm tracking-wider">Late Fee Settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Enable Late Fees</Label>
              <Switch checked={lateFeeEnabled} onCheckedChange={setLateFeeEnabled} />
            </div>
            {lateFeeEnabled && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label className="text-muted-foreground text-xs uppercase tracking-wider">Late Fee (₹)</Label>
                    <Input type="number" value={lateFeeAmount} onChange={(e) => setLateFeeAmount(e.target.value)} />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-muted-foreground text-xs uppercase tracking-wider">After Days</Label>
                    <Input type="number" value={lateFeeAfterDays} onChange={(e) => setLateFeeAfterDays(e.target.value)} />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-muted-foreground text-xs uppercase tracking-wider">Compound Weekly</Label>
                    <p className="text-xs text-muted-foreground mt-1">Add fee every week overdue</p>
                  </div>
                  <Switch checked={lateFeeCompound} onCheckedChange={setLateFeeCompound} />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card className="neon-border-top-pink animate-fade-up-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neon-pink">
              <Bell className="h-5 w-5" />
              <span className="font-cyber text-sm tracking-wider">Notification Settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Enable Notifications</Label>
              <Switch checked={notifEnabled} onCheckedChange={handleEnableNotifications} />
            </div>
            {notifEnabled && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label className="text-muted-foreground text-xs uppercase tracking-wider">Notify Time</Label>
                    <Input type="time" value={notifTime} onChange={(e) => setNotifTime(e.target.value)} />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-muted-foreground text-xs uppercase tracking-wider">Notify For</Label>
                    <Select value={notifFor} onValueChange={(v) => setNotifFor(v as "unpaid" | "overdue" | "both")}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="both">Both</SelectItem>
                        <SelectItem value="unpaid">Unpaid Only</SelectItem>
                        <SelectItem value="overdue">Overdue Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider">Sound</Label>
                  <Switch checked={notifSound} onCheckedChange={setNotifSound} />
                </div>
              </>
            )}
            <p className="text-xs text-muted-foreground">
              Permission: {getNotificationPermission() === "granted" ? "✅ Granted" : getNotificationPermission() === "denied" ? "❌ Denied" : "⏳ Not requested"}
            </p>
          </CardContent>
        </Card>

        {/* Due Date Info */}
        <Card className="neon-border-top-green animate-fade-up-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-neon-green">
              <Clock className="h-5 w-5" />
              <span className="font-cyber text-sm tracking-wider">Quick Info</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>• Monthly due date: <span className="text-neon-cyan">{dueDate}st</span> of each month</p>
            <p>• Overdue after: <span className="text-neon-orange">{overdueDays} days</span></p>
            {lateFeeEnabled && (
              <>
                <p>• Late fee: <span className="text-neon-pink">₹{lateFeeAmount}</span> after {lateFeeAfterDays} days</p>
                <p>• Mode: <span className="text-neon-cyan">{lateFeeCompound ? "Compound (weekly)" : "Flat (one-time)"}</span></p>
              </>
            )}
            <p>• Student portal: <span className={portalEnabled ? "text-neon-green" : "text-neon-pink"}>{portalEnabled ? "Enabled" : "Disabled"}</span></p>
          </CardContent>
        </Card>
      </div>

      <Button variant="neon" onClick={handleSave} className="animate-fade-up">
        Save All Settings
      </Button>
    </div>
  );
}
