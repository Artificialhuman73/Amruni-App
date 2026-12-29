import * as Location from 'expo-location';
import { readJSON, writeJSON } from '@/lib/storage';
import type { Weather } from '@/services/endpoints';
import { kindOf, lightAt } from './sky';

/**
 * The sky an entry was written under. It needs a rough location. With permission
 * already given it is looked up from the first word she writes; opening the page sends
 * nothing. The question comes up by itself once, on the second step, beside the weather.
 * It can be removed, turned off in Settings, and an entry always saves without it.
 *
 * Open-Meteo has no key and no account, and is sent no identifier. The position is
 * rounded to about a kilometre before it leaves the phone.
 */
const KEY = 'amruni_last_weather';
/** Only for when the service cannot be reached. Older than this, the sky has moved on. */
const FRESH = 45 * 60_000;

const last = async (): Promise<Weather | null> => {
  const w = await readJSON<Weather | null>(KEY, null);
  return w?.capturedAt && Date.now() - new Date(w.capturedAt).getTime() < FRESH ? w : null;
};
const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

async function read(): Promise<Weather | null> {
  try {
    const pos = (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 })) ?? (await within(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low, mayShowUserSettingsDialog: false }), 8000).catch(() => Location.getLastKnownPositionAsync({ maxAge: 3 * 3_600_000 })));
    if (!pos) return last();
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${pos.coords.latitude.toFixed(2)}&longitude=${pos.coords.longitude.toFixed(2)}&current=temperature_2m,weather_code,is_day&daily=sunrise,sunset&forecast_days=1&timezone=auto`;
    const res = await within(fetch(url), 8000);
    if (!res.ok) return last();
    const { current: cur, daily } = (await res.json()) as { current?: { time?: string; weather_code?: number; temperature_2m?: number; is_day?: number }; daily?: { sunrise?: string[]; sunset?: string[] } };
    if (typeof cur?.weather_code !== 'number') return last();
    const code = cur.weather_code;
    const k = kindOf(code);
    if (!k) return last();
    const w: Weather = { code, id: k.id, label: k.label, mood: k.mood, isDay: cur.is_day !== 0, light: lightAt(cur.time, daily?.sunrise?.[0], daily?.sunset?.[0], cur.is_day !== 0), tempC: typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null, capturedAt: new Date().toISOString() };
    void writeJSON(KEY, w);
    return w;
  } catch { return last(); }
}

/**
 * By itself, while she writes. Never raises the location question unless `ask` is set, and never
 * after a no: then the button on the page is the only way.
 */
export async function autoWeather(ask: boolean): Promise<Weather | null> {
  try {
    let p = await Location.getForegroundPermissionsAsync();
    if (p.status === Location.PermissionStatus.UNDETERMINED && ask) p = await Location.requestForegroundPermissionsAsync();
    return p.granted ? await read() : null;
  } catch { return null; }
}

/** On a tap, so it may ask, and says why when it cannot. */
export async function askWeather(): Promise<{ weather: Weather } | { why: string }> {
  try {
    const p = await Location.requestForegroundPermissionsAsync();
    if (!p.granted) return { why: p.canAskAgain ? 'No weather added.' : 'Location is off for Amruni. You can turn it on in your phone settings.' };
    const w = await read();
    return w ? { weather: w } : { why: 'Could not reach the weather. Your entry is unaffected.' };
  } catch { return { why: 'Could not reach the weather. Your entry is unaffected.' }; }
}
export const weatherLine = (w?: Weather | null) => (w ? [w.label, w.tempC != null ? `${w.tempC}°` : null].filter(Boolean).join(' · ') : '');
