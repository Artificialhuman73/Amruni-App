import type { ImageSource } from 'expo-image';

/**
 * Made by a script from the photographs. `dim` is how much each is darkened behind white words (4.5 to 1),
 * `tint` the colour it is darkened with, taken from the photograph, and `end` the colour it ends on.
 */
export const PHOTOS: Record<string, { source: ImageSource; dim: number; tint: string; end: string }> = {
  'clear-dawn': { source: require('../../../assets/weather/clear-dawn.webp'), dim: 0.44, tint: '18,27,41', end: '#BC8E8D' },
  'clear-day': { source: require('../../../assets/weather/clear-day.webp'), dim: 0.32, tint: '6,24,41', end: '#D1DFE3' },
  'clear-dusk': { source: require('../../../assets/weather/clear-dusk.webp'), dim: 0.06, tint: '6,11,41', end: '#CF6A2D' },
  'clear-night': { source: require('../../../assets/weather/clear-night.webp'), dim: 0.06, tint: '6,13,41', end: '#142A62' },
  'drizzle-day': { source: require('../../../assets/weather/drizzle-day.webp'), dim: 0.56, tint: '30,35,41', end: '#A6B0BA' },
  'fog-day': { source: require('../../../assets/weather/fog-day.webp'), dim: 0.58, tint: '33,37,41', end: '#B5B9BC' },
  'fog-night': { source: require('../../../assets/weather/fog-night.webp'), dim: 0.06, tint: '6,19,41', end: '#62676E' },
  'overcast-day': { source: require('../../../assets/weather/overcast-day.webp'), dim: 0.54, tint: '32,35,41', end: '#878B93' },
  'overcast-night': { source: require('../../../assets/weather/overcast-night.webp'), dim: 0.06, tint: '20,30,41', end: '#1E242B' },
  'partly-day': { source: require('../../../assets/weather/partly-day.webp'), dim: 0.46, tint: '6,21,41', end: '#9AA8B8' },
  'partly-dusk': { source: require('../../../assets/weather/partly-dusk.webp'), dim: 0.38, tint: '41,29,36', end: '#9F6156' },
  'partly-night': { source: require('../../../assets/weather/partly-night.webp'), dim: 0.06, tint: '6,14,41', end: '#3C4045' },
  'rain-day': { source: require('../../../assets/weather/rain-day.webp'), dim: 0.06, tint: '10,26,41', end: '#474D51' },
  'rain-night': { source: require('../../../assets/weather/rain-night.webp'), dim: 0.06, tint: '22,29,41', end: '#1A1C20' },
  'snow-day': { source: require('../../../assets/weather/snow-day.webp'), dim: 0.58, tint: '32,35,41', end: '#B7BCC7' },
  'snow-night': { source: require('../../../assets/weather/snow-night.webp'), dim: 0.06, tint: '6,17,41', end: '#2F333B' },
  'storm-day': { source: require('../../../assets/weather/storm-day.webp'), dim: 0.3, tint: '24,41,33', end: '#3D4847' },
  'storm-night': { source: require('../../../assets/weather/storm-night.webp'), dim: 0.06, tint: '6,18,41', end: '#080B10' },
};
