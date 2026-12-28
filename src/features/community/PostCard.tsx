import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Text } from '@/ui/Text';
import { Press } from '@/ui/Press';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { Sheet } from '@/ui/Sheet';
import { LinkRow } from '@/ui/Rows';
import { Group } from '@/ui/Surface';
import { Check, Heart, MessageCircle, MoreVertical, UserX, Flag } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { communityApi, type Post } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { confirm, tap, warn } from '@/lib/haptics';
import { motion, spring } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Avatar } from './Avatar';
import { ago, usePostActions } from './feed';
import { tagLabel } from './tags';
import { useSpoken } from '@/lib/i18n';

const REASONS = ['It is unkind or harmful', 'It shares someone’s private details', 'It gives unsafe health advice', 'It is spam or selling something', 'Someone may be in danger'];

function Option({ label, share, voted, mine, disabled, onPress }: { label: string; share: number; voted: boolean; mine: boolean; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const w = useSharedValue(voted ? share : 0);
  useEffect(() => { w.value = withTiming(voted ? share : 0, { duration: motion.sheet, easing: motion.expo }); }, [voted, share, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  const pct = `${Math.round(share * 100)}%`;
  return (
    <Press disabled={disabled} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: mine }} accessibilityLabel={voted ? `${label}, ${pct}` : label} android_ripple={{ color: c.brandWash }}
      style={{ minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: mine ? c.brand : c.border, overflow: 'hidden', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: mine ? c.brandSoft : c.surface2 }, fill]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10 }}>
        <Text variant="body" weight={mine ? 'bold' : 'medium'} style={{ flex: 1 }} asIs>{label}</Text>
        {mine ? <Check size={16} color={c.brand} strokeWidth={2.6} /> : null}
        {voted ? <Text variant="label" color="inkMuted">{pct}</Text> : null}
      </View>
    </Press>
  );
}

/**
 * One post, the same in the feed and in its thread. `onOpen` makes the whole card a way in.
 * The card itself is not one item to a screen reader: on iPhone that hides every button inside it.
 */
