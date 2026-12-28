import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]!);
export const table = (rows: [string, unknown][]) => `<table>${rows.filter(([, v]) => v !== '' && v != null).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>`;
export const para = (s: string) => `<p>${esc(s)}</p>`;

/** A plain A4 page, handed to the share sheet and then removed from the phone. `body` must already be escaped. */
export async function sharePdf(title: string, body: string) {
  const html = `<html><head><meta charset="utf-8"><style>@page{margin:22mm}body{font-family:sans-serif;color:#2A1420;font-size:12pt;line-height:1.5}h1{font-size:20pt;margin:18pt 0 8pt}h2{font-size:13pt;margin:18pt 0 6pt}table{width:100%;border-collapse:collapse}td{padding:7pt 0;border-bottom:1px solid #E7D9DE;vertical-align:top}td+td{text-align:right;font-weight:600;padding-left:16pt}p{margin:8pt 0}.b{font-weight:700;color:#A42A5E;font-size:14pt}</style></head><body><div class="b">Amruni Wellness</div>${body}</body></html>`;
  const { uri } = await Print.printToFileAsync({ html });
  const from = new File(uri);
  const to = new File(from.parentDirectory, `${title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60)}.pdf`);
  if (to.exists) to.delete();
  await from.move(to);
  try { await Sharing.shareAsync(to.uri, { mimeType: 'application/pdf', dialogTitle: title }); }
  finally { setTimeout(() => { try { if (to.exists) to.delete(); } catch { /* already gone */ } }, 120_000); }
}
