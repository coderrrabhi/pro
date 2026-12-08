import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const ZYLA_KEY = Deno.env.get('ZYLALABS_TIKTOK_API_KEY') ?? '';

// Zyla Labs — TikTok Public Media API (API ID 12389)
// SEPARATE per-API key: the TikTok key is NOT the Instagram key.
// Proven 2026-12-08: the Instagram key (ZYLALABS_API_KEY) returns HTTP 401
// "You are not authorized to access this API" on TikTok API 12389, and the
// TikTok key returns 401 on Instagram API 12390. This function MUST read
// ZYLALABS_TIKTOK_API_KEY, wired separately in docker-compose.yml.
// URL form VERIFIED live 2026-12-08 via the connector (mrbeast test):
// `tiktok+public+media+api/23413/get+user+detail` -> HTTP 200
// (149,500,000 followers, 494 videos, secUid present) and
// `tiktok+public+media+api/23414/get+video+list` -> HTTP 200 (21 videos).
// Zyla paths use `+` for spaces, as in the working Instagram code.
const ZYLA_BASE = 'https://zylalabs.com/api/12389';
const zylaUserDetailUrl = (u: string) =>
  `${ZYLA_BASE}/tiktok+public+media+api/23413/get+user+detail?username=${u}`;
const zylaVideoListUrl = (secUid: string) =>
  `${ZYLA_BASE}/tiktok+public+media+api/23414/get+video+list?secUid=${encodeURIComponent(secUid)}&minCursor=0&maxCursor=0`;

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

// Zyla returns avatar fields either as a URL string or a URL list.
// NOTE: the avatar field name itself is UNVERIFIED — the 2026-12-08 live
// mrbeast test confirmed uniqueId/nickname/secUid/statistics but did not
// print the avatar field, so all likely names are tried here.
function firstUrl(v: any): string | null {
  if (typeof v === 'string') return v || null;
  if (Array.isArray(v)) return typeof v[0] === 'string' ? v[0] : (v[0]?.url ?? null);
  return null;
}

function normalizeProfile(raw: any) {
  const p = raw?.data ?? raw?.user ?? raw;
  if (!p || typeof p !== 'object') return null;
  const st = p.statistics ?? p.stats ?? {};
  return {
    tiktokUserId: p.id != null ? String(p.id) : null,
    username: p.uniqueId ?? p.unique_id ?? null,
    secUid: p.secUid ?? p.sec_uid ?? null,
    fullName: p.nickname ?? p.nickName ?? null,
    bio: p.signature ?? p.bio ?? null,
    avatarUrl: firstUrl(p.avatarLarger ?? p.avatarMedium ?? p.avatarThumb ?? p.avatarUrl),
    isVerified: !!(p.verified ?? p.is_verified),
    // TODO: verify the private-account field name against a real response
    // (Zyla docs show `privateAccount`; fallback kept for safety).
    isPrivate: !!(p.privateAccount ?? p.isPrivate ?? p.is_private),
    followers: Number(st.followerCount ?? st.followers ?? 0),
    following: Number(st.followingCount ?? st.following ?? 0),
    hearts: Number(st.heartCount ?? 0),
    postsCount: Number(st.videoCount ?? st.postsCount ?? 0),
  };
}

