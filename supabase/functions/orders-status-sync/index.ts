// Every 5 min: pull live status for website/API orders from their provider and auto-refund Partial/Canceled.
import { createClient } from "npm:@supabase/supabase-js@2";

const STATUS: Record<string, string> = {
  completed: "completed", complete: "completed", partial: "partial", canceled: "cancelled", cancelled: "cancelled",
  refunded: "cancelled", pending: "processing", inprogress: "processing", processing: "processing",
};

Deno.serve(async (req) => {
  const auth = req.headers.get("Authorization") ?? "";
  const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (auth !== `Bearer ${svc}`) return new Response("Unauthorized", { status: 401 });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, svc, { auth: { persistSession: false } });

  const { data: orders } = await sb.from("orders")
    .select("id,provider_order_id,provider_account_id,single_order_provider_account_id,service_id,status")
    .not("provider_order_id", "is", null).neq("provider_order_id", "unknown")
    .in("status", ["pending", "processing"]).order("updated_at").limit(500);

  // Resolve the account each order was sent to (saved account, else the service's only mapped account).
  const svcIds = [...new Set((orders ?? []).filter((o) => !o.provider_account_id && !o.single_order_provider_account_id).map((o) => o.service_id).filter(Boolean))];
  const onlyAcc = new Map<string, string>();
  if (svcIds.length) {
    const { data: maps } = await sb.from("service_provider_mapping").select("service_id,provider_account_id").eq("is_active", true).in("service_id", svcIds);
    const g = new Map<string, Set<string>>();
    for (const m of maps ?? []) { const s = g.get(m.service_id) ?? new Set(); s.add(m.provider_account_id); g.set(m.service_id, s); }
    for (const [s, set] of g) if (set.size === 1) onlyAcc.set(s, [...set][0]);
  }
  const groups = new Map<string, any[]>();
  for (const o of orders ?? []) {
    const acc = o.provider_account_id ?? o.single_order_provider_account_id ?? onlyAcc.get(o.service_id);
    if (!acc) continue;
    const l = groups.get(acc) ?? []; l.push(o); groups.set(acc, l);
  }
  const { data: accs } = groups.size ? await sb.from("provider_accounts").select("id,api_url,api_key").in("id", [...groups.keys()]) : { data: [] };
  let updated = 0, refunds = 0;
  for (const acc of accs ?? []) {
    const list = groups.get(acc.id)!;
    for (let i = 0; i < list.length; i += 100) {
      const chunk = list.slice(i, i + 100);
      let res: any = null;
      try {
        const r = await fetch(acc.api_url, { method: "POST", body: new URLSearchParams({ key: acc.api_key, action: "status", orders: chunk.map((o) => o.provider_order_id).join(",") }), signal: AbortSignal.timeout(20000) });
        res = await r.json();
      } catch { continue; }
      for (const o of chunk) {
        const s = res?.[o.provider_order_id];
        if (!s || s.error) continue;
        const st = STATUS[String(s.status ?? "").toLowerCase().replace(/[\s_-]/g, "")] ?? "processing";
        const remains = Number(s.remains), start = Number(s.start_count);
        const { data: up } = await sb.from("orders").update({
          status: st, ...(Number.isFinite(remains) ? { remains: Math.max(0, remains) } : {}),
          ...(Number.isFinite(start) ? { start_count: Math.max(0, start) } : {}), updated_at: new Date().toISOString(),
        }).eq("id", o.id).in("status", ["pending", "processing"]).select("id").maybeSingle();
        if (!up) continue;
        updated++;
        if (st === "partial" || st === "cancelled") { const { data: amt } = await sb.rpc("refund_order_remains", { p_order_id: o.id }); if (Number(amt) > 0) refunds++; }
      }
    }
  }
  // API orders that never reached any provider get their money back.
  const { data: failed } = await sb.from("orders").select("id").eq("source", "api").eq("status", "failed").is("provider_order_id", null).eq("refund_settled", false).limit(200);
  for (const f of failed ?? []) { const { data: amt } = await sb.rpc("refund_order_remains", { p_order_id: f.id }); if (Number(amt) > 0) refunds++; }
  return Response.json({ checked: orders?.length ?? 0, updated, refunds });
});
