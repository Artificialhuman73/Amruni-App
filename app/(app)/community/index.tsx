import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppBar, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Controls';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { Pencil, Users } from '@/ui/icons';
import { PostCard } from '@/features/community/PostCard';
import { useFeed } from '@/features/community/feed';
import { useWho } from '@/lib/who';
import { postFits, tagLabel, tagsFor } from '@/features/community/tags';
import { useCommunityTags } from '@/features/queries';
import { tap } from '@/lib/haptics';
import { GUTTER } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

/** A place to ask and be heard. Newest first, one page at a time, and an honest end. */
export default function Community() {
  const router = useRouter();
  const { c } = useTheme();
  const [tag, setTag] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);
  const tags = useCommunityTags();
  const q = useFeed(tag);
  const { cycles } = useWho();
  const posts = (q.data?.pages.flatMap((p) => p.posts) ?? []).filter((p) => postFits(p, cycles));
  // A page can hold only posts that are not shown to this person. The list does not grow then, so it would never ask for the next one.
  const pages = q.data?.pages ?? [];
  const thin = posts.length < 8 || !pages.at(-1)?.posts.some((p) => postFits(p, cycles));
  const more = thin && !!q.hasNextPage && !q.isError && pages.length < 20;
  const { fetchNextPage, isFetching } = q;
  useEffect(() => { if (more && !isFetching) void fetchNextPage(); }, [more, isFetching, fetchNextPage]);
  const pick = (t: string | null) => { tap(); setTag(t); };
  const write = () => router.push({ pathname: '/community/new', params: tag ? { tag } : {} });

  return (
    <Screen scroll={false} padded={false} footer={<View style={{ paddingHorizontal: GUTTER }}><Button label="Share something" icon={Pencil} onPress={write} /></View>}>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 8 }}><AppBar /></View>
      <FlatList
        data={posts} keyExtractor={(p) => p.id} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingHorizontal: GUTTER, paddingBottom: 24, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={pulling} tintColor={c.brand} colors={[c.brand]} onRefresh={async () => { setPulling(true); await q.refetch(); setPulling(false); }} />}
        onEndReachedThreshold={0.6} onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }}
        renderItem={({ item }) => <PostCard post={item} onOpen={() => router.push({ pathname: '/community/[id]', params: { id: item.id } })} />}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingTop: 4, paddingBottom: 6 }}>
            <View style={{ gap: 6 }}>
              <Text variant="headline" accessibilityRole="header">Community</Text>
              <Text variant="body" color="inkMuted">A space to ask, share and be heard. Anonymous unless you choose otherwise.</Text>
            </View>
            <OfflineBanner />
            {tags.data?.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER }}>
                <Chip kind="filter" label="All" selected={!tag} onPress={() => pick(null)} />
                {tagsFor(tags.data, cycles).map((t) => <Chip key={t.id} kind="filter" label={tagLabel(t.id, t.label)} selected={tag === t.id} onPress={() => pick(t.id)} />)}
              </ScrollView>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          q.isLoading || more ? <View style={{ gap: 12 }}><Skeleton h={168} r={20} /><Skeleton h={168} r={20} /><Skeleton h={168} r={20} /></View>
            : q.isError ? <EmptyState icon={Users} title="The community did not load" body="Check your connection and try again." action="Try again" onAction={() => void q.refetch()} />
              : <EmptyState icon={Users} title={tag ? 'Nothing here yet' : 'Be the first to share'} body={tag ? 'No one has posted in this space. Yours could be the first.' : 'Someone is probably wondering the same thing as you.'} action="Share something" onAction={write} />
        }
        ListFooterComponent={posts.length ? (q.isFetchingNextPage ? <Skeleton h={120} r={20} /> : !q.hasNextPage ? <Text variant="bodySm" color="inkMuted" align="center" style={{ paddingVertical: 14 }}>You're all caught up.</Text> : undefined) : undefined}
      />
    </Screen>
  );
}
