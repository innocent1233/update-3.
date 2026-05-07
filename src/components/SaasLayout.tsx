import { useEffect, useState } from "react";
import { Outlet, useNavigate, Link, useLocation } from "react-router-dom";
import { LogOut, Cloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSaasAuth } from "@/context/SaasAuthContext";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function SaasLayout() {
  const { subAdmin, loading, logout } = useSaasAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!subAdmin) {
      navigate("/saas/login", { replace: true, state: { from: location.pathname } });
      return;
    }
    setReady(true);
  }, [loading, subAdmin, navigate, location.pathname]);

  if (loading || !ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
        Loading...
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate("/saas/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="h-14 border-b border-border bg-card/40 backdrop-blur-md px-4 flex items-center gap-3 print:hidden">
        <Link to="/saas/subadmin/dashboard" className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="Library X"
            width={60}
            height={60}
            className="h-[60px] w-[60px] object-contain drop-shadow-[0_0_8px_hsl(var(--neon-green)/0.45)]"
          />
          <div className="hidden sm:block">
            <div className="text-sm font-cyber font-bold text-neon-green uppercase tracking-wider leading-tight">
              Library X
            </div>
            <div className="text-[10px] text-neon-cyan/80 uppercase tracking-widest leading-tight">
              Study Lab Management
            </div>
            <div className="text-[10px] text-muted-foreground leading-tight">
              {subAdmin?.labName} · {subAdmin?.ownerName}
            </div>
          </div>
        </Link>
        <div className="flex-1 flex items-center gap-2 justify-center">
          <Cloud className="h-3 w-3 text-neon-cyan" />
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Cloud Sync</span>
        </div>
        <ThemeToggle />
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4 mr-1" /> Logout
        </Button>
      </header>
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}
