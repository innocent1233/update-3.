import { initializeApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";

// Firebase web config is publishable (safe in client). Security is enforced by
// Firestore Security Rules — see FIREBASE_SETUP.md.
const firebaseConfig = {
  apiKey: "AIzaSyC4SiI5xIrOLTJilKHJlyDZox07ylnpmQs",
  authDomain: "study-lab-4088e.firebaseapp.com",
  projectId: "study-lab-4088e",
  storageBucket: "study-lab-4088e.firebasestorage.app",
  messagingSenderId: "498489372389",
  appId: "1:498489372389:web:74b7cc1910e0d2a423ae0c",
};

export function isFirebaseConfigured(): boolean {
  return !!(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

export function getFirebase(): { app: FirebaseApp; db: Firestore; auth: Auth } {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }
  if (!app) {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  }
  return { app: app!, db: db!, auth: auth! };
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("profile");
googleProvider.addScope("email");
googleProvider.setCustomParameters({ prompt: "select_account" });
