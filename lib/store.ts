// localStorage that never throws (private mode, in-app browsers and sandboxed frames can block it).
const mem = new Map<string, string>();
export const store = {
  get(k: string): string | null {
    try { return window.localStorage.getItem(k); } catch { return mem.get(k) ?? null; }
  },
  set(k: string, v: string) {
    mem.set(k, v);
    try { window.localStorage.setItem(k, v); } catch {}
  },
  remove(k: string) {
    mem.delete(k);
    try { window.localStorage.removeItem(k); } catch {}
  },
};
