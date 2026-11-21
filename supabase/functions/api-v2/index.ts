// Perfect Panel v2 compatible public API — https://organicsmm.pro/api/v2
import { createClient } from "npm:@supabase/supabase-js@2";
import { INR_PER_USD, toInr, parsePositiveInt, validLink, parseOrderList, orderCharge, isYes, statusPayload } from "./lib.ts";

const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" };
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...cors, "Content-Type": "application/json" } });
const err = (m: string) => json({ error: m });

async function parseBody(req: Request): Promise<Record<string, string>> {
  const ct = req.headers.get("content-type") ?? "";
  const out: Record<string, string> = {};
  try {
    if (ct.includes("application/json")) {
      const j = await req.json();
      if (j && typeof j === "object") for (const [k, v] of Object.entries(j)) out[k] = String(v ?? "");
    } else if (ct.includes("multipart/form-data")) {
      const f = await req.formData();
      for (const [k, v] of f.entries()) if (typeof v === "string") out[k] = v;
    } else {
      for (const [k, v] of new URLSearchParams(await req.text())) out[k] = v;
    }
  } catch { /* empty */ }
  for (const [k, v] of new URL(req.url).searchParams) if (!(k in out)) out[k] = v;
  return out;
}

async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function provider(accountId: string | null) {
  if (!accountId) return null;
  const { data } = await db().from("provider_accounts").select("id,api_url,api_key").eq("id", accountId).maybeSingle();
  return data;
}

async function callProvider(acc: { api_url: string; api_key: string }, params: Record<string, string>) {
  const r = await fetch(acc.api_url, { method: "POST", body: new URLSearchParams({ key: acc.api_key, ...params }), signal: AbortSignal.timeout(15000) });
  return await r.json().catch(() => ({ error: "Bad provider response" }));
}

