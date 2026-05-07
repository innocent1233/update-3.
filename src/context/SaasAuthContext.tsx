import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  browserLocalPersistence,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  setPersistence,
  type User,
} from "firebase/auth";
import { getFirebase, googleProvider, isFirebaseConfigured } from "@/lib/firebase";
import { ensureSubAdminFromAuth, getSubAdminDoc } from "@/lib/saas/subAdminService";
import type { SubAdminDoc } from "@/lib/saas/types";

interface SaasAuthCtx {
  configured: boolean;
  loading: boolean;
  subAdmin: SubAdminDoc | null;
  loginEmail: (email: string, password: string) => Promise<SubAdminDoc>;
  signupEmail: (email: string, password: string) => Promise<SubAdminDoc>;
  loginWithGoogle: () => Promise<SubAdminDoc>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<SaasAuthCtx | null>(null);

export function SaasAuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [loading, setLoading] = useState(true);
  const [subAdmin, setSubAdmin] = useState<SubAdminDoc | null>(null);

  const hydrateFromUser = useCallback(async (user: User | null) => {
    if (!user) {
      setSubAdmin(null);
      return;
    }
    try {
      // Prefer the existing doc if present, otherwise auto-provision.
      const existing = await getSubAdminDoc(user.uid);
      const sa =
        existing ??
        (await ensureSubAdminFromAuth(user.uid, user.email || "", user.displayName));
      setSubAdmin(sa);
    } catch (e) {
      console.error("[SaasAuth] hydrate failed", e);
      setSubAdmin(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!configured) {
      setLoading(false);
      return;
    }
    const { auth } = getFirebase();
    await hydrateFromUser(auth.currentUser);
    setLoading(false);
  }, [configured, hydrateFromUser]);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    const { auth } = getFirebase();
    const unsub = onAuthStateChanged(auth, async (user: User | null) => {
      await hydrateFromUser(user);
      setLoading(false);
    });
    return () => unsub();
  }, [configured, hydrateFromUser]);

  const loginEmail = useCallback(async (email: string, password: string) => {
    const { auth } = getFirebase();
    await setPersistence(auth, browserLocalPersistence);
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const sa = await ensureSubAdminFromAuth(cred.user.uid, cred.user.email || email, cred.user.displayName);
    setSubAdmin(sa);
    return sa;
  }, []);

  const signupEmail = useCallback(async (email: string, password: string) => {
    const { auth } = getFirebase();
    await setPersistence(auth, browserLocalPersistence);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const sa = await ensureSubAdminFromAuth(cred.user.uid, cred.user.email || email, cred.user.displayName);
    setSubAdmin(sa);
    return sa;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const { auth } = getFirebase();
    await setPersistence(auth, browserLocalPersistence);
    const cred = await signInWithPopup(auth, googleProvider);
    const sa = await ensureSubAdminFromAuth(cred.user.uid, cred.user.email || "", cred.user.displayName);
    setSubAdmin(sa);
    return sa;
  }, []);

  const logout = useCallback(async () => {
    if (configured) {
      try {
        const { auth } = getFirebase();
        await signOut(auth);
      } catch {
        /* noop */
      }
    }
    setSubAdmin(null);
  }, [configured]);

  return (
    <Ctx.Provider
      value={{
        configured,
        loading,
        subAdmin,
        loginEmail,
        signupEmail,
        loginWithGoogle,
        refresh,
        logout,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useSaasAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSaasAuth must be used within SaasAuthProvider");
  return ctx;
}
