import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Hands a saved document to the phone's viewer or share sheet, then removes the plain copy it had to make. */
export async function openDataUrl(dataUrl: string, title: string) {
  const m = /^data:([^;,]+);base64,([\s\S]+)$/.exec(dataUrl);
  if (!m) throw new Error('unreadable');
  const ext = m[1] === 'application/pdf' ? 'pdf' : m[1].includes('png') ? 'png' : 'jpg';
  const file = new File(Paths.cache, `${title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) || 'document'}.${ext}`);
  if (file.exists) file.delete();
  file.create();
  file.write(m[2], { encoding: 'base64' });
  try { await Sharing.shareAsync(file.uri, { mimeType: m[1], dialogTitle: title }); }
  finally { setTimeout(() => { try { if (file.exists) file.delete(); } catch { /* already gone */ } }, 120_000); }
}
