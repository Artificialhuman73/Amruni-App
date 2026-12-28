import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

/** Matches the server: about 3 MB of file, sent as a data URL. */
const MAX_BYTES = 3_000_000;
export type Picked = { data: string; name: string; mime: string };
export class PickError extends Error {}

const IMAGE = /^image\/(jpeg|jpg|png|webp|heic|heif)$/i;
const size = (b64: string) => Math.floor((b64.length * 3) / 4);

function fromAsset(r: ImagePicker.ImagePickerResult, max: number): Picked | null {
  const a = r.canceled ? null : r.assets[0];
  if (!a) return null;
  const mime = a.mimeType ?? 'image/jpeg';
  if (!IMAGE.test(mime)) throw new PickError('Choose a JPG or PNG photo.');
  if (!a.base64) throw new PickError('That photo could not be read. Try another.');
  if (size(a.base64) > max) throw new PickError(`That photo is too large. Keep it under ${max >= 1_000_000 ? `${Math.round(max / 1_000_000)} MB` : `${Math.round(max / 1000)} KB`}.`);
  return { data: `data:${mime};base64,${a.base64}`, name: a.fileName ?? 'Photo', mime };
}

/** Uses the system photo picker, which needs no storage permission. */
export async function pickPhoto(opts: { square?: boolean; quality?: number; max?: number } = {}): Promise<Picked | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', base64: true, quality: opts.quality ?? 0.5, allowsEditing: !!opts.square, aspect: opts.square ? [1, 1] : undefined });
  return fromAsset(r, opts.max ?? MAX_BYTES);
}
export async function takePhoto(): Promise<Picked | null> {
  const p = await ImagePicker.requestCameraPermissionsAsync();
  if (!p.granted) throw new PickError('Allow the camera in your phone settings to take a photo.');
  return fromAsset(await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 }), MAX_BYTES);
}
export async function pickPdf(): Promise<Picked | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
  const a = r.canceled ? null : r.assets[0];
  if (!a) return null;
  if ((a.size ?? 0) > MAX_BYTES) throw new PickError('That file is too large. Keep it under 3 MB.');
  const data = await new File(a.uri).base64();
  if (size(data) > MAX_BYTES) throw new PickError('That file is too large. Keep it under 3 MB.');
  return { data: `data:application/pdf;base64,${data}`, name: a.name, mime: 'application/pdf' };
}
