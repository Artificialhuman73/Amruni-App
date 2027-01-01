/**
 * Numbers are stored the way the server wants them: ten bare digits for India,
 * +country digits for everywhere else. Everything shown or dialled goes
 * through here so no screen assumes +91.
 */
export type Country = { code: string; name: string; dial: string; min: number; max: number; example: string };
export const COUNTRIES: Country[] = [
  { code: 'IN', name: 'India', dial: '91', min: 10, max: 10, example: '98765 43210' },
  { code: 'US', name: 'United States', dial: '1', min: 10, max: 10, example: '415 555 0123' },
  { code: 'GB', name: 'United Kingdom', dial: '44', min: 10, max: 10, example: '7911 123456' },
  { code: 'AE', name: 'United Arab Emirates', dial: '971', min: 9, max: 9, example: '50 123 4567' },
  { code: 'AU', name: 'Australia', dial: '61', min: 9, max: 9, example: '412 345 678' },
  { code: 'CA', name: 'Canada', dial: '1', min: 10, max: 10, example: '416 555 0123' },
  { code: 'SG', name: 'Singapore', dial: '65', min: 8, max: 8, example: '8123 4567' },
];

/** National digits only: drops spaces, a leading 0, and a pasted country code. */
export function national(input: string, c: Country): string {
  let d = input.replace(/\D/g, '');
  if (d.length > c.max && d.startsWith(c.dial)) d = d.slice(c.dial.length);
  if (d.length > c.max && d.startsWith('0')) d = d.replace(/^0+/, '');
  return d.slice(0, c.max);
}
export const isValidNational = (d: string, c: Country) => d.length >= c.min && d.length <= c.max && (c.code !== 'IN' || /^[6-9]/.test(d)) && (c.code !== 'GB' || d.startsWith('7'));
export const toServerPhone = (d: string, c: Country) => (c.code === 'IN' ? d : `+${c.dial}${d}`);

export const isIndian = (p: string) => /^[6-9]\d{9}$/.test(p.replace(/\D/g, '')) && !p.trim().startsWith('+');
/** +digits, for tel:, sms: and wa.me. Emergency short codes pass through. */
export function e164(p: string): string {
  const d = p.replace(/\D/g, '');
  if (p.trim().startsWith('+')) return `+${d}`;
  if (d.length === 10) return `+91${d}`;
  if (d.length === 12 && d.startsWith('91')) return `+${d}`;
  return d;
}
export const waLink = (p: string, text?: string) => `https://wa.me/${e164(p).replace('+', '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export function prettyPhone(p: string): string {
  const e = e164(p);
  const c = COUNTRIES.find((x) => e.startsWith(`+${x.dial}`) && e.length - 1 - x.dial.length === x.max);
  if (!c) return p;
  // Spaced the way that country writes it, taken from its example.
  let at = 1 + c.dial.length;
  return [`+${c.dial}`, ...c.example.split(' ').map((g) => e.slice(at, (at += g.length)))].join(' ');
}
export function maskPhone(p: string): string {
  const e = e164(p);
  if (!e.startsWith('+') || e.length < 9) return p;
  const c = COUNTRIES.find((x) => e.startsWith(`+${x.dial}`));
  return `+${c?.dial ?? ''} •••• ${e.slice(-4)}`;
}
/** A contact's number typed freely: Indian by default, any country with +. */
export const isDialable = (p: string) => (p.trim().startsWith('+') ? /^\+\d{8,15}$/.test(e164(p)) : isIndian(p));

/** Seed numbers are test logins, never WhatsApp destinations. */
export function chatNumber(doctor?: { phone?: string | null; name?: string } | null) {
  const override = /samadhana/i.test(doctor?.name ?? '') ? process.env.EXPO_PUBLIC_SAMADHANA_WHATSAPP : undefined;
  const number = e164(override?.trim() || doctor?.phone || '');
  if (!isDialable(number) || /^\+9198765432(?:1\d|2[0-7])$/.test(number)) return null;
  return number;
}
