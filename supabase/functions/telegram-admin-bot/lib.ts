// Pure helpers for the private admin Telegram bot (no Deno/Node APIs so vitest can import them).
export const KEYBOARD = {
  keyboard: [[{ text: "💰 Live Balance" }, { text: "📊 Top-up Plan" }], [{ text: "🏠 Menu" }]],
  is_persistent: true,
  resize_keyboard: true,
};

export const PER_CALL_TIMEOUT_MS = 9_000;
export const REPORT_TIMEOUT_MS = 35_000;
export const MAX_CONCURRENCY = 4;
export const MAX_TEXT_LEN = 4096;
export const CHUNK_LEN = 3500;

export type Action = "balance" | "plan" | "menu";

export function escapeHtml(v: unknown): string {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function formatINR(n: number): string {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatIST(d: Date = new Date()): string {
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }) + " IST";
}

export function parseAdminIds(raw: string | undefined | null): Set<string> {
  return new Set(String(raw ?? "").split(",").map((s) => s.trim()).filter((s) => /^-?\d+$/.test(s)));
}

export function isAuthorized(chatId: number | string, admins: Set<string>): boolean {
  return admins.size > 0 && admins.has(String(chatId));
}

export function resolveAction(text: string): Action | null {
  const t = text.trim();
  if (t === "💰 Live Balance") return "balance";
  if (t === "📊 Top-up Plan") return "plan";
  if (t === "🏠 Menu") return "menu";
  const cmd = t.split(/\s+/)[0].split("@")[0].toLowerCase();
  if (cmd === "/bal" || cmd === "/balance") return "balance";
  if (cmd === "/plan") return "plan";
  if (cmd === "/start" || cmd === "/help") return "menu";
  return null;
}

export type Classified =
  | { kind: "ignore"; updateId: number | null; reason: string }
  | { kind: "text"; updateId: number; chatId: number; text: string };

export function classifyUpdate(u: any): Classified {
  const updateId = typeof u?.update_id === "number" ? u.update_id : null;
  if (updateId === null) return { kind: "ignore", updateId, reason: "no update_id" };
  const m = u.message;
  if (!m || typeof m?.chat?.id !== "number") return { kind: "ignore", updateId, reason: "not a message" };
  if (typeof m.text !== "string" || !m.text.trim()) return { kind: "ignore", updateId, reason: "non-text" };
  if (m.text.length > MAX_TEXT_LEN) return { kind: "ignore", updateId, reason: "too long" };
  return { kind: "text", updateId, chatId: m.chat.id, text: m.text };
}

export function splitMessage(text: string, max = CHUNK_LEN): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let cur = "";
  for (const line of text.split("\n")) {
    if (line.length > max) {
      if (cur) { out.push(cur); cur = ""; }
      for (let i = 0; i < line.length; i += max) out.push(line.slice(i, i + max));
      continue;
    }
    if ((cur ? cur.length + 1 : 0) + line.length > max) { out.push(cur); cur = line; }
    else cur = cur ? cur + "\n" + line : line;
  }
  if (cur) out.push(cur);
  return out;
}

export class TimeoutError extends Error { constructor(m = "timeout") { super(m); this.name = "TimeoutError"; } }

export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([
    p.finally(() => clearTimeout(t)),
    new Promise<T>((_, rej) => { t = setTimeout(() => rej(new TimeoutError()), ms); }),
  ]);
}

export async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const idx = i++; out[idx] = await fn(items[idx]); }
  });
  await Promise.all(workers);
  return out;
}

/** rates: INR value of 1 unit of currency; null => live rate failed (only INR trusted). */
export function toINR(amount: number | null | undefined, currency: string | null | undefined, rates: Record<string, number> | null): number | null {
  if (amount == null || !Number.isFinite(Number(amount))) return null;
  const c = String(currency ?? "").trim().toUpperCase();
  if (!c) return null;
  if (c === "INR") return Number(amount);
  if (!rates) return null;
  const r = rates[c];
  return r && Number.isFinite(r) ? Number(amount) * r : null;
}

