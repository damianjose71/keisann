export const PIN_STORAGE_KEY = "keisann_unlocked";
export const PIN_LOCK_EVENT = "keisann-lock";

// NEXT_PUBLIC values are inlined by Next.js in the browser bundle.
export const APP_PIN = (process.env.NEXT_PUBLIC_APP_PIN || "1234").trim();

export function isSessionUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PIN_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function unlockSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PIN_STORAGE_KEY, "1");
  } catch {
    // localStorage can be unavailable in private mode; the in-memory state
    // still unlocks the current session.
  }
}

export function lockSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PIN_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(new Event(PIN_LOCK_EVENT));
}

export function verifyPin(pin: string): boolean {
  return pin === APP_PIN;
}
