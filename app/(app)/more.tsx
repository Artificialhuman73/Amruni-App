import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { LinkRow } from '@/ui/Rows';
import { FOCUS } from '@/data/focus';
import { useWho } from '@/lib/who';
import { Baby, BookOpen, Flower2, HandHeart, Leaf, MapPin, Package, Pill, Sprout, Star } from '@/ui/icons';

/** Everything that is good to have but not needed every day, so Home can stay short. */
export default function More() {
  const router = useRouter();
  const { cycles } = useWho();
  return (
    <Page title="More from Amruni" gap={26}>
      {cycles ? (
        <Section title="Two times in life that need more care">
          <Group>{FOCUS.map((f, i) => <LinkRow key={f.id} icon={f.id === 'postnatal' ? Baby : Flower2} tone={f.id === 'postnatal' ? 'brand' : 'mauve'} title={f.title} value={f.card} onPress={() => router.push({ pathname: '/focus/[id]', params: { id: f.id } })} last={i === FOCUS.length - 1} />)}</Group>
        </Section>
      ) : null}
      <Section title="Feel better">
        <Group>
          <LinkRow icon={Sprout} tone="success" title="Programs" value="A few minutes a day" onPress={() => router.push('/programs')} />
          <LinkRow icon={Leaf} tone="success" title="Yoga and reiki" onPress={() => router.push('/therapies')} />
          <LinkRow icon={BookOpen} tone="sky" title="Learn" value="Short reading in plain words" onPress={() => router.push('/learn')} />
          <LinkRow icon={Pill} tone="mauve" title="Medicines" onPress={() => router.push('/medicines')} last />
        </Group>
      </Section>
      <Section title="With others">
        <Group>
          <LinkRow icon={HandHeart} tone="mauve" title="Community" value="Anonymous by default" onPress={() => router.push('/community')} />
          <LinkRow icon={MapPin} tone="warning" title="Health camps" value="Check-ups near you" onPress={() => router.push('/camps')} last />
        </Group>
      </Section>
      <Section title="Shop and plans">
        <Group>
          <LinkRow icon={Package} tone="brand" title="Store" value="Care kits, delivered" onPress={() => router.push('/store')} />
          <LinkRow icon={Star} tone="mauve" title="Harmony plans" value="Programs and extras in one price" onPress={() => router.push('/plans')} last />
        </Group>
      </Section>
    </Page>
  );
}
