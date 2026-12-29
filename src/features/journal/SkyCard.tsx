import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Check } from '@/ui/icons';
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
    <Animated.View entering={FadeIn.duration(320)} accessible accessibilityLabel={`${say('Weather added')}. ${say(weatherLine(weather))}`} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ minHeight: 148, borderRadius: 24, overflow: 'hidden', justifyContent: 'space-between', gap: 14, padding: 18 }}>
      {box.w ? <WeatherScene weather={weather} width={box.w} height={box.h} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Animated.View entering={ZoomIn.delay(260).springify().damping(14)} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><Check size={16} strokeWidth={3} color="#1E6B4F" /></Animated.View>
        <Text variant="body" weight="bold" style={{ color: '#FFFFFF' }}>Weather added</Text>
      </View>
      <View>
      {weather.tempC != null ? <Text variant="displayLg" style={{ color: '#FFFFFF', fontFamily: fam.sansSemi }}>{`${weather.tempC}°`}</Text> : null}
      <Text variant="body" weight="semi" style={{ color: '#FFFFFF' }}>{weather.label}</Text>
      </View>
    </Animated.View>
  );
}

/** A small window on that day's sky, beside an entry in the list. */
export function SkyThumb({ weather }: { weather: Weather }) {
  const photo = photoFor(weather);
  if (!photo) return null;
  return <Image source={photo.source} style={{ width: 52, height: 64, borderRadius: 14 }} contentFit="cover" contentPosition={{ top: '30%', left: '50%' }} accessible={false} />;
}
