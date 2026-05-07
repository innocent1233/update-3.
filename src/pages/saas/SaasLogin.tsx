import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSaasAuth } from "@/context/SaasAuthContext";
import { AlertCircle } from "lucide-react";

export default function SaasLogin() {
  const navigate = useNavigate();
  const { configured, loading, subAdmin, loginEmail, signupEmail, loginWithGoogle } = useSaasAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && subAdmin) {
      navigate("/saas/subadmin/dashboard", { replace: true });
    }
  }, [loading, subAdmin, navigate]);

  if (!configured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="max-w-lg w-full">
          <CardContent className="p-8 space-y-4">
            <h1 className="font-cyber text-2xl text-neon-pink uppercase tracking-wider">
              Firebase not configured
            </h1>
            <p className="text-sm text-muted-foreground">
              Edit <code className="text-neon-cyan">src/lib/firebase.ts</code> with your Firebase
              project config.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading || subAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
        Loading...
      </div>
    );
  }

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await loginEmail(email.trim(), password);
      } else {
        await signupEmail(email.trim(), password);
      }
      navigate("/saas/subadmin/dashboard", { replace: true });
    } catch (err) {
      setError((err as Error).message || "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      await loginWithGoogle();
      navigate("/saas/subadmin/dashboard", { replace: true });
    } catch (err) {
      setError((err as Error).message || "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="cyber-glass cyber-glow-green border-neon-green/30">
          <CardContent className="p-6 space-y-6">
            <div className="text-center space-y-2">
              <img
                src="/logo.png"
                alt="Library X logo"
                width={100}
                height={100}
                className="mx-auto h-[100px] w-[100px] object-contain drop-shadow-[0_0_18px_hsl(var(--neon-green)/0.45)]"
              />
              <h1 className="font-cyber text-2xl font-bold text-neon-green uppercase tracking-widest">
                Library X
              </h1>
              <p className="text-[11px] uppercase tracking-[0.25em] text-neon-cyan/80">
                Study Lab Management System
              </p>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleEmail} className="space-y-3">
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <Button type="submit" variant="neon" className="w-full" disabled={busy}>
                {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
              </Button>
              <button
                type="button"
                className="text-xs text-neon-cyan hover:underline w-full text-center"
                onClick={() => setMode((m) => (m === "login" ? "signup" : "login"))}
              >
                {mode === "login"
                  ? "First time? Create your lab account"
                  : "Already have an account? Sign in"}
              </button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-card px-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                  Or continue with
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full bg-white text-slate-800 hover:bg-white/90 hover:text-slate-900 border-white/20"
              onClick={handleGoogle}
              disabled={busy}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.31 0-6.01-2.74-6.01-6.12S8.69 5.96 12 5.96c1.88 0 3.14.8 3.86 1.49l2.63-2.54C16.84 3.36 14.62 2.4 12 2.4 6.86 2.4 2.7 6.56 2.7 11.7S6.86 21 12 21c6.93 0 9.5-4.86 9.5-7.4 0-.5-.05-.88-.13-1.4H12z"/>
              </svg>
              {busy ? "Please wait..." : "Sign in with Google"}
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-4">
          <Link to="/saas/student" className="hover:text-neon-cyan">Student Portal →</Link>
        </p>
      </div>
    </div>
  );
}
