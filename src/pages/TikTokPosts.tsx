// TikTok videos page — faithful mirror of src/pages/MyPosts.tsx (Instagram
// posts page), adapted for TikTok.
// Differences from MyPosts:
// - Queries tiktok_media (join tiktok_accounts for username), not
//   instagram_media. tiktok_media.media_id IS the numeric TikTok video id
//   (confirmed in tiktok-refresh-media: upsert media_id = v.id, the aweme
//   id), so orders are matched by extracting /video/(\d+)/ from the order
//   link and matching it against media_id. shortcode is always null for
//   TikTok (the refresh stores shortcode: null), so it is NOT used for
//   matching or dedupe — dedupe is by media_id.
// - media_type is always 'video' (the refresh stores media_type: 'video'),
//   so every card shows the PlayCircle icon.
// - Thumbnails use thumbnail_url DIRECTLY: lib/igImage.ts is
//   Instagram-specific (it proxies only cdninstagram.com / fbcdn.net
//   through ig-image-proxy) and must not be used for TikTok CDN URLs.
//   onError hides the img (same pattern as the TikTok avatar in
//   TikTokAccountsPanel).
// - Mount auto-refresh calls tiktok-refresh-media with mode 'posts'
//   (posts-only, 1 Zyla call when not cached — same comment as IG).
// - No "View Posts" equivalent needed here — this IS the TikTok posts page.
//   Header "Accounts" link and the empty-state link go to /auto-boost,
//   where the TikTok accounts live (there is no separate /tiktok page).
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ExternalLink, Rocket, PlayCircle, Image as ImageIcon, Music2, History, Copy, Check } from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useCurrency } from '@/hooks/useCurrency';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ttQueryKeys } from '@/lib/tiktokCache';
import { toast } from 'sonner';

type Row = {
  media_id: string;
  shortcode: string | null;
  permalink: string;
  thumbnail_url: string | null;
  media_type: string | null;
  caption: string | null;
  posted_at: string | null;
  account_id: string | null;
  account_username: string | null;
  total_orders: number;
  active_orders: number;
  completed_orders: number;
  total_spent: number;
};

function TypeIcon({ t }: { t: string | null }) {
  // TikTok media is always video (tiktok-refresh-media stores 'video').
  if (t === 'video') return <PlayCircle className="w-3.5 h-3.5" />;
  return <ImageIcon className="w-3.5 h-3.5" />;
}

