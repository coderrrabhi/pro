// Private admin Telegram bot for OrganicSMM Pro: live provider balances, top-up plan, payment alerts.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  KEYBOARD, PER_CALL_TIMEOUT_MS, REPORT_TIMEOUT_MS, MAX_CONCURRENCY, TimeoutError,
  escapeHtml, formatINR, formatIST, parseAdminIds, isAuthorized, resolveAction, classifyUpdate,
  splitMessage, withTimeout, mapLimit, toINR, balanceLabel, isUnsentRun, computePlan, buildAlertText,
  type PricedRun, type AlertRow,
} from "./lib.ts";

const env = (k: string) => Deno.env.get(k) ?? "";
const sb = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const ADMIN_URL = "https://organicsmm.pro/admin/deposits";

function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function tg(method: string, body: Record<string, unknown>) {
  const token = env("TELEGRAM_ADMIN_BOT_TOKEN");
  if (!token) throw new Error("bot token not configured");
  const r = await withTimeout(fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }), 15_000);
  const j = await r.json().catch(() => ({}));
  if (!j?.ok) throw new Error(`telegram ${method} failed: ${j?.error_code ?? r.status} ${j?.description ?? ""}`);
  return j.result;
}

async function send(chatId: number | string, html: string, kb = true) {
  for (const part of splitMessage(html)) {
    await tg("sendMessage", { chat_id: chatId, text: part, parse_mode: "HTML", disable_web_page_preview: true, ...(kb ? { reply_markup: KEYBOARD } : {}) });
  }
}

async function timedFetchJson(url: string, form: Record<string, string>) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), PER_CALL_TIMEOUT_MS);
  try {
    const r = await fetch(url, { method: "POST", body: new URLSearchParams(form), signal: ctl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

/** INR value of one unit of each currency, or null when the live rate cannot be fetched. */
async function liveRates(): Promise<Record<string, number> | null> {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), PER_CALL_TIMEOUT_MS);
    const r = await fetch("https://api.frankfurter.app/latest?from=USD", { signal: ctl.signal }).finally(() => clearTimeout(t));
    if (!r.ok) return null;
    const j = await r.json();
    const inrPerUsd = Number(j?.rates?.INR);
    if (!inrPerUsd) return null;
    const out: Record<string, number> = { INR: 1, USD: inrPerUsd };
    for (const [c, v] of Object.entries(j.rates as Record<string, number>)) if (v) out[c] = inrPerUsd / v;
    return out;
  } catch { return null; }
}

type Account = { id: string; name: string; provider_id: string; api_url: string; api_key: string; balance_currency: string | null };
type LiveBal = { acc: Account; amount: number | null; currency: string | null; inr: number | null; error?: string };

async function liveBalances(accs: Account[], rates: Record<string, number> | null): Promise<LiveBal[]> {
  return mapLimit(accs, MAX_CONCURRENCY, async (acc) => {
    try {
      const j = await timedFetchJson(acc.api_url, { key: acc.api_key, action: "balance" });
      const amount = j?.balance != null && j.balance !== "" ? Number(j.balance) : NaN;
      if (!Number.isFinite(amount)) return { acc, amount: null, currency: null, inr: null, error: "no balance" };
      const currency = j?.currency ? String(j.currency).toUpperCase() : null;
      return { acc, amount, currency, inr: toINR(amount, currency, rates) };
    } catch (e) {
      return { acc, amount: null, currency: null, inr: null, error: e instanceof Error && e.name === "AbortError" ? "timeout" : "request failed" };
    }
  });
}

async function activeAccounts(): Promise<Account[]> {
  const { data, error } = await sb().from("provider_accounts").select("id,name,provider_id,api_url,api_key,balance_currency").eq("is_active", true).order("priority");
  if (error) throw new Error("could not load provider accounts");
  return (data ?? []) as Account[];
}