export function PostCard({ post, onOpen, onRemoved, full }: { post: Post; onOpen?: () => void; onRemoved?: () => void; full?: boolean }) {
  const say = useSpoken();
  const { c } = useTheme();
  const snack = useSnackbar();
  const act = usePostActions();
  const reduce = useReducedMotion();
  const [menu, setMenu] = useState<'options' | 'report' | 'block' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const pop = useSharedValue(1);
  const heart = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const run = async (f: () => Promise<unknown>) => { if (busy) return; setBusy(true); try { await f(); } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); } };

  const like = () => {
    tap();
    if (!post.likedByMe && !reduce) pop.value = withSequence(withTiming(0.8, { duration: 80 }), withSpring(1, { ...spring.flick, dampingRatio: 0.5 }));
    void run(() => act.like(post));
  };
  const report = (why: string) => { setMenu(null); void run(async () => { await communityApi.report(post.id, why); confirm(); snack.show('Thank you. Our team will look at this.'); }); };
  const block = () => { setMenu(null); void run(async () => { await communityApi.block(post.id); confirm(); snack.show("You won't see posts from this member again."); if (full) onRemoved?.(); await act.refresh(); }); };

  const remove = () => { setMenu(null); void run(async () => {
    try { await communityApi.remove(post.id); }
    catch (e) { if (statusOf(e) !== 405) throw e; warn(); snack.show('Deleting is not switched on at the clinic yet. Your post is still up.'); return; }
    confirm(); snack.show('Deleted.'); if (full) onRemoved?.(); act.drop(post.id); await act.refresh();
  }); };

  const total = post.poll?.reduce((n, o) => n + o.votes, 0) ?? 0;
  const voted = post.myVote !== null && post.myVote !== undefined;
  const Wrap = onOpen ? Press : View;
  const wrapProps = onOpen ? { onPress: onOpen, accessible: false, android_ripple: { color: c.brandWash } } : {};

  return (
    <Wrap {...wrapProps} style={{ backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.border, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 6, gap: 12, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={post.displayName} anonymous={post.isAnonymous} size={40} />
        <View style={{ flex: 1 }}>
          <Text variant="label" weight="bold" numberOfLines={1}>{post.displayName}{post.isMine ? <Text variant="label" weight="medium" color="inkMuted"> (you)</Text> : null}</Text>
          <Text variant="bodySm" color="inkMuted">{ago(post.createdAt)}</Text>
        </View>
        <View style={{ marginRight: -12 }}><IconButton icon={MoreVertical} size={20} color={c.inkMuted} label={post.isMine ? 'Delete' : 'Report or block'} onPress={() => setMenu(post.isMine ? 'delete' : 'options')} /></View>
      </View>

      <Text variant={post.type === 'poll' ? 'bodyLg' : full ? 'bodyLg' : 'body'} weight={post.type === 'poll' ? 'bold' : undefined} numberOfLines={full ? undefined : 8} selectable={full} asIs>{post.text}</Text>

      {post.poll ? (
        <View style={{ gap: 8 }}>
          {post.poll.map((o, i) => <Option key={i} label={o.label} share={total ? o.votes / total : 0} voted={voted} mine={post.myVote === i} disabled={busy} onPress={() => { tap(); void run(() => act.vote(post, i)); }} />)}
          <Text variant="bodySm" color="inkMuted">{voted ? `${total} vote${total === 1 ? '' : 's'}` : 'Vote to see what others said'}</Text>
        </View>
      ) : null}

      {post.tags.length ? <Text variant="bodySm" color="inkMuted">{post.tags.map((t) => tagLabel(t)).join(' · ')}</Text> : null}

      <View style={{ flexDirection: 'row', gap: 8, marginLeft: -12 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: post.likedByMe }} accessibilityLabel={say(`${post.likedByMe ? 'Unlike' : 'Like'}. ${post.likeCount} like${post.likeCount === 1 ? '' : 's'}`)} onPress={like}
          android_ripple={{ color: c.brandWash, borderless: true, radius: 32 }} style={{ minWidth: 60, height: 48, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Animated.View style={heart}><Heart size={20} color={post.likedByMe ? c.brand : c.inkMuted} fill={post.likedByMe ? c.brand : 'transparent'} /></Animated.View>
          <Text variant="label" color={post.likedByMe ? 'brand' : 'inkMuted'}>{post.likeCount}</Text>
        </Pressable>
        {onOpen ? (
          <Pressable accessibilityRole="button" accessibilityLabel={say(`${post.replyCount} ${post.replyCount === 1 ? 'reply' : 'replies'}. Open the post`)} onPress={onOpen} android_ripple={{ color: c.brandWash, borderless: true, radius: 32 }} style={{ height: 48, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <MessageCircle size={20} color={c.inkMuted} /><Text variant="label" color="inkMuted">{post.replyCount}</Text>
          </Pressable>
        ) : null}
      </View>

      <Sheet visible={!!menu} onClose={() => setMenu(null)} title={menu === 'report' ? 'What is wrong with it?' : menu === 'block' ? 'Block this member?' : menu === 'delete' ? 'Delete this?' : 'This post'}>
        {menu === 'report' ? (
          <Group>{REASONS.map((r, i) => <LinkRow key={r} title={r} onPress={() => report(r)} last={i === REASONS.length - 1} />)}</Group>
        ) : menu === 'delete' ? (
          <View style={{ gap: 10 }}>
            <Text variant="body" color="inkMuted">It goes for everyone, with the replies under it. If someone reported it, our team keeps a copy.</Text>
            <Button label="Delete" variant="dangerSoft" onPress={remove} /><Button label="Cancel" variant="text" size="md" onPress={() => setMenu(null)} />
          </View>
        ) : menu === 'block' ? (
          <View style={{ gap: 10 }}>
            <Text variant="body" color="inkMuted">You will not see anything they post, even anonymously. They are not told.</Text>
            <Button label="Block" variant="dangerSoft" onPress={block} /><Button label="Cancel" variant="text" size="md" onPress={() => setMenu(null)} />
          </View>
        ) : (
          <Group><LinkRow icon={Flag} title="Report this post" onPress={() => setMenu('report')} /><LinkRow icon={UserX} title="Block this member" onPress={() => setMenu('block')} last /></Group>
        )}
      </Sheet>
    </Wrap>
  );
}
