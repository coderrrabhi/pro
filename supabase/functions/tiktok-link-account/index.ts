import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// NOTE: Zyla is intentionally NOT called from this function. Only
// tiktok-refresh-media hits Zyla. Linking always uses cached DB data
// or creates a placeholder row.
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    // (Zyla key not needed here — link never calls Zyla.)

    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return new Response(JSON.stringify({ error: 'Missing Authorization token' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    // Verify token via service-role admin client (avoids stale anon key issues)
    const adminAuthClient = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: userRes, error: userErr } = await adminAuthClient.auth.getUser(token);
    if (userErr || !userRes?.user) {
      console.error('auth.getUser failed', userErr?.message);
      return new Response(JSON.stringify({ error: `Auth verification failed: ${userErr?.message ?? 'no user'}` }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const userId = userRes.user.id;

    // Subscription gate (admin bypass)
    const adminAuth = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: roleRow } = await adminAuth
      .from('user_roles').select('role').eq('user_id', userId).eq('role', 'admin').maybeSingle();
    if (!roleRow) {
      const { data: sub } = await adminAuth
        .from('subscriptions').select('status,plan_type').eq('user_id', userId).maybeSingle();
      const active = sub && sub.status === 'active' && sub.plan_type !== 'trial';
      if (!active) {
        return new Response(JSON.stringify({ error: 'Active subscription required to link TikTok accounts.' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const body = await req.json().catch(() => ({}));
    let username = String(body.username ?? '').trim().replace(/^@/, '').replace(/\/$/, '');
    if (!username || !/^[A-Za-z0-9._]{1,24}$/.test(username)) {
      return new Response(JSON.stringify({ error: 'Invalid username' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Monthly link cap: max 10 distinct TikTok accounts per rolling 30 days (non-admins).
    // Re-linking an already-linked username does not count (it's a refresh).
    if (!roleRow) {
      const usernameLower = username.toLowerCase();
      const { data: existing } = await adminAuth
        .from('tiktok_accounts').select('id').eq('user_id', userId).eq('username', usernameLower).maybeSingle();
      if (!existing) {
        const windowMs = 30 * 24 * 60 * 60 * 1000;
        const sinceDate = new Date(Date.now() - windowMs);
        // Count from the persistent audit log (tiktok_link_events) so deleting
        // an account does NOT free up a slot — the 30-day cap is consistent
        // across devices and across delete/re-add cycles.
        const { data: recent } = await adminAuth
          .from('tiktok_link_events')
          .select('username, created_at')
          .eq('user_id', userId)
          .eq('event_type', 'link')
          .gte('created_at', sinceDate.toISOString())
          .order('created_at', { ascending: true });
        const used = recent?.length ?? 0;
        const LIMIT = 10;
        if (used >= LIMIT) {
          const oldest = recent![0];
          const resetAt = new Date(new Date(oldest.created_at).getTime() + windowMs);
          const secsUntilReset = Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000));
          const resetHuman = resetAt.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
          return new Response(JSON.stringify({
            error: `Monthly limit reached: you can link ${LIMIT} TikTok accounts per 30 days. You have used ${used}/${LIMIT}. Next slot frees on ${resetHuman} (when @${oldest.username} rolls out of the window). Remove an existing account to free a slot immediately.`,
            code: 'monthly_link_limit_reached',
            limit: LIMIT,
            used,
            remaining: 0,
            window_days: 30,
            reset_at: resetAt.toISOString(),
            reset_at_human: resetHuman,
            retry_after_seconds: secsUntilReset,
            oldest_linked_username: oldest.username,
            oldest_linked_at: oldest.created_at,
          }), {
            status: 429,
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json',
              'Retry-After': String(secsUntilReset),
            },
          });
        }
      }
    }

    // STRICT USERNAME-LEVEL DEDUPE
    // 1. Same user already has this username → return cached row, no Zyla.
    // 2. Any OTHER user has scraped this username before → clone their cached
    //    profile fields into a new row for this user, no Zyla.
    // Only the very first ever link of a brand-new username triggers a scrape.
    // Explicit refreshes must go through tiktok-refresh-media.
    {
      const usernameLower = username.toLowerCase();
      const { data: cached } = await adminAuth
        .from('tiktok_accounts')
        .select('*')
        .eq('user_id', userId)
        .eq('username', usernameLower)
        .maybeSingle();
      if (cached) {
        await adminAuth.from('tiktok_link_events').insert({
          user_id: userId, username: usernameLower, event_type: 'cache_hit',
        });
        return new Response(JSON.stringify({ account: cached, imported: 0, importing: false, cached: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Global dedupe: reuse the most-recently-scraped row for this username
      // from any user in the system.
      const { data: globalCached } = await adminAuth
        .from('tiktok_accounts')
        .select('*')
        .eq('username', usernameLower)
        .order('last_scraped_at', { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();

      if (globalCached) {
        const admin = createClient(SUPABASE_URL, SERVICE_KEY);
        const clonePayload = {
          user_id: userId,
          username: usernameLower,
          tiktok_user_id: globalCached.tiktok_user_id,
          sec_uid: globalCached.sec_uid,
          full_name: globalCached.full_name,
          avatar_url: globalCached.avatar_url,
          followers: globalCached.followers,
          following: globalCached.following,
          posts_count: globalCached.posts_count,
          is_private: globalCached.is_private,
          is_verified: globalCached.is_verified,
          biography: globalCached.biography,
          status: 'active',
          last_scraped_at: globalCached.last_scraped_at,
          last_fetched_at: globalCached.last_fetched_at,
        };
        const { data: cloned, error: cloneErr } = await admin
          .from('tiktok_accounts')
          .upsert(clonePayload, { onConflict: 'user_id,username' })
          .select()
          .single();
        if (cloneErr) throw cloneErr;

        // Count this as a real link (30-day cap) since a new row was created for this user.
        await admin.from('tiktok_link_events').insert({
          user_id: userId, username: usernameLower, event_type: 'link',
        });

        return new Response(JSON.stringify({
          account: cloned, imported: 0, importing: false, cached: true, source: 'global',
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }




    // NO GLOBAL CACHE HIT → create a placeholder row. Zyla is NEVER called
    // from this endpoint. User must explicitly click "Refresh" (which calls
    // tiktok-refresh-media) to fetch profile + videos from Zyla.
    // NOTE: TikTok has no ig_user_id — the placeholder stores tiktok_user_id
    // and sec_uid as null; the refresh fills them in (sec_uid is required
    // by the Get Video List endpoint).
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const placeholderPayload = {
      user_id: userId,
      username: username.toLowerCase(),
      tiktok_user_id: null,
      sec_uid: null,
      full_name: null,
      avatar_url: null,
      followers: 0,
      following: 0,
      posts_count: 0,
      is_private: false,
      is_verified: false,
      biography: null,
      status: 'pending_refresh',
    };
    const { data: account, error: accErr } = await admin
      .from('tiktok_accounts')
      .upsert(placeholderPayload, { onConflict: 'user_id,username' })
      .select()
      .single();
    if (accErr) throw accErr;

    // Persistent audit log: this counts against the 30-day link limit.
    await admin.from('tiktok_link_events').insert({
      user_id: userId, username: account.username, event_type: 'link',
    });

    return new Response(JSON.stringify({
      account,
      imported: 0,
      importing: false,
      cached: false,
      pending_refresh: true,
      message: 'Account linked. Click Refresh to fetch profile + videos.',
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });


  } catch (e) {
    console.error('tiktok-link-account error', e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