function normalizeVideo(x: any, username: string) {
  if (!x || typeof x !== 'object') return null;
  const id = String(x.id ?? '');
  if (!id) return null;

  const st = x.statistics ?? {};
  const video = x.video ?? {};
  const cover = firstUrl(video.coverUrlList ?? video.cover ?? x.coverUrlList ?? null);
  const playUrl = firstUrl(video.hdPlayUrlList ?? video.playUrlList ?? video.playUrl ?? null);

  const createdAt = Number(x.createdAt ?? x.createTime ?? 0);
  const postedAt = createdAt ? new Date(createdAt * 1000).toISOString() : null;

  return {
    id,
    caption: String(x.description ?? x.desc ?? '').slice(0, 2000),
    cover,
    playUrl,
    views: Number(st.playCount ?? st.viewCount ?? 0),
    likes: Number(st.diggCount ?? st.likeCount ?? 0),
    comments: Number(st.commentCount ?? 0),
    shares: Number(st.shareCount ?? 0),
    collects: Number(st.collectCount ?? 0),
    reposts: Number(st.repostCount ?? 0),
    postedAt,
    permalink: `https://www.tiktok.com/@${username}/video/${id}`,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    if (!ZYLA_KEY) {
      return new Response(JSON.stringify({ error: 'ZYLALABS_TIKTOK_API_KEY missing' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const accountId = String(body.account_id ?? '');
    const source = String(body.source ?? 'refresh');
    // Zyla-call saving (mirrors instagram-refresh-media, 2026-12-06):
    // one search must cost 1 Zyla call, repeats within a short window 0.
    //  - mode 'posts': video list only, using the account's stored sec_uid
    //    = 1 call. Used by Check (via tiktok-poll) and My Posts, which only
    //    need fresh videos, not profile fields.
    //  - mode 'full' (default): user detail + video list = 2 calls. Used
    //    once per link / auto-heal, when profile fields are needed.
    //  - force: bypass the freshness cache (Check always forces).
    // TikTok difference vs Instagram: the video-list endpoint needs secUid,
    // not a username. If no sec_uid is stored yet, posts mode resolves it
    // once via user detail first (2 calls that time, then 1 afterwards).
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
      .from('tiktok_accounts').select('*').eq('id', accountId).single();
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
    let zylaCalls = 0;

    // Resolve the secUid we need for the video-list endpoint.
    // Full mode always fetches user detail; posts mode only if none stored.
    let profile: ReturnType<typeof normalizeProfile> = null;
    let secUid: string | null = account.sec_uid ?? null;
    const needUserDetail = !postsOnly || !secUid;

    if (needUserDetail) {
      try {
        zylaCalls++;
        const infoRes = await zylaFetch(zylaUserDetailUrl(uname));
        profile = normalizeProfile(infoRes);
        if (profile?.secUid) secUid = profile.secUid;
        await logCall('profile', started, true, profile ? 1 : 0, null);
      } catch (e) {
        console.error('zyla_user_detail_fail', account.username, (e as Error).message);
        await logCall('profile', started, false, 0, String((e as Error).message ?? e));
      }
    }

    const rawVideos: any[] = [];
    let videosOk = false;
    let videosErr: unknown = null;
    if (secUid) {
      try {
        zylaCalls++;
        const vRes = await zylaFetch(zylaVideoListUrl(secUid));
        const arr = vRes?.data?.awemeList ?? vRes?.awemeList ?? vRes?.data ?? [];
        if (Array.isArray(arr)) rawVideos.push(...arr);
        videosOk = true;
        console.log('zyla_videos_ok', account.username, rawVideos.length);
      } catch (e) {
        videosErr = e;
        console.error('zyla_videos_fail', account.username, (e as Error).message);
      }
    } else {
      videosErr = new Error('no secUid available (user detail failed and none stored)');
      console.error('zyla_videos_fail', account.username, 'no secUid');
    }

    const seen = new Set<string>();
    const normalized = rawVideos
      .map((v) => normalizeVideo(v, account.username))
      .filter((v): v is NonNullable<typeof v> => !!v)
      .filter((v) => {
        if (seen.has(v.id)) return false;
        seen.add(v.id);
        return true;
      })
      .slice(0, 25);

    const videosStart = Date.now();
    for (const v of normalized) {
      const { error: upErr } = await admin.from('tiktok_media').upsert({
        account_id: account.id,
        user_id: account.user_id,
        media_id: v.id,
        shortcode: null,
        media_type: 'video',
        permalink: v.permalink,
        thumbnail_url: v.cover,
        play_url: v.playUrl,
        caption: v.caption,
        like_count: v.likes,
        comment_count: v.comments,
        view_count: v.views,
        share_count: v.shares,
        collect_count: v.collects,
        repost_count: v.reposts,
        posted_at: v.postedAt,
      }, { onConflict: 'account_id,media_id' });
      if (upErr) console.error('upsert media err', upErr.message);
    }
    if (videosOk) {
      await logCall('posts', videosStart, true, normalized.length, null);
    } else {
      await logCall('posts', videosStart, false, 0, String((videosErr as Error)?.message ?? videosErr));
    }

    const acctUpdate: Record<string, any> = {
      last_scraped_at: new Date().toISOString(),
      last_fetched_at: new Date().toISOString(),
    };
    if (profile) {
      if (profile.tiktokUserId) acctUpdate.tiktok_user_id = profile.tiktokUserId;
      if (profile.secUid) acctUpdate.sec_uid = profile.secUid;
      if (typeof profile.followers === 'number') acctUpdate.followers = profile.followers;
      if (typeof profile.following === 'number') acctUpdate.following = profile.following;
      if (typeof profile.postsCount === 'number') acctUpdate.posts_count = profile.postsCount;
      if (profile.avatarUrl) acctUpdate.avatar_url = profile.avatarUrl;
      if (profile.fullName) acctUpdate.full_name = profile.fullName;
      if (profile.bio) acctUpdate.biography = profile.bio;
      acctUpdate.is_verified = !!profile.isVerified;
      acctUpdate.is_private = !!profile.isPrivate;
      acctUpdate.status = 'active';
    } else if (secUid && secUid !== account.sec_uid) {
      // Posts mode resolved a missing sec_uid — persist it so next time is 1 call.
      acctUpdate.sec_uid = secUid;
    }
    // In posts-only mode the fetched list is capped at 25, so it must NOT
    // overwrite the real total posts_count (video count) from the profile.
    if (!postsOnly && acctUpdate.posts_count === undefined && normalized.length > 0) {
      acctUpdate.posts_count = normalized.length;
    }
    await admin.from('tiktok_accounts').update(acctUpdate).eq('id', account.id);

    return new Response(JSON.stringify({
      ok: true,
      cached: false,
      mode,
      zyla_calls: zylaCalls,
      account_id: account.id,
      followers: profile?.followers ?? account.followers ?? 0,
      posts: normalized.length,
      profile_ok: !!profile,
    }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error('tiktok-refresh-media error', e);
    return new Response(JSON.stringify({ error: 'scraper_failed', detail: (e as Error).message }), {
      status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
