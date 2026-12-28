import { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { Chip, Field } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { Camera, FileText, ImageIcon } from '@/ui/icons';
import { ProgressBar } from '@/ui/Feedback';
import { useSnackbar } from '@/ui/Snackbar';
import { DOC_KINDS } from '@/data/history';
import { historyApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { qk } from '@/features/queries';
import { PickError, pickPdf, pickPhoto, takePhoto, type Picked } from '@/lib/pickFile';
import { confirm } from '@/lib/haptics';

/** Choose the file first, then name it: nobody should type a title for a photo that turns out too large. */
export function AddDocument({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [file, setFile] = useState<Picked | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('prescription');
  const [busy, setBusy] = useState(false);
  const [part, setPart] = useState(0);
  const done = () => { setFile(null); setTitle(''); setKind('prescription'); onClose(); };
  const choose = (fn: () => Promise<Picked | null>) => async () => {
    try { const f = await fn(); if (f) { setFile(f); if (f.mime === 'application/pdf') setTitle(f.name.replace(/\.pdf$/i, '').slice(0, 80)); } }
    catch (e) { snack.show(e instanceof PickError ? e.message : 'That file could not be opened.'); }
  };
  const save = async () => {
    setBusy(true); setPart(0);
    try { await historyApi.uploadDocument({ title: title.trim(), kind, data: file!.data }, setPart); await qc.invalidateQueries({ queryKey: qk.history }); confirm(); snack.show('Added to your record.'); done(); }
    catch (e) { snack.show(apiError(e, 'That did not upload. Your file is still selected.')); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={done} title={file ? 'Name this document' : 'Add a document'} footer={file ? <Button label="Save to my record" onPress={save} loading={busy} disabled={title.trim().length < 2} /> : undefined}>
      {!file ? (
        <View style={{ gap: 10 }}>
          <Text variant="body" color="inkMuted">A clear photo or a PDF, up to 3 MB. Only you see it until you share it.</Text>
          <Button label="Take a photo" icon={Camera} variant="tonal" size="md" onPress={choose(takePhoto)} />
          <Button label="Choose a photo" icon={ImageIcon} variant="outlined" size="md" onPress={choose(() => pickPhoto())} />
          <Button label="Choose a PDF" icon={FileText} variant="outlined" size="md" onPress={choose(pickPdf)} />
        </View>
      ) : (
        <View style={{ gap: 16 }}>
          <Field label="Name" value={title} onChangeText={setTitle} placeholder="Blood test, December" maxLength={120} autoFocus={!title} />
          <View style={{ gap: 8 }}>
            <Text variant="label" weight="bold">What is it?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{DOC_KINDS.map((k) => <Chip key={k.id} label={k.one} selected={kind === k.id} onPress={() => setKind(k.id)} />)}</View>
          </View>
          {busy ? <View style={{ gap: 6 }}><View style={{ flexDirection: 'row' }}><ProgressBar value={part} /></View><Text variant="bodySm" color="inkMuted">{part < 1 ? `Sending, ${Math.round(part * 100)}%` : 'Almost there'}</Text></View>
            : <Button label="Choose a different file" variant="text" size="sm" onPress={() => setFile(null)} />}
        </View>
      )}
    </Sheet>
  );
}
