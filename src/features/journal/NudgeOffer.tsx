import { View } from 'react-native';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Surface';
import { useSnackbar } from '@/ui/Snackbar';
import { Text } from '@/ui/Text';
import { askForReminders } from '@/lib/reminders';
import { useDay } from '@/lib/useDay';
import { useApp } from '@/store/app';

/** Offered once, after the first entry. Any answer is the last time it is asked here. */
export function NudgeOffer() {
  const snack = useSnackbar();
  const today = useDay();
  const nudge = useApp((s) => s.prefs.nudge);
  const patchPrefs = useApp((s) => s.patchPrefs);
  if (nudge) return null;
  const yes = async () => {
    const ok = await askForReminders();
    patchPrefs({ nudge: { pace: ok ? 'few' : 'off', at: '20:30', since: today } });
    snack.show(ok ? 'Done. Change it any time in Settings, under Notifications.' : 'Notifications are off for Amruni in your phone settings.');
  };
  return (
    <Card padded={16}>
      <Text variant="titleSm">Want a little nudge now and then?</Text>
      <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>Three evenings a week, one playful line. Never on a day you have already written, and if you go quiet, so do we.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <Button label="Yes, nudge me" size="md" onPress={() => void yes()} />
        <Button label="No thanks" variant="text" size="md" onPress={() => patchPrefs({ nudge: { pace: 'off', at: '20:30', since: today } })} />
      </View>
    </Card>
  );
}
