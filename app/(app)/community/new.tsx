import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLocalSearchParams, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Chip, Field, Segmented } from '@/ui/Controls';
import { Group } from '@/ui/Surface';
import { SwitchRow } from '@/ui/Rows';
import { IconButton } from '@/ui/IconButton';
import { Plus, X } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { communityApi, type Held } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { useCommunityTags } from '@/features/queries';
import { usePostActions } from '@/features/community/feed';
import { HeldBack } from '@/features/community/HeldBack';
import { holdFor } from '@/lib/kind';
import { IdentityWarning, useIdentityGuard } from '@/features/community/identity';
import { useWho } from '@/lib/who';
import { tagLabel, tagsFor } from '@/features/community/tags';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTr } from '@/lib/i18n';
import { confirm } from '@/lib/haptics';
import { fam } from '@/theme/type';
import { useTheme } from '@/theme/ThemeProvider';

const MAX = 1000;

export default function NewPost() {
  const { tag } = useLocalSearchParams<{ tag?: string }>();
  const router = useRouter();
  const nav = useNavigation();
  const tr = useTr();
  const { c } = useTheme();
  const snack = useSnackbar();
  const act = usePostActions();
  const all = useCommunityTags();
  const id = useIdentityGuard();
  const { cycles } = useWho();
  const [type, setType] = useState<'text' | 'poll'>('text');
  const [text, setText] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [tags, setTags] = useState<string[]>(tag ? [tag] : []);
  const [anonymous, setAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const [held, setHeld] = useState<Held | null>(null);
  const [guard, setGuard] = useState(true);
  const [leave, setLeave] = useState<(() => void) | null>(null);

  const filled = options.map((o) => o.trim()).filter(Boolean);
  const twice = new Set(filled.map((o) => o.toLowerCase())).size < filled.length;
  const ready = !!text.trim() && (type === 'text' || (filled.length >= 2 && !twice));
  usePreventRemove(guard && !!text.trim() && !busy, ({ data }) => setLeave(() => () => { setGuard(false); requestAnimationFrame(() => nav.dispatch(data.action)); }));

  const post = async () => {
    const why = holdFor(text, ...(type === 'poll' ? filled : []));
    if (why) { setHeld(why); return; }
    setBusy(true);
    try {
      const p = await communityApi.create({ type, text: text.trim(), tags, pollOptions: type === 'poll' ? filled : [], isAnonymous: anonymous, replyToId: null });
      if (p.published === false) { setBusy(false); setHeld(p.heldFor ?? 'care'); return; }
      confirm(); setGuard(false); void act.refresh();
      snack.show('Your post is up.');
      // Someone who went back while it was being sent is already where they want to be.
      requestAnimationFrame(() => { if (nav.isFocused()) router.back(); });
    } catch (e) { snack.show(apiError(e, 'Not posted yet. Your words are still here.')); setBusy(false); }
  };

  return (
    <Page title="Share something" footer={<Button label="Post" loading={busy} disabled={!ready} onPress={() => void post()} />}>
      <Segmented label="Kind of post" value={type} onChange={setType} options={[{ id: 'text', label: 'Post' }, { id: 'poll', label: 'Poll' }]} />
      <View>
        <TextInput
          value={text} onChangeText={setText} multiline autoFocus maxLength={MAX} textAlignVertical="top" scrollEnabled={false} selectionColor={c.brand}
          accessibilityLabel={tr(type === 'poll' ? 'Your question' : "What's on your mind?")} placeholder={tr(type === 'poll' ? 'Ask your question' : "What's on your mind?")} placeholderTextColor={c.inkSubtle}
          style={{ fontFamily: fam.sans, fontSize: 18, lineHeight: 27, color: c.ink, minHeight: type === 'poll' ? 72 : 132, padding: 0 }}
        />
        {text.length > MAX - 200 ? <Text variant="bodySm" color={text.length >= MAX ? 'alert' : 'inkMuted'} align="right">{`${MAX - text.length} left`}</Text> : null}
      </View>
      {type === 'poll' ? (
        <View style={{ gap: 10 }}>
          {options.map((o, i) => (
            <Animated.View key={i} entering={i > 1 ? FadeInDown.duration(220) : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ flex: 1 }}><Field value={o} maxLength={80} placeholder={`Option ${i + 1}`} accessibilityLabel={`Option ${i + 1}`} onChangeText={(v) => setOptions(options.map((x, k) => (k === i ? v : x)))} /></View>
              {options.length > 2 ? <IconButton icon={X} size={18} color={c.inkMuted} label={`Remove option ${i + 1}`} onPress={() => setOptions(options.filter((_, k) => k !== i))} /> : null}
            </Animated.View>
          ))}
          {twice ? <Text variant="bodySm" color="alert">Two options are the same.</Text> : null}
          {options.length < 4 ? <Button label="Add an option" icon={Plus} variant="text" size="sm" style={{ alignSelf: 'flex-start', marginLeft: -12 }} onPress={() => setOptions([...options, ''])} /> : null}
        </View>
      ) : null}
      {all.data?.length ? (
        <Section title="Where it belongs">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {tagsFor(all.data, cycles).map((t) => <Chip key={t.id} role="checkbox" label={tagLabel(t.id, t.label)} selected={tags.includes(t.id)} onPress={() => setTags(tags.includes(t.id) ? tags.filter((x) => x !== t.id) : [...tags, t.id])} />)}
          </View>
        </Section>
      ) : null}
      <Group><SwitchRow title="Post anonymously" desc={anonymous ? 'Your name is hidden' : 'Your real name shows'} value={anonymous} onChange={(v) => (v ? setAnonymous(true) : id.guard(() => setAnonymous(false)))} last /></Group>
      <Text variant="bodySm" color="inkMuted">Be kind, and leave out names and phone numbers. Advice here is from members, not doctors.</Text>

      <Sheet visible={id.asking} onClose={id.cancel} title="You're about to post as yourself"><IdentityWarning onConfirm={id.confirm} onCancel={id.cancel} /></Sheet>
      <HeldBack why={held} onClose={() => setHeld(null)} />
      <Sheet visible={!!leave} onClose={() => setLeave(null)} title="Leave without posting?">
        <View style={{ gap: 10 }}><Text variant="body" color="inkMuted">What you wrote will be lost.</Text><Button label="Keep writing" onPress={() => setLeave(null)} /><Button label="Leave" variant="outlined" size="md" onPress={() => leave?.()} /></View>
      </Sheet>
    </Page>
  );
}
