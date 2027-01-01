import { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Sheet } from '@/ui/Sheet';
import { Field, Chip } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { useSnackbar } from '@/ui/Snackbar';
import { sosApi } from '@/services/endpoints';
import { e164, isDialable } from '@/lib/phone';
import { apiError } from '@/services/http';
import { qk } from '@/features/queries';
import { confirm } from '@/lib/haptics';

const RELATIONS = ['Wife', 'Husband', 'Partner', 'Mother', 'Father', 'Sister', 'Brother', 'Friend', 'Other'];

/** Adds a person her SOS alert reaches. Indian mobile numbers only, 10 digits. */
export function ContactSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const full = e164(phone);
  const digits = full.startsWith('+91') ? full.slice(3) : full;
  const valid = name.trim().length >= 2 && isDialable(full.startsWith('+91') ? digits : phone);

  const save = async () => {
    setBusy(true);
    try {
      const added = await sosApi.addContact({ name: name.trim(), phone: digits, relation });
      confirm();
      await qc.invalidateQueries({ queryKey: qk.sosContacts });
      snack.show(added.pending ? 'Contact added on this phone. Waiting to sync.' : `${name.trim()} will get your alerts.`);
      setName(''); setPhone(''); setRelation(null);
      onClose();
    } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Add an emergency contact">
      <View style={{ gap: 14, marginTop: 8 }}>
        <Text variant="bodySm" color="inkMuted">They get an SMS with your location and medical details when you send an alert.</Text>
        <Field label="Name" value={name} onChangeText={setName} autoCapitalize="words" hint={name.trim().length < 2 ? 'Enter a name of at least two letters.' : undefined} placeholder="e.g. Rahul" />
        <Field label="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="98765 43210" hint="Outside India? Start with + and the country code." maxLength={18} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {RELATIONS.map((r) => <Chip key={r} label={r} selected={relation === r} onPress={() => setRelation(relation === r ? null : r)} />)}
        </View>
        <Button label="Add contact" onPress={save} loading={busy} disabled={!valid} />
      </View>
    </Sheet>
  );
}
