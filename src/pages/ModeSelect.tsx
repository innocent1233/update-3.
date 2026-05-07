import { useNavigate } from "react-router-dom";
import { Database, Cloud } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { setAppMode } from "@/lib/appMode";

export default function ModeSelect() {
  const navigate = useNavigate();

  const choose = (mode: "solo" | "saas") => {
    setAppMode(mode);
    if (mode === "solo") navigate("/solo", { replace: true });
    else navigate("/saas/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-10 animate-fade-up">
          <img
            src="/logo.png"
            alt="Library X"
            width={120}
            height={120}
            className="mx-auto h-[120px] w-[120px] object-contain mb-3 drop-shadow-[0_0_20px_hsl(var(--neon-green)/0.5)]"
          />
          <h1 className="font-cyber text-3xl md:text-4xl font-bold text-neon-green tracking-widest uppercase mb-1">
            Library X
          </h1>
          <p className="text-[11px] uppercase tracking-[0.3em] text-neon-cyan/80 mb-2">
            Study Lab Management System
          </p>
          <p className="text-muted-foreground text-sm">
            Choose how you want to use the application
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="cursor-pointer hover:border-neon-green/50 transition-all" onClick={() => choose("solo")}>
            <CardContent className="p-8 text-center space-y-4">
              <div className="inline-flex p-4 rounded-xl bg-neon-cyan/10">
                <Database className="h-10 w-10 text-neon-cyan" />
              </div>
              <h2 className="font-cyber text-xl font-bold text-neon-cyan uppercase tracking-wider">
                Solo Mode
              </h2>
              <p className="text-sm text-muted-foreground">
                Single lab. All data stays on this device (localStorage). Works offline. No login required.
              </p>
              <Button variant="outline" className="w-full" onClick={() => choose("solo")}>
                Use Solo Mode
              </Button>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-neon-pink/50 transition-all" onClick={() => choose("saas")}>
            <CardContent className="p-8 text-center space-y-4">
              <div className="inline-flex p-4 rounded-xl bg-neon-pink/10">
                <Cloud className="h-10 w-10 text-neon-pink" />
              </div>
              <h2 className="font-cyber text-xl font-bold text-neon-pink uppercase tracking-wider">
                SaaS Mode
              </h2>
              <p className="text-sm text-muted-foreground">
                Multi-lab. Admin manages sub-admins (lab owners). Cloud sync via Firebase. Requires login.
              </p>
              <Button variant="neon" className="w-full" onClick={() => choose("saas")}>
                Use SaaS Mode
              </Button>
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          You can switch modes anytime from the header.
        </p>
      </div>
    </div>
  );
}
