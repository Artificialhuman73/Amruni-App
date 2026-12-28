import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Text } from '@/ui/Text';
import { Chip, Field } from '@/ui/Controls';
import { Card } from '@/ui/Surface';
import { ChevronDown, ChevronUp, Search, X } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { ALL_CONDITIONS, conditionApplies, conditionLabel, groupsFor, searchConditions } from '@/data/conditions';
import { tap } from '@/lib/haptics';

/**
 * Conditions she already lives with. Search first ("thyroid", "sugar", "BP"
 * find the right entry), common ones one tap away, everything else in
 * collapsible groups. Selected conditions stay visible at the top so she can
 * always see and undo what she has chosen.
 */
export function ConditionPicker({ value, onChange, cycles }: { value: string[]; onChange: (v: string[]) => void; cycles: boolean }) {
  const { c } = useTheme();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const results = useMemo(() => searchConditions(q)?.filter((x) => conditionApplies(x.id, cycles)) ?? null, [q, cycles]);
  const common = useMemo(() => ALL_CONDITIONS.filter((x) => x.common && conditionApplies(x.id, cycles)), [cycles]);
  const groups = useMemo(() => groupsFor(cycles), [cycles]);
  const toggle = (id: string) => { tap(); onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]); };

  return (
    <View style={{ gap: 14 }}>
      <Field
        value={q}
        onChangeText={setQ}
        placeholder="Search: try “thyroid”, “sugar”, “BP”"
        accessibilityLabel="Search conditions"
        prefix={<Search size={18} color={c.inkSubtle} />}
        suffix={q ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQ('')} hitSlop={12}><X size={18} color={c.inkSubtle} /></Pressable> : undefined}
        returnKeyType="search"
      />

      {value.length ? (
        <View style={{ gap: 8 }}>
          <Text variant="overline" color="inkSubtle">Your conditions</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {value.map((id) => <Chip key={id} label={conditionLabel(id)} selected onPress={() => toggle(id)} icon={X} />)}
          </View>
        </View>
      ) : null}

      {results ? (
        results.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {results.map((r) => <Chip key={r.id} role="checkbox" label={r.label} selected={value.includes(r.id)} onPress={() => toggle(r.id)} />)}
          </View>
        ) : <Text variant="body" color="inkMuted">Nothing matches “{q}”. You can add it in your health record later.</Text>
      ) : (
        <>
          <View style={{ gap: 8 }}>
            <Text variant="overline" color="inkSubtle">Common</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {common.map((r) => <Chip key={r.id} role="checkbox" label={r.label} selected={value.includes(r.id)} onPress={() => toggle(r.id)} />)}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            {groups.map((g) => {
              const isOpen = open === g.id;
              const n = g.items.filter((i) => value.includes(i.id)).length;
              return (
                <Animated.View key={g.id} layout={LinearTransition.duration(220)}>
                  <Card padded={false}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${g.label}${n ? `, ${n} chosen` : ''}`}
                      accessibilityState={{ expanded: isOpen }}
                      onPress={() => { tap(); setOpen(isOpen ? null : g.id); }}
                      android_ripple={{ color: c.brandWash }}
                      style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 }}
                    >
                      <Text variant="body" weight="bold" style={{ flex: 1 }}>{g.label}</Text>
                      {n ? <Text variant="labelSm" weight="bold" color="brand">{n} chosen</Text> : null}
                      {isOpen ? <ChevronUp size={18} color={c.inkSubtle} /> : <ChevronDown size={18} color={c.inkSubtle} />}
                    </Pressable>
                    {isOpen ? (
                      <Animated.View entering={FadeIn.duration(180)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 14 }}>
                        {g.items.map((r) => <Chip key={r.id} role="checkbox" label={r.label} selected={value.includes(r.id)} onPress={() => toggle(r.id)} />)}
                      </Animated.View>
                    ) : null}
                  </Card>
                </Animated.View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}
