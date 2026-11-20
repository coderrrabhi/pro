// Admin-only provider helpers (keys never leave the server): live balance for one provider account.
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const auth = req.headers.get("Authorization") ?? "";
  const user = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await user.auth.getUser();
  if (!u?.user) return json({ error: "Unauthorized" }, 401);
  const { data: isAdmin } = await user.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin").maybeSingle();
  if (!isAdmin) return json({ error: "Admin only" }, 403);
  const body = await req.json().catch(() => ({}));
  if (body.action !== "balance" || typeof body.account_id !== "string") return json({ error: "Bad request" }, 400);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: acc } = await sb.from("provider_accounts").select("id,api_url,api_key").eq("id", body.account_id).maybeSingle();
  if (!acc) return json({ error: "Not found" }, 404);
  try {
    const r = await fetch(acc.api_url, { method: "POST", body: new URLSearchParams({ key: acc.api_key, action: "balance" }), signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    if (j?.error || j?.balance == null) return json({ error: String(j?.error ?? "No balance returned") });
    await sb.from("provider_accounts").update({ balance: Number(j.balance), balance_currency: j.currency ?? null, balance_checked_at: new Date().toISOString(), last_balance_error: null }).eq("id", acc.id);
    return json({ balance: String(j.balance), currency: j.currency ?? "" });
  } catch { return json({ error: "Provider not reachable" }); }
});
