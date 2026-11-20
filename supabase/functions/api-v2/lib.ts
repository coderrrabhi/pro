// Pure helpers for the Perfect Panel v2 API (importable by vitest).
export const INR_PER_USD = 83.5; // same rate the panel uses to credit wallets

export function toInr(usd: number): string {
  return (Number(usd || 0) * INR_PER_USD).toFixed(2);
}

export function mapStatus(s: string | null | undefined): string {
  switch ((s ?? "pending").toLowerCase()) {
    case "processing": return "In progress";
    case "completed": return "Completed";
    case "partial": return "Partial";
    case "cancelled": case "canceled": case "failed": return "Canceled";
    default: return "Pending";
  }
}

export function parsePositiveInt(v: unknown): number | null {
  const s = String(v ?? "").trim();
  if (!/^\d{1,9}$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

export function validLink(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s || s.length > 500) return null;
  if (!/^https?:\/\/[^\s]+$/i.test(s) && !/^@?[A-Za-z0-9._]{1,60}$/.test(s)) return null;
  return s;
}

export function parseOrderList(v: unknown, max = 100): number[] | null {
  const parts = String(v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  if (!parts.length || parts.length > max) return null;
  const out: number[] = [];
  for (const p of parts) { const n = parsePositiveInt(p); if (n == null) return null; out.push(n); }
  return [...new Set(out)];
}

export function orderCharge(priceUsdPer1000: number, quantity: number): number {
  return Number(((Number(priceUsdPer1000) * quantity) / 1000).toFixed(6));
}

export function isYes(v: unknown): boolean {
  const s = String(v ?? "").toLowerCase();
  return s === "yes" || s === "true" || s === "1";
}

export function statusPayload(o: { price: number; start_count: number | null; status: string | null; remains: number | null; quantity: number }) {
  return {
    charge: toInr(o.price),
    start_count: String(o.start_count ?? 0),
    status: mapStatus(o.status),
    remains: String(o.remains ?? o.quantity),
    currency: "INR",
  };
}
