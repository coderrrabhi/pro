// Central React Query key namespace for TikTok-related caches.
// Mirror of lib/instagramCache.ts — same shape, separate prefix, so TikTok
// and Instagram caches never collide. Bumping this prefix invalidates any
// stale frontend cache after API changes.
export const TT_CACHE_PREFIX = 'tt_cache_v1' as const;

export const ttQueryKeys = {
  accounts: (userId?: string) => [TT_CACHE_PREFIX, 'accounts', userId] as const,
  linkEvents: (userId?: string) => [TT_CACHE_PREFIX, 'link-events', userId] as const,
  postsSummary: (userId?: string, accountId?: string | null) =>
    [TT_CACHE_PREFIX, 'posts-summary', userId, accountId] as const,
};
