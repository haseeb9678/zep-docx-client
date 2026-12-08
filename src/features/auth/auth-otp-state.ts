export type AuthOtpMode = "login" | "signup";
export type PendingAuthOtp = { challengeId: string; email: string };

const storageEventName = "zep-docx:pending-auth-otp-change";
const storageKey = (mode: AuthOtpMode) => `zep-docx:pending-auth-otp:${mode}`;

export function getPendingAuthOtpSnapshot(mode: AuthOtpMode): string {
  try {
    return window.sessionStorage.getItem(storageKey(mode)) ?? "";
  } catch {
    return "";
  }
}

export function parsePendingAuthOtp(snapshot: string): PendingAuthOtp | null {
  if (!snapshot) return null;
  try {
    const value: unknown = JSON.parse(snapshot);
    if (
      typeof value === "object" &&
      value !== null &&
      "challengeId" in value &&
      typeof value.challengeId === "string" &&
      "email" in value &&
      typeof value.email === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.challengeId)
    ) {
      return { challengeId: value.challengeId, email: value.email };
    }
    return null;
  } catch {
    return null;
  }
}

export function subscribeToPendingAuthOtp(onChange: () => void): () => void {
  const handleChange = () => onChange();
  window.addEventListener("storage", handleChange);
  window.addEventListener(storageEventName, handleChange);
  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(storageEventName, handleChange);
  };
}

function emitChange() {
  window.dispatchEvent(new Event(storageEventName));
}

export function savePendingAuthOtp(mode: AuthOtpMode, challenge: PendingAuthOtp): boolean {
  try {
    window.sessionStorage.setItem(storageKey(mode), JSON.stringify(challenge));
    emitChange();
    return true;
  } catch {
    return false;
  }
}

export function clearPendingAuthOtp(mode: AuthOtpMode): boolean {
  try {
    window.sessionStorage.removeItem(storageKey(mode));
    emitChange();
    return true;
  } catch {
    return false;
  }
}

export function getAuthFlowStepSnapshot(mode: AuthOtpMode): "details" | "verify" {
  return parsePendingAuthOtp(getPendingAuthOtpSnapshot(mode)) ? "verify" : "details";
}
