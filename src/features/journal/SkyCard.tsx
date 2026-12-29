import { useState } from 'react';
import { Image } from 'expo-image';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Text } from '@/ui/Text';
import { useSpoken } from '@/lib/i18n';
import { fam } from '@/theme/type';
import type { Weather } from '@/services/endpoints';
import { photoFor, WeatherScene } from './WeatherScene';
import { weatherLine } from './weather';

/** The sky just added, moving, so she sees what the entry will open on. */
export function SkyCard({ weather }: { weather: Weather }) {
  const say = useSpoken();
  const [box, setBox] = useState({ w: 0, h: 0 });
  return (
    <Animated.View entering={FadeIn.duration(320)} accessible accessibilityLabel={say(weatherLine(weather))} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ minHeight: 148, borderRadius: 24, overflow: 'hidden', justifyContent: 'flex-end', padding: 18 }}>
      {box.w ? <WeatherScene weather={weather} width={box.w} height={box.h} /> : null}
      {weather.tempC != null ? <Text variant="displayLg" style={{ color: '#FFFFFF', fontFamily: fam.sansSemi }}>{`${weather.tempC}°`}</Text> : null}
      <Text variant="body" weight="semi" style={{ color: '#FFFFFF' }}>{weather.label}</Text>
    </Animated.View>
  );
}

/** A small window on that day's sky, beside an entry in the list. */
export function SkyThumb({ weather }: { weather: Weather }) {
  const photo = photoFor(weather);
  if (!photo) return null;
  return <Image source={photo.source} style={{ width: 52, height: 64, borderRadius: 14 }} contentFit="cover" contentPosition={{ top: '30%', left: '50%' }} accessible={false} />;
}
