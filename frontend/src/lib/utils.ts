import { type ClassValue, clsx } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

/** Simulates backend network latency + the occasional transient failure,
 * so every screen built against this mock layer already has real
 * loading/error states wired in before a real API replaces it. */
export function simulateLatency<T>(value: T, opts?: { ms?: number; failRate?: number }): Promise<T> {
  const ms = opts?.ms ?? 450 + Math.random() * 350;
  const failRate = opts?.failRate ?? 0;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < failRate) {
        reject(new Error("Network error. Please try again."));
      } else {
        resolve(value);
      }
    }, ms);
  });
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max);
}

/** Resolves a public/ asset against the build's actual base path instead of
 * a hardcoded leading slash — a plain "/food/x.jpg" string (unlike a Vite
 * asset import) is never rewritten at build time, so it 404s under a
 * relative base (e.g. the artifact export's --base=./), where "/" resolves
 * to the host's root rather than the app's own directory. */
export function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
}
