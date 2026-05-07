import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
  type Unsubscribe,
} from "firebase/auth";
import { getFirebase, googleProvider } from "@/lib/firebase";

export interface AuthSuccess {
  success: true;
  user: User;
}

export interface AuthFailure {
  success: false;
  error: string;
}

export type AuthResult = AuthSuccess | AuthFailure;

export interface LogoutResult {
  success: boolean;
  error?: string;
}

function friendlyAuthError(code: string): string {
  switch (code) {
    case "auth/invalid-email":
      return "Invalid email address.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/user-not-found":
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Incorrect email or password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/configuration-not-found":
      return "Authentication is not enabled in Firebase. Enable Email/Password sign-in in the Firebase console.";
    case "auth/popup-closed-by-user":
      return "Sign-in window was closed before completing.";
    case "auth/popup-blocked":
      return "Popup was blocked by the browser. Allow popups for this site and try again.";
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using a different sign-in method.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled. Enable it in the Firebase Console → Authentication → Sign-in method.";
    default:
      return "Authentication failed. Please try again.";
  }
}

function toErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "code" in err && typeof (err as { code: unknown }).code === "string") {
    return friendlyAuthError((err as { code: string }).code);
  }
  if (err instanceof Error) return err.message;
  return "Unknown error";
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  try {
    const { auth } = getFirebase();
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { success: true, user: cred.user };
  } catch (err) {
    return { success: false, error: toErrorMessage(err) };
  }
}

export async function signupUser(email: string, password: string): Promise<AuthResult> {
  try {
    const { auth } = getFirebase();
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    return { success: true, user: cred.user };
  } catch (err) {
    return { success: false, error: toErrorMessage(err) };
  }
}

export async function loginWithGoogle(): Promise<AuthResult> {
  try {
    const { auth } = getFirebase();
    const cred = await signInWithPopup(auth, googleProvider);
    return { success: true, user: cred.user };
  } catch (err) {
    return { success: false, error: toErrorMessage(err) };
  }
}

export async function logoutUser(): Promise<LogoutResult> {
  try {
    const { auth } = getFirebase();
    await signOut(auth);
    return { success: true };
  } catch (err) {
    return { success: false, error: toErrorMessage(err) };
  }
}

export function watchAuthState(callback: (user: User | null) => void): Unsubscribe {
  const { auth } = getFirebase();
  return onAuthStateChanged(auth, callback);
}

export function getCurrentUser(): User | null {
  const { auth } = getFirebase();
  return auth.currentUser;
}