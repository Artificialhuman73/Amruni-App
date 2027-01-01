import { useEffect } from 'react';
import { View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useApp } from '@/store/app';
import { NavBar } from '@/ui/NavBar';
import { Behind } from '@/ui/Glass';
import { useTheme } from '@/theme/ThemeProvider';
import { RAIL_WIDTH, useLayout } from '@/ui/layout';

/** The dock floats over the tabs, so the pages run on underneath it and the glass has something to bend. */
export default function TabsLayout() {
  const { rail, insets } = useLayout();
  const { c } = useTheme();
  const router = useRouter();
  const intent = useApp((s) => s.intent);
  // The first thing picked at the end of onboarding opens on top of Home, so Back leads somewhere.
  useEffect(() => {
    if (intent !== 'mood') return;
    const t = setTimeout(() => { useApp.getState().setIntent(null); router.push('/mood'); }, 350);
    return () => clearTimeout(t);
  }, [intent, router]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Behind name="tabs">
        <View style={{ flex: 1, paddingLeft: rail ? RAIL_WIDTH + insets.left : 0, backgroundColor: c.bg }}>
          <Tabs tabBar={() => null} screenOptions={{ headerShown: false, animation: 'none', sceneStyle: { backgroundColor: c.bg } }}>
            <Tabs.Screen name="index" options={{ title: 'Home' }} />
            <Tabs.Screen name="consult" options={{ title: 'Consult' }} />
            <Tabs.Screen name="track" options={{ title: 'Track' }} />
            <Tabs.Screen name="help" options={{ title: 'Help' }} />
          </Tabs>
        </View>
      </Behind>
      <NavBar />
    </View>
  );
}