const ORDER_COLS = "id,order_number,price,start_count,status,remains,quantity,provider_order_id,provider_account_id,single_order_provider_account_id,service_id";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return err("Use POST");
  const b = await parseBody(req);
  const key = (b.key ?? "").trim();
  if (!/^osm_[a-f0-9]{48}$/.test(key)) return err("Invalid API key");
  const sb = db();
  const { data: k } = await sb.from("user_api_keys").select("user_id").eq("key_hash", await sha256(key)).maybeSingle();
  if (!k) return err("Invalid API key");
  const userId = k.user_id as string;
  sb.from("user_api_keys").update({ last_used_at: new Date().toISOString() }).eq("user_id", userId).then(() => {});

  try {
    switch (b.action) {
      case "balance": {
        const { data: w } = await sb.from("wallets").select("balance").eq("user_id", userId).maybeSingle();
        return json({ balance: toInr(Number(w?.balance ?? 0)), currency: "INR" });
      }
      case "services": {
        const { data, error } = await sb.from("services")
          .select("api_service_id,name,category,price,min_quantity,max_quantity,service_type,refill,cancel_allowed,drip_feed_enabled")
          .eq("is_active", true).order("category").order("api_service_id");
        if (error) return err("Services unavailable");
        return json((data ?? []).map((s) => ({
          service: s.api_service_id, name: s.name, type: s.service_type === "custom_comments" ? "Custom Comments" : "Default", category: s.category,
          rate: toInr(Number(s.price)), min: String(s.min_quantity), max: String(s.max_quantity),
          refill: isYes(s.refill), cancel: isYes(s.cancel_allowed), dripfeed: !!s.drip_feed_enabled,
        })));
      }
      case "add": {
        const sid = parsePositiveInt(b.service);
        if (!sid) return err("Incorrect service ID");
        const link = validLink(b.link);
        if (!link) return err("Incorrect link");
                const { data: svc } = await sb.from("services").select("id,name,price,min_quantity,max_quantity,service_type").eq("api_service_id", sid).eq("is_active", true).maybeSingle();
        if (!svc) return err("Incorrect service ID");
        const lines=(b.comments || '').split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
        const qty=svc.service_type==='custom_comments' ? lines.length : parsePositiveInt(b.quantity);
        if(!qty || (svc.service_type==='custom_comments' && (String(b.comments).length>100000 || lines.some(v=>v.length>1000)))) return err('Incorrect quantity or comments');
        if (qty < svc.min_quantity || qty > svc.max_quantity) return err(`Quantity must be between ${svc.min_quantity} and ${svc.max_quantity}`);
        const charge = orderCharge(Number(svc.price), qty);
        const { data: res, error } = await sb.rpc("api_place_order", { p_user_id: userId, p_service_id: svc.id, p_link: link, p_quantity: qty, p_price: charge, p_description: `API Order - ${svc.name}` });
        if (error) return err("Order could not be created");
        if (res?.error) return err(res.error);
        if(svc.service_type==='custom_comments') { const {error:commentsError}=await sb.from('orders').update({custom_comments:lines.join('\n')}).eq('id',res.order_id); if(commentsError) { await sb.from('orders').update({status:'failed',error_message:'Could not save custom comments'}).eq('id',res.order_id); await sb.rpc('refund_order_remains',{p_order_id:res.order_id}); return err('Could not save comments'); } }
        const dispatch = fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/process-order`, {
          method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
          body: JSON.stringify({ order_id: res.order_id }),
        }).catch((e) => console.error("dispatch", e?.message));
        await dispatch;
        return json({ order: res.order_number });
      }
      case "status": {
        if (b.orders) {
          const list = parseOrderList(b.orders);
          if (!list) return err("Incorrect order IDs (max 100)");
          const { data } = await sb.from("orders").select(ORDER_COLS).eq("user_id", userId).in("order_number", list);
          const by = new Map((data ?? []).map((o) => [o.order_number, o]));
          return json(Object.fromEntries(list.map((n) => [n, by.has(n) ? statusPayload(by.get(n)!) : { error: "Incorrect order ID" }])));
        }
        const n = parsePositiveInt(b.order);
        if (!n) return err("Incorrect order ID");
        const { data: o } = await sb.from("orders").select(ORDER_COLS).eq("user_id", userId).eq("order_number", n).maybeSingle();
        if (!o) return err("Incorrect order ID");
        return json(statusPayload(o));
      }
      case "refill": {
        const n = parsePositiveInt(b.order);
        if (!n) return err("Incorrect order ID");
        const { data: o } = await sb.from("orders").select(ORDER_COLS + ",service:services(refill)").eq("user_id", userId).eq("order_number", n).maybeSingle();
        if (!o) return err("Incorrect order ID");
        if (!isYes((o as any).service?.refill)) return err("Refill not available for this service");
        const acc = await provider(o.provider_account_id ?? o.single_order_provider_account_id);
        if (!acc || !o.provider_order_id) return err("Refill not available yet");
        const r = await callProvider(acc, { action: "refill", order: o.provider_order_id });
        const pid = r?.refill ?? r?.id;
        if (r?.error || pid == null) return err(typeof r?.error === "string" ? r.error : "Refill failed");
        const { data: ins } = await sb.from("api_refills").insert({ user_id: userId, order_id: o.id, provider_account_id: acc.id, provider_refill_id: String(pid) }).select("id").single();
        return json({ refill: ins!.id });
      }
      case "refill_status": {
        const id = parsePositiveInt(b.refill);
        if (!id) return err("Incorrect refill ID");
        const { data: rf } = await sb.from("api_refills").select("provider_account_id,provider_refill_id").eq("id", id).eq("user_id", userId).maybeSingle();
        if (!rf) return err("Incorrect refill ID");
        const acc = await provider(rf.provider_account_id);
        if (!acc) return json({ status: "Pending" });
        const r = await callProvider(acc, { action: "refill_status", refill: rf.provider_refill_id });
        return json({ status: typeof r?.status === "string" ? r.status : "Pending" });
      }
      case "cancel": {
        const list = parseOrderList(b.orders ?? b.order);
        if (!list) return err("Incorrect order IDs (max 100)");
        const { data } = await sb.from("orders").select(ORDER_COLS + ",service:services(cancel_allowed)").eq("user_id", userId).in("order_number", list);
        const by = new Map((data ?? []).map((o: any) => [o.order_number, o]));
        const out = [];
        for (const n of list) {
          const o: any = by.get(n);
          if (!o) { out.push({ order: n, cancel: { error: "Incorrect order ID" } }); continue; }
          if (!isYes(o.service?.cancel_allowed)) { out.push({ order: n, cancel: { error: "Cancel not available for this service" } }); continue; }
          if (!["pending", "processing"].includes(o.status)) { out.push({ order: n, cancel: { error: "Order cannot be canceled" } }); continue; }
          const acc = await provider(o.provider_account_id ?? o.single_order_provider_account_id);
          if (!acc || !o.provider_order_id) { out.push({ order: n, cancel: { error: "Order is being sent to provider, try again shortly" } }); continue; }
          const r = await callProvider(acc, { action: "cancel", orders: o.provider_order_id });
          const first = Array.isArray(r) ? r[0] : r;
          const e = first?.cancel?.error ?? first?.error;
          out.push({ order: n, cancel: e ? { error: String(e) } : 1 });
        }
        return json(out);
      }
      default:
        return err("Incorrect action. Use: services, add, status, balance, refill, refill_status, cancel");
    }
  } catch (e) {
    console.error("[api-v2]", (e as Error)?.message);
    return err("Internal error");
  }
});
