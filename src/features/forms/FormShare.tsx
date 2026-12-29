import { useState } from 'react';
import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/ui/Button';
import { Loading } from '@/ui/Feedback';
import { Section } from '@/ui/Page';
import { SwitchRow } from '@/ui/Rows';
import { Sheet } from '@/ui/Sheet';
import { Group } from '@/ui/Surface';
import { Text } from '@/ui/Text';
import { formById } from '@/data/caseHistory';
import { asChosen, flip, type FormEdits, type SharedForm } from '@/lib/formShare';
import { dayFrom, fmt } from '@/lib/dates';
import { intakeApi } from '@/services/endpoints';
import { AnswerList } from './Answers';

/** Which filled forms one doctor may read, and which answers in them. The server starts with the ones that fit the doctor. */
export function FormShare({ forms, edits, onChange }: { forms: SharedForm[]; edits: FormEdits; onChange: (e: FormEdits) => void }) {
  const [open, setOpen] = useState<SharedForm | null>(null);
  const known = forms.filter((f) => formById(f.formId));
  const full = useQuery({ queryKey: ['intake', open?.id], queryFn: () => intakeApi.get(open!.id, open!.formId), enabled: !!open });
  if (!known.length) return null;
  const now = open ? asChosen(open, edits) : null;
  return (
    <Section title="Your health forms">
      <Text variant="body" color="inkMuted">The ones that fit this doctor are on. Switch off a form, or single answers, to keep them private.</Text>
      <Group>
        {known.map((f, i) => {
          const x = asChosen(f, edits); const n = x.hidden.length;
          return (
            <View key={f.id}>
              <SwitchRow title={formById(f.formId)!.label} desc={`Filled ${fmt(dayFrom(f.submittedAt ?? ''), { day: 'numeric', month: 'short', year: 'numeric' })}`} value={x.shown} onChange={(shown) => onChange({ ...edits, [f.id]: { ...x, shown } })} last={x.shown || i === known.length - 1} />
              {x.shown ? <View style={{ alignItems: 'flex-start', marginLeft: -20, paddingBottom: 8 }}><Button label={n === 1 ? '1 answer kept private' : n ? `${n} answers kept private` : 'Choose answers'} variant="text" size="sm" onPress={() => setOpen(f)} /></View> : null}
            </View>
          );
        })}
      </Group>
      <Sheet visible={!!open} onClose={() => setOpen(null)} title="What may this doctor read?" footer={<Button label="Done" onPress={() => setOpen(null)} />}>
        <View style={{ gap: 20 }}>
          <Text variant="body" color="inkMuted">Untick anything you want to keep private. The doctor is told that something was left out, not what.</Text>
          {full.isLoading ? <Loading /> : open && now && full.data ? <AnswerList formId={open.formId} answers={full.data.answers} hidden={now.hidden} onFlip={(id) => onChange({ ...edits, [open.id]: { ...now, hidden: flip(now.hidden, id) } })} />
            : <Text variant="body">These answers couldn't load. Check your connection and try again.</Text>}
        </View>
      </Sheet>
    </Section>
  );
}
