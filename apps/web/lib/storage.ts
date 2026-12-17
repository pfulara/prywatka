/** localStorage bywa zablokowany (tryb prywatny); wtedy gramy bez pamięci miejsca. */
export const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
  remove(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

export const SCREEN_KEY = "imprezownia:ekran";
export const seatKey = (code: string) => `imprezownia:miejsce:${code}`;

export function savedScreen(): { code: string; token: string } | null {
  try {
    const v = JSON.parse(storage.get(SCREEN_KEY) ?? "null");
    return typeof v?.code === "string" && typeof v?.token === "string" ? v : null;
  } catch {
    return null;
  }
}