async function balanceReport(): Promise<string> {
  const [accs, rates] = await Promise.all([activeAccounts(), liveRates()]);
  const bals = await liveBalances(accs, rates);
  let total = 0, missing = 0;
  const lines = bals.map((b) => {
    if (b.inr == null) { missing++; return `• <b>${escapeHtml(b.acc.name)}</b>: Unavailable${b.amount != null ? ` (${escapeHtml(b.amount)} ${escapeHtml(b.currency ?? "unknown currency")})` : ""}`; }
    total += b.inr;
    const orig = b.currency && b.currency !== "INR" ? ` <i>(${escapeHtml(b.amount)} ${escapeHtml(b.currency)})</i>` : "";
    return `• <b>${escapeHtml(b.acc.name)}</b>: ${formatINR(b.inr)}${orig}`;
  });
  return [
    `💰 <b>Live Provider Balance</b>`, "", ...(lines.length ? lines : ["No active provider accounts."]), "",
    `<b>Verified total:</b> ${formatINR(total)}`,
    missing ? `⚠️ Incomplete — ${missing} unavailable` : `✅ Complete`,
    rates ? "" : "⚠️ Live FX rate unavailable — only INR balances counted",
    `🕒 ${formatIST()}`,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}

async function fetchAll<T>(build: (from: number, to: number) => any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error) throw new Error("db read failed");
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

function chunks<T>(a: T[], n = 200): T[][] { const o: T[][] = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }

async function planReport(): Promise<string> {
  const db = sb();
  const [accs, rates] = await Promise.all([activeAccounts(), liveRates()]);
  const accById = new Map(accs.map((a) => [a.id, a]));
  const runsRaw = await fetchAll<any>((f, t) => db.from("organic_run_schedule")
    .select("id,status,provider_order_id,started_at,provider_response,provider_status,quantity_to_send,engagement_order_item_id,order_id,provider_account_id")
    .eq("status", "pending").is("provider_order_id", null).is("started_at", null).range(f, t));
  const runs = runsRaw.filter(isUnsentRun);

  const itemIds = [...new Set(runs.map((r) => r.engagement_order_item_id).filter(Boolean))];
  const orderIds = [...new Set(runs.filter((r) => !r.engagement_order_item_id && r.order_id).map((r) => r.order_id))];
  const itemSvc = new Map<string, string | null>(), orderSvc = new Map<string, string | null>();
  for (const c of chunks(itemIds)) { const { data } = await db.from("engagement_order_items").select("id,service_id").in("id", c); for (const x of data ?? []) itemSvc.set(x.id, x.service_id); }
  for (const c of chunks(orderIds)) { const { data } = await db.from("orders").select("id,service_id").in("id", c); for (const x of data ?? []) orderSvc.set(x.id, x.service_id); }
  const svcIds = [...new Set([...itemSvc.values(), ...orderSvc.values()].filter(Boolean) as string[])];
  const svcs = new Map<string, any>(), maps = new Map<string, any[]>();
  for (const c of chunks(svcIds)) {
    const [{ data: s }, { data: m }] = await Promise.all([
      db.from("services").select("id,provider_id,provider_service_id").in("id", c),
      db.from("service_provider_mapping").select("service_id,provider_account_id,provider_service_id,sort_order").eq("is_active", true).in("service_id", c).order("sort_order"),
    ]);
    for (const x of s ?? []) svcs.set(x.id, x);
    for (const x of m ?? []) { const l = maps.get(x.service_id) ?? []; l.push(x); maps.set(x.service_id, l); }
  }

  // Resolve run -> (account, provider service id)
  const resolved = runs.map((r) => {
    const sid = r.engagement_order_item_id ? itemSvc.get(r.engagement_order_item_id) : orderSvc.get(r.order_id);
    if (!sid) return { r, acc: null as Account | null, psid: null as string | null };
    const m = maps.get(sid) ?? [];
    if (r.provider_account_id && accById.has(r.provider_account_id)) {
      const mm = m.find((x) => x.provider_account_id === r.provider_account_id);
      return { r, acc: accById.get(r.provider_account_id)!, psid: mm?.provider_service_id ?? null };
    }
    const first = m.find((x) => accById.has(x.provider_account_id));
    if (first) return { r, acc: accById.get(first.provider_account_id)!, psid: first.provider_service_id };
    const s = svcs.get(sid);
    const cands = s ? accs.filter((a) => a.provider_id === s.provider_id) : [];
    if (cands.length === 1 && s.provider_service_id) return { r, acc: cands[0], psid: String(s.provider_service_id) };
    return { r, acc: null, psid: null };
  });

  const neededAccs = [...new Map(resolved.filter((x) => x.acc).map((x) => [x.acc!.id, x.acc!])).values()];
  const [bals, catalogs] = await Promise.all([
    liveBalances(accs, rates),
    mapLimit(neededAccs, MAX_CONCURRENCY, async (acc) => {
      try {
        const list = await timedFetchJson(acc.api_url, { key: acc.api_key, action: "services" });
        const m = new Map<string, number>();
        if (Array.isArray(list)) for (const s of list) { const rate = Number(s?.rate); if (s?.service != null && Number.isFinite(rate)) m.set(String(s.service), rate); }
        return [acc.id, m] as const;
      } catch { return [acc.id, null] as const; }
    }),
  ]);
  const catalog = new Map(catalogs);
  const balByAcc: Record<string, { name: string; inr: number | null }> = {};
  const curByAcc = new Map<string, string | null>();
  for (const b of bals) { balByAcc[b.acc.id] = { name: b.acc.name, inr: b.inr }; curByAcc.set(b.acc.id, b.currency ?? b.acc.balance_currency); }

  const priced: PricedRun[] = resolved.map(({ r, acc, psid }) => {
    if (!acc || !psid) return { providerKey: null, costInr: null };
    const rate = catalog.get(acc.id)?.get(String(psid));
    if (rate == null) return { providerKey: null, costInr: null };
    return { providerKey: acc.id, providerName: acc.name, costInr: toINR((rate * Number(r.quantity_to_send || 0)) / 1000, curByAcc.get(acc.id), rates) };
  });
  const plan = computePlan(priced, balByAcc);

  const lines = plan.providers.map((p) =>
    `• <b>${escapeHtml(p.name)}</b> — ${p.runs} runs\n   cost ${formatINR(p.cost)} | bal ${balanceLabel(p.balance)} | need <b>${p.deficit == null ? "Unavailable" : formatINR(p.deficit)}</b>`);
  return [
    `📊 <b>Top-up Plan</b> (unsent runs: ${runs.length})`, "",
    ...(lines.length ? lines : ["No priced unsent runs."]),
    plan.unpriced ? `\n⚠️ <b>Unpriced / Incomplete:</b> ${plan.unpriced} runs (no mapping, rate or provider)` : "",
    "",
    `<b>Verified balance:</b> ${formatINR(plan.verifiedBalance)}`,
    `<b>Verified cost:</b> ${formatINR(plan.verifiedCost)}`,
    `<b>Required top-up:</b> ${formatINR(plan.requiredTopup)}`,
    plan.complete ? "✅ Complete" : "⚠️ Incomplete",
    `🕒 ${formatIST()}`,
  ].join("\n");
}

const MENU = `🏠 <b>OrganicSMM Admin Bot</b>\n\n💰 Live Balance — <code>/bal</code>\n📊 Top-up Plan — <code>/plan</code>\n🏠 Menu — <code>/start</code>`;

async function runAction(chatId: number, action: "balance" | "plan" | "menu") {
  if (action === "menu") return send(chatId, MENU);
  await send(chatId, "⏳ checking fresh provider data…");
  try {
    const text = await withTimeout(action === "balance" ? balanceReport() : planReport(), REPORT_TIMEOUT_MS);
    await send(chatId, text);
  } catch (e) {
    console.error("report failed:", e instanceof TimeoutError ? "timeout" : (e as Error)?.message);
    await send(chatId, e instanceof TimeoutError ? "⌛ Report timed out, please refresh" : "⚠️ Report failed, please refresh").catch(() => {});
  }
}

async function sendPaymentAlert(alertId: string) {
  const db = sb();
  const { data: a } = await db.from("telegram_payment_alerts").select("*").eq("id", alertId).maybeSingle();
  if (!a || a.send_status !== "queued") return { skipped: true };
  const admins = parseAdminIds(env("TELEGRAM_ADMIN_CHAT_IDS"));
  let walletInr: number | null = null;
  let userLabel: string | null = a.user_label;
  let userName: string | null = null;
  try {
    if (a.user_id) {
      const [{ data: p }, { data: w }] = await Promise.all([
        db.from("profiles").select("email,full_name").eq("user_id", a.user_id).maybeSingle(),
        db.from("wallets").select("balance").eq("user_id", a.user_id).maybeSingle(),
      ]);
      userLabel = p?.email || p?.full_name || userLabel;
      userName = p?.email && p?.full_name ? p.full_name : null;
      if (a.kind === "success" && w?.balance != null) walletInr = toINR(Number(w.balance), "USD", await liveRates());
    }
  } catch { /* enrichment is optional */ }
  const row: AlertRow = { kind: a.kind, method: a.method, amount_inr: a.amount_inr, amount: a.amount, currency: a.currency, user_label: userLabel, reference: a.reference, wallet_inr: walletInr, created_at: a.created_at, user_id: a.user_id, user_name: userName };
  const text = buildAlertText(row, ADMIN_URL);
  let status = "sent", err: string | null = null;
  if (admins.size === 0) { status = "failed"; err = "no admin chat ids configured"; }
  else {
    const errs: string[] = [];
    for (const id of admins) { try { await send(id, text); } catch (e) { errs.push((e as Error).message); } }
    if (errs.length === admins.size) { status = "failed"; err = errs[0]; } else if (errs.length) err = errs.join("; ");
  }
  if (err) console.error("payment alert", alertId, err);
  await db.from("telegram_payment_alerts").update({ send_status: status, error: err, user_label: userLabel, wallet_inr: walletInr, sent_at: new Date().toISOString() }).eq("id", alertId);
  return { status };
}

function bg(p: Promise<unknown>) {
  const er = (globalThis as any).EdgeRuntime;
  const safe = p.catch((e) => console.error("bg error:", (e as Error)?.message));
  if (er?.waitUntil) er.waitUntil(safe); else return safe;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const secret = env("TELEGRAM_ADMIN_WEBHOOK_SECRET");

  // Internal calls (DB trigger / ops) authenticate with the internal header.
  const internal = req.headers.get("x-internal-secret");
  if (internal !== null) {
    if (!safeEqual(internal, secret)) return new Response("Unauthorized", { status: 401 });
    const body = await req.json().catch(() => ({}));
    try {
      if (body.action === "send_payment_alert" && typeof body.alert_id === "string") return Response.json(await sendPaymentAlert(body.alert_id));
      if (body.action === "setup") {
        const url = `${env("SUPABASE_PUBLIC_URL")}/functions/v1/telegram-admin-bot`;
        await tg("setWebhook", { url, secret_token: secret, allowed_updates: ["message"], max_connections: 10 });
        await tg("setMyCommands", { commands: [
          { command: "bal", description: "Live provider balance" }, { command: "plan", description: "Top-up plan" }, { command: "start", description: "Menu" }] });
        const info = await tg("getWebhookInfo", {});
        const me = await tg("getMe", {});
        return Response.json({ bot: me?.username, url: info?.url, pending: info?.pending_update_count, last_error: info?.last_error_message ?? null, admins_configured: parseAdminIds(env("TELEGRAM_ADMIN_CHAT_IDS")).size });
      }
      if (body.action === "preview" && (body.report === "balance" || body.report === "plan")) return Response.json({ text: await withTimeout(body.report === "balance" ? balanceReport() : planReport(), REPORT_TIMEOUT_MS) });
      if (body.action === "webhook_info") { const info = await tg("getWebhookInfo", {}); return Response.json({ url: info?.url, pending: info?.pending_update_count, last_error: info?.last_error_message ?? null }); }
    } catch (e) { return Response.json({ error: (e as Error).message }, { status: 500 }); }
    return Response.json({ error: "unknown action" }, { status: 400 });
  }

  // Telegram webhook
  if (!safeEqual(req.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) return new Response("Unauthorized", { status: 401 });
  const update = await req.json().catch(() => null);
  const c = classifyUpdate(update);
  if (c.kind === "ignore") return Response.json({ ok: true, ignored: c.reason });

  const { error: dupErr } = await sb().from("telegram_bot_updates").insert({ update_id: c.updateId, chat_id: c.chatId });
  if (dupErr) return Response.json({ ok: true, duplicate: dupErr.code === "23505" });

  const admins = parseAdminIds(env("TELEGRAM_ADMIN_CHAT_IDS"));
  if (!isAuthorized(c.chatId, admins)) { await bg(send(c.chatId, "Unauthorized", false)); return Response.json({ ok: true }); }
  const action = resolveAction(c.text) ?? "menu";
  await bg(runAction(c.chatId, action));
  return Response.json({ ok: true });
});