export default function TikTokPosts() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { formatPrice } = useCurrency();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const selectedAccountId = searchParams.get('account');
  const [manualLink, setManualLink] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const goBoost = (url: string) => navigate(`/engagement-order?link=${encodeURIComponent(url)}`);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyLink = async (id: string, url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(id);
      toast.success('Link copied');
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1600);
    } catch {
      toast.error('Copy failed — please copy the link manually');
    }
  };

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ttQueryKeys.postsSummary(user?.id, selectedAccountId),
    queryFn: async () => {
      let mediaQuery = supabase
        .from('tiktok_media')
        .select('media_id,shortcode,permalink,thumbnail_url,media_type,caption,posted_at,account_id,tiktok_accounts!inner(username)')
        .eq('user_id', user!.id)
        .order('posted_at', { ascending: false, nullsFirst: false })
        .limit(60);

      if (selectedAccountId) mediaQuery = mediaQuery.eq('account_id', selectedAccountId);

      const { data: media, error: mediaError } = await mediaQuery;
      if (mediaError) throw mediaError;

      const { data: orders, error: ordersError } = await supabase
        .from('engagement_orders')
        .select('link,status,total_price')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(500);
      if (ordersError) throw ordersError;

      // Index orders by TikTok video id once -> O(n+m) instead of O(n*m).
      // media_id IS the numeric video id (see tiktok-refresh-media), and a
      // TikTok order link is https://www.tiktok.com/@<user>/video/<id>.
      const byVideoId = new Map<string, any[]>();
      for (const o of orders ?? []) {
        const vid = String((o as any).link ?? '').match(/\/video\/(\d+)/)?.[1];
        if (!vid) continue;
        const list = byVideoId.get(vid);
        if (list) list.push(o); else byVideoId.set(vid, [o]);
      }

      // Dedupe videos — media_id is the video id, unique per account.
      const seen = new Set<string>();
      const uniqueMedia = (media ?? []).filter((m: any) => {
        const key = String(m.media_id ?? '').toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      return uniqueMedia.map((m: any) => {
        const matchingOrders = byVideoId.get(String(m.media_id)) ?? [];

        return {
          media_id: m.media_id,
          shortcode: m.shortcode,
          permalink: m.permalink,
          thumbnail_url: m.thumbnail_url,
          media_type: m.media_type,
          caption: m.caption,
          posted_at: m.posted_at,
          account_id: m.account_id,
          account_username: m.tiktok_accounts?.username ?? null,
          total_orders: matchingOrders.length,
          active_orders: matchingOrders.filter((o: any) => ['pending', 'processing'].includes(o.status)).length,
          completed_orders: matchingOrders.filter((o: any) => o.status === 'completed').length,
          total_spent: matchingOrders.reduce((sum: number, o: any) => sum + Number(o.total_price ?? 0), 0),
        } as Row;
      });
    },
    enabled: !!user?.id,
    placeholderData: (prev) => prev,
    // Background scrape lands rows asynchronously — poll until videos appear
    refetchInterval: (query) => {
      const data = query.state.data as Row[] | undefined;
      return !data || data.length === 0 ? 3000 : false;
    },
    refetchIntervalInBackground: false,
  });


  const { data: accounts = [] } = useQuery({
    queryKey: ttQueryKeys.accounts(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from('tiktok_accounts').select('id,username').eq('user_id', user!.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user?.id,
  });

  // Auto-refresh selected account's media on mount so videos land quickly.
  // Posts-only + cached: re-opening TikTok Posts within 15 min costs 0 Zyla
  // calls, otherwise exactly 1 (no profile call — profile data is already
  // in the DB).
  useEffect(() => {
    if (!selectedAccountId) return;
    setRefreshing(true);
    (async () => {
      try {
        await supabase.functions.invoke('tiktok-refresh-media', { body: { account_id: selectedAccountId, source: 'myposts', mode: 'posts' } });
        qc.invalidateQueries({ queryKey: ttQueryKeys.postsSummary() });
      } catch { /* silent */ }
      finally { setRefreshing(false); }
    })();
  }, [selectedAccountId, qc]);

  // realtime: any engagement order change or new TikTok media → refetch
  useEffect(() => {
    if (!user?.id) return;
    const ch = supabase
      .channel(`eo-ttmypost-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'engagement_orders', filter: `user_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ttQueryKeys.postsSummary() }))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tiktok_media', filter: `user_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ttQueryKeys.postsSummary() }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.id, qc]);


  const selectedAccount = selectedAccountId ? accounts.find((a) => a.id === selectedAccountId) : null;


  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Minimal editorial header */}
        <div className="flex items-end justify-between gap-4 pt-2 border-b border-white/10 pb-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-white/40 mb-2">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
              {selectedAccount ? 'Account feed' : 'Command center'}
            </div>
            <h1 className="text-2xl md:text-3xl font-semibold !text-white tracking-tight truncate">
              {selectedAccount ? (
                <><span className="text-white/40">@</span>{selectedAccount.username}<span className="text-white/40 font-normal"> — videos</span></>
              ) : 'Video Command Center'}
            </h1>
          </div>
          <Link to="/auto-boost" className="shrink-0 text-sm text-white/60 hover:text-white underline underline-offset-4 decoration-white/20 hover:decoration-white/60 transition-colors">
            Accounts
          </Link>
        </div>

        {accounts.length > 1 && (
          <div className="flex items-center gap-5 overflow-x-auto pb-1 -mt-1">
            {accounts.map((a) => {
              const active = selectedAccountId === a.id;
              return (
                <button
                  key={a.id}
                  onClick={() => navigate(`/tiktok-posts?account=${encodeURIComponent(a.id)}`)}
                  className={`shrink-0 text-sm transition-colors relative pb-1 ${active ? 'text-white' : 'text-white/40 hover:text-white/70'}`}
                >
                  @{a.username}
                  {active && <span className="absolute left-0 right-0 -bottom-0.5 h-px bg-violet-400" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Boost link input */}
        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-violet-600/20 to-fuchsia-600/20 rounded-2xl blur opacity-60 group-focus-within:opacity-100 transition duration-700 pointer-events-none"></div>
          <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-[#0a0a0a] border border-white/10 shadow-2xl">
            <Input
              placeholder={selectedAccount ? `Paste a link from @${selectedAccount.username}…` : 'Paste any TikTok video link…'}
              value={manualLink}
              onChange={(e) => setManualLink(e.target.value)}
              className="flex-1 bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-white/90 placeholder:text-white/35 px-4 text-sm h-11"
            />
            <Button
              onClick={() => { if (/tiktok\.com\//i.test(manualLink)) goBoost(manualLink.trim()); }}
              disabled={!/tiktok\.com\//i.test(manualLink)}
              className="h-11 px-6 rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 hover:from-violet-500 hover:to-violet-600 text-white font-semibold text-sm hover:shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all"
            >
              <Rocket className="w-4 h-4 mr-1.5" /> Boost Link
            </Button>
          </div>
        </div>



        {(isLoading || (refreshing && rows.length === 0)) && (
          <div className="space-y-3">
            {refreshing && rows.length === 0 && (
              <p className="text-center text-[12px] text-white/60">Fetching latest videos from TikTok…</p>
            )}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-square rounded-2xl bg-white/5 animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {!isLoading && !refreshing && rows.length === 0 && (
          <div className="text-center py-14 rounded-2xl border border-dashed border-white/10 space-y-3">
            <Music2 className="w-10 h-10 text-white/65 mx-auto" />
            <p className="text-white/80 text-sm">No videos found for this account yet.</p>
            <Link to="/auto-boost" className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-gradient-to-b from-purple-500 to-fuchsia-600 text-white text-sm font-semibold">
              Back to TikTok Accounts
            </Link>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {rows.map((r) => (
            <div key={r.media_id} className="rounded-2xl overflow-hidden bg-[#0a0a14]/80 border border-white/10 hover:border-purple-400/30 transition-colors group">
              <div className="relative aspect-square bg-black">
                {r.thumbnail_url ? (
                  <img
                    src={r.thumbnail_url}
                    alt={r.caption ? r.caption.slice(0, 80) : `TikTok video by @${r.account_username ?? ''}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/80"><ImageIcon className="w-10 h-10" /></div>
                )}
                <div className="absolute top-2 left-2 flex items-center gap-1 px-2 h-6 rounded-full bg-black/70 backdrop-blur text-[10px] font-semibold text-white/90 uppercase">
                  <TypeIcon t={r.media_type} /> {r.media_type ?? 'video'}
                </div>
                <a href={r.permalink} target="_blank" rel="noopener noreferrer"
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 backdrop-blur flex items-center justify-center text-white/80 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <div className="absolute bottom-0 left-0 right-0 flex gap-1 p-2">
                  {r.active_orders > 0 && (
                    <span className="px-2 h-6 rounded-full bg-amber-500/90 text-black text-[10px] font-bold flex items-center">
                      Active {r.active_orders}
                    </span>
                  )}
                  {r.completed_orders > 0 && (
                    <span className="px-2 h-6 rounded-full bg-emerald-500/90 text-black text-[10px] font-bold flex items-center">
                      ✓ {r.completed_orders}
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3 space-y-2">
                <p className="text-[11px] text-white/80 line-clamp-2 min-h-[2.4em]">{r.caption || '—'}</p>
                <div className="flex items-center justify-between text-[10px] text-white/75">
                  <span>@{r.account_username}</span>
                  {r.total_spent > 0 && <span className="text-emerald-300/80 font-semibold">{formatPrice(Number(r.total_spent))}</span>}
                </div>
                <button
                  onClick={() => goBoost(r.permalink)}
                  className="w-full h-9 rounded-lg text-[12px] font-semibold bg-gradient-to-b from-purple-500 to-fuchsia-600 text-white shadow-md shadow-purple-500/20 hover:shadow-purple-500/40 flex items-center justify-center gap-1.5"
                >
                  <Rocket className="w-3.5 h-3.5" /> Boost
                </button>
                <button
                  onClick={() => copyLink(r.media_id, r.permalink)}
                  title={r.permalink}
                  className={`w-full h-8 rounded-lg text-[11px] font-medium border flex items-center justify-center gap-1.5 transition ${
                    copiedId === r.media_id
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-white/80 hover:text-white'
                  }`}
                >
                  {copiedId === r.media_id ? (
                    <><Check className="w-3.5 h-3.5" /> Copied!</>
                  ) : (
                    <><Copy className="w-3.5 h-3.5" /> Copy link</>
                  )}
                </button>
                {(r.active_orders > 0 || r.completed_orders > 0 || Number(r.total_spent) > 0) && (
                  <button
                    onClick={() => navigate(`/engagement-orders?q=${encodeURIComponent(r.permalink)}`)}
                    className="w-full h-8 rounded-lg text-[11px] font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white flex items-center justify-center gap-1.5 transition"
                  >
                    <History className="w-3.5 h-3.5" /> Order history
                  </button>
                )}

              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>

  );
}
