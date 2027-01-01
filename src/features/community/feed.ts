import { useInfiniteQuery, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import { communityApi, type Post } from '@/services/endpoints';

type Page = { posts: Post[]; nextBefore: string | null };
type Thread = { post: Post; replies: Post[] };

export const useFeed = (tag: string | null) => useInfiniteQuery({
  queryKey: ['feed', tag ?? 'all'], initialPageParam: undefined as string | undefined,
  queryFn: ({ pageParam }) => communityApi.feed({ tag: tag ?? undefined, before: pageParam, limit: 15 }),
  getNextPageParam: (l: Page) => l.nextBefore ?? undefined,
});

/** One post can be on screen in a feed, in a thread and as a reply. A change reaches every copy at once. */
function eachPost(qc: QueryClient, f: (p: Post) => Post | null) {
  const run = (l: Post[]) => l.map(f).filter((p): p is Post => !!p);
  qc.setQueriesData<InfiniteData<Page>>({ queryKey: ['feed'] }, (d) => d && { ...d, pages: d.pages.map((p) => ({ ...p, posts: run(p.posts) })) });
  qc.setQueriesData<Thread>({ queryKey: ['thread'] }, (d) => d && { post: f(d.post) ?? d.post, replies: run(d.replies) });
}

export function usePostActions() {
  const qc = useQueryClient();
  const change = (id: string, f: (p: Post) => Post) => eachPost(qc, (p) => (p.id === id ? f(p) : p));
  return {
    /** The heart answers at once and settles on the server's count; a failure puts it back. */
    like: async (post: Post) => {
      const flip = (p: Post) => ({ ...p, likedByMe: !p.likedByMe, likeCount: Math.max(0, p.likeCount + (p.likedByMe ? -1 : 1)) });
      change(post.id, flip);
      try { const r = await communityApi.like(post.id); change(post.id, (p) => ({ ...p, ...r })); } catch (e) { change(post.id, flip); throw e; }
    },
    vote: async (post: Post, i: number) => { const r = await communityApi.vote(post.id, i); change(post.id, (p) => ({ ...p, ...r })); },
    drop: (id: string) => eachPost(qc, (p) => (p.id === id ? null : p)),
    replied: (parent: string) => { change(parent, (p) => ({ ...p, replyCount: p.replyCount + 1 })); void qc.invalidateQueries({ queryKey: ['thread', parent] }); },
    refresh: () => Promise.all([qc.invalidateQueries({ queryKey: ['feed'] }), qc.invalidateQueries({ queryKey: ['thread'] }), qc.invalidateQueries({ queryKey: ['journal'] })]),
  };
}

export function ago(iso: string): string {
  const t = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`).getTime();
  const m = Math.round((Date.now() - t) / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr`;
  const d = Math.round(h / 24);
  return d < 7 ? `${d} day${d === 1 ? '' : 's'}` : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