export function balanceLabel(inr: number | null): string {
  return inr == null ? "Unavailable" : formatINR(inr);
}

export type RunLike = { status: string | null; provider_order_id: string | null; started_at: string | null; provider_response: unknown; provider_status: string | null };

export function isUnsentRun(r: RunLike): boolean {
  return r.status === "pending" && !r.provider_order_id && !r.started_at && r.provider_response == null && !r.provider_status;
}

export type PricedRun = { providerKey: string | null; providerName?: string; costInr: number | null };
export type ProviderPlan = { key: string; name: string; cost: number; balance: number | null; deficit: number | null; runs: number };
export type Plan = { providers: ProviderPlan[]; unpriced: number; verifiedBalance: number; verifiedCost: number; requiredTopup: number; complete: boolean };

export function computePlan(runs: PricedRun[], balances: Record<string, { name: string; inr: number | null }>): Plan {
  const by = new Map<string, ProviderPlan>();
  let unpriced = 0;
  for (const r of runs) {
    if (!r.providerKey || r.costInr == null) { unpriced++; continue; }
    const b = balances[r.providerKey];
    const p = by.get(r.providerKey) ?? { key: r.providerKey, name: b?.name ?? r.providerName ?? r.providerKey, cost: 0, balance: b?.inr ?? null, deficit: null, runs: 0 };
    p.cost += r.costInr; p.runs++;
    by.set(r.providerKey, p);
  }
  let requiredTopup = 0, verifiedCost = 0, missingBal = false;
  for (const p of by.values()) {
    verifiedCost += p.cost;
    if (p.balance == null) { missingBal = true; p.deficit = null; }
    else { p.deficit = Math.max(0, p.cost - p.balance); requiredTopup += p.deficit; }
  }
  const verifiedBalance = Object.values(balances).reduce((s, b) => s + (b.inr ?? 0), 0);
  return { providers: [...by.values()].sort((a, b) => b.cost - a.cost), unpriced, verifiedBalance, verifiedCost, requiredTopup, complete: unpriced === 0 && !missingBal };
}

export type AlertRow = { kind: "success" | "review" | "rejected"; method: string; amount_inr: number | null; amount: number | null; currency: string | null; user_label: string | null; reference: string | null; wallet_inr: number | null; created_at: string; user_id?: string | null; user_name?: string | null };

export function buildAlertText(a: AlertRow, adminUrl: string): string {
  const amt = a.amount_inr != null ? formatINR(a.amount_inr) : `${escapeHtml(a.amount ?? "?")} ${escapeHtml(a.currency ?? "")}`.trim();
  const when = formatIST(new Date(a.created_at));
  const title = a.kind === "success" ? "💰 <b>Deposit Success</b>" : a.kind === "review" ? "⏳ <b>Payment Review Needed</b>" : "❌ <b>Deposit Rejected</b>";
  const name = a.user_name ? ` (${escapeHtml(a.user_name)})` : "";
  const lines = [title, "", `👤 <b>User:</b> ${escapeHtml(a.user_label ?? "unknown user")}${name}`];
  if (a.user_id) lines.push(`🔑 <b>User ID:</b> <code>${escapeHtml(a.user_id)}</code>`);
  lines.push(`💵 <b>Amount:</b> ${amt}`);
  if (a.kind === "success") lines.push(`🏦 <b>New Balance:</b> ${balanceLabel(a.wallet_inr)}`);
  lines.push(`💳 <b>Method:</b> ${escapeHtml(String(a.method ?? "").toUpperCase())}`);
  lines.push(`🆔 <b>Order:</b> <code>${escapeHtml(a.reference ?? "—")}</code>`);
  lines.push(`🕘 ${when}`);
  if (a.kind === "review") lines.push(`<a href="${escapeHtml(adminUrl)}">Open admin panel</a>`);
  return lines.join("\n");
}
