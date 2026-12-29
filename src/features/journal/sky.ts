import type { Weather } from '@/services/endpoints';

/**
 * Turns a weather code into the exact sky to show. Pure, so it can be tested.
 * Codes are the WMO ones Open-Meteo sends.
 */
export type Sky = 'clear' | 'partly' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';
export type Light = 'dawn' | 'day' | 'dusk' | 'night';

type Kind = { sky: Sky; id: string; label: string; mood: Weather['mood']; /** How hard it falls, 0 to 1. */ fall: number };
const k = (sky: Sky, id: string, label: string, mood: Weather['mood'], fall = 0): Kind => ({ sky, id, label, mood, fall });
const CODES: Record<number, Kind> = {
  0: k('clear', 'clear', 'Clear', 'bright'), 1: k('clear', 'clear', 'Mostly clear', 'bright'), 2: k('partly', 'partly', 'Partly cloudy', 'bright'), 3: k('overcast', 'overcast', 'Overcast', 'grey'),
  45: k('fog', 'fog', 'Fog', 'grey'), 48: k('fog', 'fog', 'Fog', 'grey'),
  51: k('drizzle', 'drizzle', 'Light drizzle', 'wet', 0.15), 53: k('drizzle', 'drizzle', 'Drizzle', 'wet', 0.25), 55: k('drizzle', 'drizzle', 'Drizzle', 'wet', 0.35),
  56: k('drizzle', 'drizzle', 'Freezing drizzle', 'wet', 0.2), 57: k('drizzle', 'drizzle', 'Freezing drizzle', 'wet', 0.35),
  61: k('rain', 'rain', 'Light rain', 'wet', 0.4), 63: k('rain', 'rain', 'Rain', 'wet', 0.65), 65: k('rain', 'rain', 'Heavy rain', 'wet', 1),
  66: k('rain', 'rain', 'Freezing rain', 'wet', 0.4), 67: k('rain', 'rain', 'Freezing rain', 'wet', 0.8),
  71: k('snow', 'snow', 'Light snow', 'cold', 0.35), 73: k('snow', 'snow', 'Snow', 'cold', 0.65), 75: k('snow', 'snow', 'Heavy snow', 'cold', 1), 77: k('snow', 'snow', 'Snow', 'cold', 0.5),
  80: k('rain', 'showers', 'Light showers', 'wet', 0.4), 81: k('rain', 'showers', 'Showers', 'wet', 0.65), 82: k('rain', 'showers', 'Heavy showers', 'wet', 1),
  85: k('snow', 'snow', 'Snow showers', 'cold', 0.5), 86: k('snow', 'snow', 'Snow showers', 'cold', 1),
  95: k('storm', 'storm', 'Thunderstorm', 'storm', 0.8), 96: k('storm', 'storm', 'Thunderstorm', 'storm', 0.9), 99: k('storm', 'storm', 'Thunderstorm', 'storm', 1),
};
const BY_MOOD: Record<Weather['mood'], number> = { bright: 0, grey: 3, wet: 63, storm: 95, cold: 73 };

/** Undefined for a code we do not know, so a wrong sky is never shown. */
export const kindOf = (code: number): Kind | undefined => CODES[code];
/** For a saved entry. If its code and its mood disagree, the mood is what she was shown at the time. */
export const skyOf = (w: Weather): Kind => { const kind = CODES[w.code]; return kind?.mood === w.mood ? kind : CODES[BY_MOOD[w.mood]]; };
export const lightOf = (w: Weather): Light => w.light ?? (w.isDay ? 'day' : 'night');

const mins = (iso?: string) => { const m = iso?.match(/T(\d\d):(\d\d)/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
/** All three are the clock of the place itself, as the weather service sends them. */
export function lightAt(now: string | undefined, sunrise: string | undefined, sunset: string | undefined, isDay: boolean): Light {
  const n = mins(now); const up = mins(sunrise); const down = mins(sunset);
  if (n !== null && up !== null && n >= up - 35 && n <= up + 35) return 'dawn';
  if (n !== null && down !== null && n >= down - 35 && n <= down + 35) return 'dusk';
  return isDay ? 'day' : 'night';
}

const MONTH = 29.530588853;
/** Age of the moon as a part of its month: 0 new, 0.25 first quarter, 0.5 full. `up` is near enough for a picture: a new moon keeps the sun's hours, a full one the opposite. */
export function moonAt(when: Date): { phase: number; lit: number; up: boolean } {
  const days = (when.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  const phase = (((days % MONTH) + MONTH) % MONTH) / MONTH;
  const off = ((when.getHours() + when.getMinutes() / 60 - (12 + phase * 24) + 60) % 24) - 12;
  const lit = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  return { phase, lit, up: Math.abs(off) < 5.7 && lit > 0.03 };
}

/** Pictures that would be right, best first. The last ones are only for a picture that is missing. */
export function picturesFor(sky: Sky, light: Light): string[] {
  const night = light === 'night';
  switch (sky) {
    case 'clear': return night ? ['clear-night'] : light === 'day' ? ['clear-day'] : [`clear-${light}`, 'clear-day'];
    case 'partly': return night ? ['partly-night', 'clear-night'] : light === 'day' ? ['partly-day', 'clear-day'] : ['partly-dusk', `clear-${light}`, 'clear-day'];
    case 'drizzle': return night ? ['rain-night'] : ['drizzle-day', 'rain-day'];
    default: return [`${sky}-${night ? 'night' : 'day'}`, `overcast-${night ? 'night' : 'day'}`];
  }
}
