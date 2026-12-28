import { Press } from '@/ui/Press';
import { View } from 'react-native';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Checkbox, Radio, Switch } from '@/ui/Controls';
import { useTheme } from '@/theme/ThemeProvider';
import { HISTORY_CATEGORIES, SHARE_MODES, countsFor, type History, type ShareMode } from '@/data/history';
import type { ShareChoice } from '@/services/endpoints';
import { tap } from '@/lib/haptics';

/**
 * What the doctor will see (SRS FR-013): her choice, spelled out before
 * anything is shared. All of it, only what she picks, or nothing. The doctor
 * can later ask for more; she then approves or keeps it private.
 */
export function ShareChooser({ value, onChange, history, doctorName }: { value: ShareChoice; onChange: (v: ShareChoice) => void; history?: History | null; doctorName: string }) {
  const { c } = useTheme();
  const counts = countsFor(history);
  const sub: Record<ShareMode, string> = {
    all: 'Conditions, allergies, medicines, history and documents',
    selected: 'Pick sections and documents',
    none: `${doctorName} can ask for more during the consultation`,
  };
  const cats = value.categories ?? [];
  const docs = value.documentIds ?? [];
  const toggleCat = (id: string) => { tap(); onChange({ ...value, categories: cats.includes(id) ? cats.filter((x) => x !== id) : [...cats, id] }); };
  const toggleDoc = (id: number | string) => { tap(); onChange({ ...value, documentIds: docs.includes(id) ? docs.filter((x) => x !== id) : [...docs, id] }); };

  return (
    <View style={{ gap: 8 }}>
      {(['all', 'selected', 'none'] as ShareMode[]).map((m) => {
        const on = value.mode === m;
        return (
          <Press key={m} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${SHARE_MODES[m].label}. ${sub[m]}`}
            onPress={() => { tap(); onChange({ mode: m, categories: m === 'selected' ? cats : [], documentIds: m === 'selected' ? docs : [] }); }}
            style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: on ? c.brand : c.borderStrong, backgroundColor: on ? c.brandSoft : c.surface }}>
            <View style={{ marginTop: 1 }}><Radio selected={on} /></View>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="bold" color={on ? 'onBrandSoft' : 'ink'}>{SHARE_MODES[m].label}</Text>
              <Text variant="bodySm" color={on ? 'onBrandSoft' : 'inkSubtle'}>{sub[m]}</Text>
            </View>
          </Press>
        );
      })}

      {value.mode === 'selected' ? (
        <Card padded={false} style={{ paddingHorizontal: 14 }}>
          {HISTORY_CATEGORIES.map((cat, i) => {
            const n = counts[cat.id] ?? 0;
            return (
              <Press key={cat.id} accessibilityRole="checkbox" accessibilityState={{ checked: cats.includes(cat.id) }} onPress={() => toggleCat(cat.id)}
                style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i === HISTORY_CATEGORIES.length - 1 ? 0 : 1, borderBottomColor: c.divider }}>
                <Checkbox checked={cats.includes(cat.id)} />
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="semi">{cat.patient}</Text>
                  <Text variant="labelSm" weight="regular" color="inkSubtle">{n ? `${n} saved` : cat.hint}</Text>
                </View>
              </Press>
            );
          })}
        </Card>
      ) : null}

      {value.mode === 'selected' && history?.documents?.length ? (
        <View style={{ gap: 6 }}>
          <Text variant="overline" color="inkSubtle">Or share single documents</Text>
          <Card padded={false} style={{ paddingHorizontal: 14 }}>
            {history.documents.map((d, i) => (
              <View key={d.id} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i === history.documents!.length - 1 ? 0 : 1, borderBottomColor: c.divider }}>
                <Text variant="body" weight="semi" style={{ flex: 1 }} numberOfLines={1}>{d.title}</Text>
                <Switch label={`Share ${d.title}`} value={docs.includes(d.id)} onChange={() => toggleDoc(d.id)} />
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      {value.mode !== 'none' ? (
        <Text variant="bodySm" color="inkSubtle">Later, a doctor may ask for more. You will get a request on Home to approve or keep private.</Text>
      ) : null}
    </View>
  );
}
