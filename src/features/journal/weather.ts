import * as Location from 'expo-location';
import { readJSON, writeJSON } from '@/lib/storage';
import type { Weather } from '@/services/endpoints';

/**
 * The sky an entry was written under. It needs a rough location, and a private
 * journal is the last place to spring a permission prompt, so nothing is asked
 * for silently: with permission already given it is added by itself, otherwise
 * the page offers it. An entry always saves without it.
 *
 * Open-Meteo has no key and no account, and is sent no identifier. The position is
 * rounded to about a kilometre before it leaves the phone.
 */
const CONDITIONS: { max: number; id: string; label: string; mood: Weather['mood'] }[] = [
  { max: 0, id: 'clear', label: 'Clear', mood: 'bright' }, { max: 2, id: 'partly', label: 'Partly cloudy', mood: 'bright' },
  { max: 3, id: 'overcast', label: 'Overcast', mood: 'grey' }, { max: 48, id: 'fog', label: 'Fog', mood: 'grey' },
  { max: 57, id: 'drizzle', label: 'Drizzle', mood: 'wet' }, { max: 65, id: 'rain', label: 'Rain', mood: 'wet' },
  { max: 67, id: 'rain', label: 'Freezing rain', mood: 'wet' }, { max: 77, id: 'snow', label: 'Snow', mood: 'cold' },
  { max: 82, id: 'showers', label: 'Showers', mood: 'wet' }, { max: 86, id: 'snow', label: 'Snow showers', mood: 'cold' },
  { max: 99, id: 'storm', label: 'Thunderstorm', mood: 'storm' },
];
const KEY = 'amruni_last_weather';
const FRESH = 3 * 3_600_000;

const last = async (): Promise<Weather | null> => {
  const w = await readJSON<Weather | null>(KEY, null);
  return w?.capturedAt && Date.now() - new Date(w.capturedAt).getTime() < FRESH ? w : null;
};
const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

async function read(): Promise<Weather | null> {
  try {
    const pos = (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 })) ?? (await within(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), 8000));
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${pos.coords.latitude.toFixed(2)}&longitude=${pos.coords.longitude.toFixed(2)}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    const res = await within(fetch(url), 8000);
    if (!res.ok) return last();
    const cur = ((await res.json()) as { current?: { weather_code?: number; temperature_2m?: number; is_day?: number } }).current;
    if (typeof cur?.weather_code !== 'number') return last();
    const code = cur.weather_code;
    const k = CONDITIONS.find((x) => code <= x.max);
    if (!k) return last();
    const w: Weather = { code, id: k.id, label: k.label, mood: k.mood, isDay: cur.is_day !== 0, tempC: typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null, capturedAt: new Date().toISOString() };
    void writeJSON(KEY, w);
    return w;
  } catch { return last(); }
}

/** Only if location is already allowed. Never prompts. */
export async function weatherIfAllowed(): Promise<Weather | null> {
  try { return (await Location.getForegroundPermissionsAsync()).granted ? await read() : null; } catch { return null; }
}
/** She asked for it, so the system may ask her. */
export async function askWeather(): Promise<{ weather: Weather } | { why: string }> {
  try {
    const p = await Location.requestForegroundPermissionsAsync();
    if (!p.granted) return { why: p.canAskAgain ? 'No weather added.' : 'Location is off for Amruni. You can turn it on in your phone settings.' };
    const w = await read();
    return w ? { weather: w } : { why: 'Could not reach the weather. Your entry is unaffected.' };
  } catch { return { why: 'Could not reach the weather. Your entry is unaffected.' }; }
}
export const weatherLine = (w?: Weather | null) => (w ? [w.label, w.tempC != null ? `${w.tempC}°` : null].filter(Boolean).join(' · ') : '');
