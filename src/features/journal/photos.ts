import type { ImageSource } from 'expo-image';

/** Made by a script from the photographs. `dim` is how much each one is darkened so that white words read on it (4.5 to 1). */
export const PHOTOS: Record<string, { source: ImageSource; dim: number }> = {
  'clear-day': { source: require('../../../assets/weather/clear-day.webp'), dim: 0.26 },
  'clear-night': { source: require('../../../assets/weather/clear-night.webp'), dim: 0.08 },
  'overcast-day': { source: require('../../../assets/weather/overcast-day.webp'), dim: 0.44 },
  'overcast-night': { source: require('../../../assets/weather/overcast-night.webp'), dim: 0.08 },
  'rain-day': { source: require('../../../assets/weather/rain-day.webp'), dim: 0.08 },
  'rain-night': { source: require('../../../assets/weather/rain-night.webp'), dim: 0.08 },
  'storm-day': { source: require('../../../assets/weather/storm-day.webp'), dim: 0.1 },
};
