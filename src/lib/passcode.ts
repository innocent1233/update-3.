// Lightweight SHA-256 hashing (browser-native crypto.subtle).
// Not bcrypt-strong but adequate to keep raw 4-digit codes out of Firestore.
export async function hashPasscode(passcode: string): Promise<string> {
  const enc = new TextEncoder().encode(`studylab::${passcode}`);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyPasscode(passcode: string, hash: string): Promise<boolean> {
  const h = await hashPasscode(passcode);
  return h === hash;
}

export function generatePasscode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}
