import { View } from 'react-native';
import { Checkbox } from '@/ui/Controls';
import { Section } from '@/ui/Page';
import { Press } from '@/ui/Press';
import { Card } from '@/ui/Surface';
import { Text } from '@/ui/Text';
import { answered, formById, showAnswer, type Answers, type FieldDef } from '@/data/caseHistory';
import { tap } from '@/lib/haptics';
import { useSpoken } from '@/lib/i18n';
import { fmt } from '@/lib/dates';

/** An answer in words. */
export const say = (f: FieldDef, v: unknown): string => {
  if (f.kind === 'date') return fmt(String(v), { day: 'numeric', month: 'long', year: 'numeric' });
  if (f.kind === 'dates') return (v as string[]).map((d) => fmt(d)).join(', ');
  if (f.kind === 'files') return `${(v as unknown[]).length} added`;
  return f.unit ? `${showAnswer(v)} ${f.unit}` : showAnswer(v);
};

/** A filled form, read back part by part. With `hidden`, each answer can be ticked off for one doctor. */
export function AnswerList({ formId, answers, hidden, onFlip }: { formId: string; answers: Answers; hidden?: string[]; onFlip?: (fieldId: string) => void }) {
  const spoken = useSpoken();
  const parts = (formById(formId)?.sections ?? []).map((s) => ({ s, got: s.fields.filter((f) => answered(answers[f.id])) })).filter((x) => x.got.length);
  return (
    <>
      {parts.map(({ s, got }) => (
        <Section key={s.id} title={s.title}>
          <Card padded={16}>
            <View style={{ gap: 14 }}>
              {got.map((f) => {
                const own = f.kind === 'text' || f.kind === 'long';
                const words = <View style={{ flex: 1 }}><Text variant="bodySm" color="inkMuted">{f.label}</Text><Text variant="body" asIs={own}>{say(f, answers[f.id])}</Text></View>;
                if (!onFlip) return <View key={f.id} style={{ flexDirection: 'row' }}>{words}</View>;
                const on = !hidden?.includes(f.id);
                return (
                  <Press key={f.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${spoken(f.label)}. ${own ? say(f, answers[f.id]) : spoken(say(f, answers[f.id]))}`}
                    onPress={() => { tap(); onFlip(f.id); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Checkbox checked={on} />{words}
                  </Press>
                );
              })}
            </View>
          </Card>
        </Section>
      ))}
    </>
  );
}
