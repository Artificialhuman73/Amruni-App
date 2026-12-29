import { useState } from 'react';
import { FlatList, Keyboard, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppBar, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Sheet } from '@/ui/Sheet';
import { Press } from '@/ui/Press';
import { IconButton } from '@/ui/IconButton';
import { EmptyState, Skeleton } from '@/ui/Feedback';
import { Eye, EyeOff, MessageCircle, Send } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { communityApi, type Held } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { PostCard } from '@/features/community/PostCard';
import { usePostActions } from '@/features/community/feed';
import { HeldBack } from '@/features/community/HeldBack';
import { holdFor } from '@/lib/kind';
import { IdentityWarning, useIdentityGuard } from '@/features/community/identity';
import { useTr } from '@/lib/i18n';
import { confirm, tap } from '@/lib/haptics';
import { motion } from '@/theme/tokens';
import { fam } from '@/theme/type';
import { useTheme } from '@/theme/ThemeProvider';

/** One post and what people said back. Any reply opens as a thread of its own. */
export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const tr = useTr();
  const { c } = useTheme();
  const snack = useSnackbar();
  const act = usePostActions();
  const who = useIdentityGuard();
  const q = useQuery({ queryKey: ['thread', id], queryFn: () => communityApi.post(id) });
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const [held, setHeld] = useState<Held | null>(null);
  const home = () => (router.canGoBack() ? router.back() : router.replace('/community'));

  const reply = async () => {
    const why = holdFor(text);
    if (why) { setHeld(why); return; }
    setBusy(true);
    try {
      const p = await communityApi.create({ type: 'text', text: text.trim(), tags: [], isAnonymous: anonymous, replyToId: id });
      if (p.published === false) { setHeld(p.heldFor ?? 'care'); return; }
      setText(''); Keyboard.dismiss(); confirm(); act.replied(id);
    } catch (e) { snack.show(apiError(e, 'Not sent yet. Your words are still here.')); } finally { setBusy(false); }
  };

  const post = q.data?.post;
  const replies = q.data?.replies ?? [];
  return (
    <Screen scroll={false} footer={post ? (
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, borderRadius: 24, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.borderStrong, paddingLeft: 16, paddingRight: 2 }}>
          <TextInput value={text} onChangeText={setText} multiline maxLength={1000} placeholder={tr('Write a kind reply')} placeholderTextColor={c.inkSubtle} accessibilityLabel={tr('Your reply')} selectionColor={c.brand}
            style={{ flex: 1, maxHeight: 132, minHeight: 48, paddingTop: 13, paddingBottom: 12, fontFamily: fam.sans, fontSize: 16, lineHeight: 22, color: c.ink }} />
          <IconButton icon={Send} size={20} label="Send reply" color={text.trim() ? c.brand : c.inkSubtle} disabled={!text.trim() || busy} onPress={() => void reply()} />
        </View>
        <Press accessibilityRole="switch" accessibilityState={{ checked: anonymous }} accessibilityLabel="Reply anonymously" onPress={() => { tap(); if (anonymous) who.guard(() => setAnonymous(false)); else setAnonymous(true); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, alignSelf: 'flex-start', paddingHorizontal: 8 }}>
          {anonymous ? <EyeOff size={16} color={c.inkMuted} /> : <Eye size={16} color={c.warningInk} />}
          <Text variant="bodySm" color={anonymous ? 'inkMuted' : 'warningInk'}>{anonymous ? 'Replying anonymously. Tap to use your name.' : 'Replying with your real name. Tap to hide it.'}</Text>
        </Press>
      </View>
    ) : undefined}>
      <AppBar title="Thread" onBack={home} />
      <FlatList
        data={replies} keyExtractor={(p) => p.id} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 20, flexGrow: 1 }}
        renderItem={({ item }) => <Animated.View entering={FadeInDown.duration(motion.slow)}><PostCard post={item} onOpen={() => router.push({ pathname: '/community/[id]', params: { id: item.id } })} /></Animated.View>}
        ListHeaderComponent={
          post ? (
            <View style={{ gap: 18, paddingTop: 4, paddingBottom: 2 }}>
              <PostCard post={post} full onRemoved={home} />
              {replies.length ? <Text variant="titleSm" accessibilityRole="header">{`${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}</Text> : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          q.isLoading ? <View style={{ gap: 14 }}><Skeleton h={190} r={20} /><Skeleton h={110} r={20} /></View>
            : q.isError ? <EmptyState icon={MessageCircle} title="This post isn't available" body="It may have been removed, or you may be offline." action="Back to Community" onAction={() => router.replace('/community')} />
              : <EmptyState icon={MessageCircle} title="No replies yet" body="A kind word goes a long way." />
        }
      />
      <Sheet visible={who.asking} onClose={who.cancel} title="You're about to post as yourself"><IdentityWarning onConfirm={who.confirm} onCancel={who.cancel} /></Sheet>
      <HeldBack why={held} onClose={() => setHeld(null)} />
    </Screen>
  );
}
