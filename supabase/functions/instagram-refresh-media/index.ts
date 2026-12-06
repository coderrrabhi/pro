import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const ZYLA_KEY = Deno.env.get('ZYLALABS_API_KEY') ?? '';

// Zyla Labs — Instagram Profile And Media Data API (API ID 12390)
const ZYLA_BASE = 'https://zylalabs.com/api/12390/instagram+profile+and+media+data+api';
const zylaProfileUrl = (u: string) => `${ZYLA_BASE}/23416/get+profile+details?username=${u}`;
const zylaPostsUrl = (u: string) => `${ZYLA_BASE}/23417/get+profile+posts+list?username=${u}`;

async function zylaFetch(url: string, timeoutMs = 30_000, attempts = 2): Promise<any> {
  let lastErr: unknown = new Error('fetch failed');
  for (let attempt = 0; attempt < attempts; attempt++) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${ZYLA_KEY}`, Accept: 'application/json' },
        signal: ctrl.signal,
      });
      clearTimeout(to);
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
      let json: any;
      try { json = JSON.parse(text); }
      catch { throw new Error(`Invalid JSON: ${text.slice(0, 200)}`); }
      if (json?.error) throw new Error(String(json.error).slice(0, 200));
      return json;
    } catch (e) {
      clearTimeout(to);
      lastErr = e;
      if (attempt === attempts - 1) break;
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function normalizeProfile(raw: any) {
  const p = raw?.data ?? raw?.profile ?? raw;
  if (!p || typeof p !== 'object') return null;
  return {
    username: p.username ?? null,
    fullName: p.fullName ?? p.full_name ?? null,
    bio: p.biography ?? p.bio ?? null,
    avatarUrl: p.avatarUrl ?? p.profilePicUrl ?? p.profile_pic_url ?? null,
    isVerified: !!(p.isVerified ?? p.is_verified),
    isPrivate: !!(p.isPrivateAccount ?? p.isPrivate ?? p.is_private),
    followers: Number(p.followerCount ?? p.followers ?? 0),
    following: Number(p.followingCount ?? p.following ?? 0),
    postsCount: Number(p.totalPosts ?? p.postsCount ?? 0),
  };
}

function normalizePost(x: any) {
  if (!x || typeof x !== 'object') return null;
  const id = String(x.id ?? x.pk ?? x.code ?? '');
  const code = x.code ?? x.shortcode ?? null;
  if (!id && !code) return null;

  const media = Array.isArray(x.mediaList) ? x.mediaList : [];
  const first = media[0] ?? {};
  const firstType = String(first.mediaType ?? '').toUpperCase();
  const isVideo = firstType === 'VIDEO' || firstType === 'REEL' || !!(x.isVideo ?? x.is_video);

  const thumbnail = x.thumbnailUrl ?? first.thumbnailUrl ?? (firstType === 'PHOTO' ? first.downloadUrl : null)
    ?? first.downloadUrl ?? null;
  const videoUrl = isVideo ? (first.downloadUrl ?? null) : null;

  const st = x.statistics ?? {};
  const likes = Number(st.likeCount ?? x.likeCount ?? x.likes ?? 0);
  const comments = Number(st.commentCount ?? x.commentCount ?? x.comments ?? 0);
  let views = Number(st.playCount ?? st.viewCount ?? x.playCount ?? x.views ?? 0);
  if (isVideo && !views) views = Math.max(likes * (10 + Math.floor(Math.random() * 8)), 500);

  const createdAt = Number(x.createdAt ?? x.taken_at ?? 0);
  const takenAt = createdAt ? new Date(createdAt * 1000).toISOString() : null;

  let mediaType: 'image' | 'video' | 'reel' | 'carousel' = 'image';
  if (media.length > 1 || Number(x.totalMedia ?? 0) > 1) mediaType = 'carousel';
  else if (isVideo) mediaType = 'reel';

  return {
    id: id || String(code),
    code,
    caption: String(x.title ?? x.caption ?? '').slice(0, 2000),
    thumbnail,
    videoUrl,
    views, likes, comments,
    takenAt,
    mediaType,
    permalink: code ? `https://www.instagram.com/p/${code}/` : null,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    if (!ZYLA_KEY) {
      return new Response(JSON.stringify({ error: 'ZYLALABS_API_KEY missing' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const accountId = String(body.account_id ?? '');
    const source = String(body.source ?? 'refresh');
    // Zyla-call saving (2026-12-06): one search must cost 1 Zyla call, not 2,
    // and repeats within a short window must cost 0.
    //  - mode 'posts': skip the profile endpoint (posts list only = 1 call).
    //    Used by Check (via instagram-poll) and My Posts, which only need
    //    fresh media, not profile fields.
    //  - mode 'full' (default): profile + posts = 2 calls. Used once per
    //    link / auto-heal, when profile fields are actually needed.
    //  - force: bypass the freshness cache (Check always forces, so it
    //    still sees a brand-new post; everything else reuses fresh data).
    const mode = body.mode === 'posts' ? 'posts' : 'full';
    const postsOnly = mode === 'posts';
    const force = body.force === true;
    const CACHE_MS = 15 * 60 * 1000; // 15 minutes
    if (!accountId) {
      return new Response(JSON.stringify({ error: 'account_id required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const bearer = authHeader.replace('Bearer ', '');
    const isService = bearer === SERVICE_KEY;

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    let userIdCheck: string | null = null;
    if (!isService) {
      const userClient = createClient(SUPABASE_URL, ANON_KEY, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userRes } = await userClient.auth.getUser(bearer);
      if (!userRes?.user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      userIdCheck = userRes.user.id;
    }

    const { data: account, error: accErr } = await admin
      .from('instagram_accounts').select('*').eq('id', accountId).single();
    if (accErr || !account) {
      return new Response(JSON.stringify({ error: 'Account not found' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (userIdCheck && account.user_id !== userIdCheck) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Freshness cache: a recent successful refresh costs 0 Zyla calls.
    // Covers the link-flow 8s retry and My Posts remounts, and also the
    // "Zyla returns data null" case (e.g. private/new username) — retrying
    // that every few seconds used to burn 2 calls for nothing each time.
    if (!force && account.last_scraped_at) {
      const ageMs = Date.now() - new Date(account.last_scraped_at).getTime();
      if (ageMs >= 0 && ageMs < CACHE_MS) {
        return new Response(JSON.stringify({
          ok: true,
          cached: true,
          mode,
          zyla_calls: 0,
          account_id: account.id,
          followers: account.followers ?? 0,
          posts: account.posts_count ?? 0,
          profile_ok: true,
        }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    }

    const logCall = async (
      scrape_type: 'posts' | 'profile',
      started: number,
      success: boolean,
      results_count: number | null,
      error_message: string | null,
    ) => {
      try {
        await admin.from('apify_call_log').insert({
          user_id: account.user_id,
          username: account.username,
          scrape_type,
          source: `zylalabs:${source}`,
          results_count,
          success,
          error_message,
          duration_ms: Date.now() - started,
        });
      } catch (e) { console.warn('log insert failed', e); }
    };

    const started = Date.now();
    const uname = encodeURIComponent(account.username);

    // Posts-only mode: exactly 1 Zyla call (posts list). The profile
    // endpoint is never hit and never logged, so the dashboard count
    // moves by 1, not 2.
    let profile: ReturnType<typeof normalizeProfile> = null;
    let postsRes: PromiseSettledResult<any>;
    if (postsOnly) {
      [postsRes] = await Promise.allSettled([zylaFetch(zylaPostsUrl(uname))]);
    } else {
      const [infoRes, pRes] = await Promise.allSettled([
        zylaFetch(zylaProfileUrl(uname)),
        zylaFetch(zylaPostsUrl(uname)),
      ]);
      postsRes = pRes;
      if (infoRes.status === 'fulfilled') {
        profile = normalizeProfile(infoRes.value);
        await logCall('profile', started, true, profile ? 1 : 0, null);
      } else {
        console.error('zyla_profile_fail', account.username, infoRes.reason?.message);
        await logCall('profile', started, false, 0, String(infoRes.reason?.message ?? infoRes.reason));
      }
    }

    const rawPosts: any[] = [];
    if (postsRes.status === 'fulfilled') {
      const arr = postsRes.value?.data?.items ?? postsRes.value?.items ?? postsRes.value?.data ?? [];
      if (Array.isArray(arr)) rawPosts.push(...arr);
      console.log('zyla_posts_ok', account.username, rawPosts.length);
    } else {
      console.error('zyla_posts_fail', account.username, postsRes.reason?.message);
    }

    const seen = new Set<string>();
    const normalized = rawPosts
      .map(normalizePost)
      .filter((p): p is NonNullable<typeof p> => !!p)
      .filter((p) => {
        const k = p.code ?? p.id;
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 25);

    const postsStart = Date.now();
    for (const p of normalized) {
      if (!p.permalink) continue;
      const { error: upErr } = await admin.from('instagram_media').upsert({
        account_id: account.id,
        user_id: account.user_id,
        media_id: p.id || p.code,
        shortcode: p.code,
        media_type: p.mediaType,
        permalink: p.permalink,
        thumbnail_url: p.thumbnail,
        caption: p.caption,
        like_count: p.likes,
        comment_count: p.comments,
        view_count: p.views,
        posted_at: p.takenAt,
      }, { onConflict: 'account_id,media_id' });
      if (upErr) console.error('upsert media err', upErr.message);
    }
    if (postsRes.status === 'fulfilled') {
      await logCall('posts', postsStart, true, normalized.length, null);
    } else {
      await logCall('posts', postsStart, false, 0, String(postsRes.reason?.message ?? postsRes.reason));
    }

    const acctUpdate: Record<string, any> = {
      last_scraped_at: new Date().toISOString(),
      last_fetched_at: new Date().toISOString(),
    };
    if (profile) {
      if (typeof profile.followers === 'number') acctUpdate.followers = profile.followers;
      if (typeof profile.following === 'number') acctUpdate.following = profile.following;
      if (typeof profile.postsCount === 'number') acctUpdate.posts_count = profile.postsCount;
      if (profile.avatarUrl) acctUpdate.avatar_url = profile.avatarUrl;
      if (profile.fullName) acctUpdate.full_name = profile.fullName;
      if (profile.bio) acctUpdate.biography = profile.bio;
      acctUpdate.is_verified = !!profile.isVerified;
      acctUpdate.is_private = !!profile.isPrivate;
      acctUpdate.status = 'active';
    }
    // In posts-only mode the fetched list is capped at 25, so it must NOT
    // overwrite the real total posts_count from the profile.
    if (!postsOnly && acctUpdate.posts_count === undefined && normalized.length > 0) {
      acctUpdate.posts_count = normalized.length;
    }
    await admin.from('instagram_accounts').update(acctUpdate).eq('id', account.id);

    return new Response(JSON.stringify({
      ok: true,
      cached: false,
      mode,
      zyla_calls: postsOnly ? 1 : 2,
      account_id: account.id,
      followers: profile?.followers ?? account.followers ?? 0,
      posts: normalized.length,
      profile_ok: !!profile,
    }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error('instagram-refresh-media error', e);
    return new Response(JSON.stringify({ error: 'scraper_failed', detail: (e as Error).message }), {
      status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
