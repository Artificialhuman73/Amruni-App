import { Tabs } from 'expo-router';
import { NavBar } from '@/ui/NavBar';
import { useLayout } from '@/ui/layout';

export default function TabsLayout() {
  const { rail } = useLayout();
  return (
    <Tabs
      tabBar={(p) => <NavBar {...p} />}
      screenOptions={{ headerShown: false, animation: 'fade', tabBarPosition: rail ? 'left' : 'bottom' }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="consult" options={{ title: 'Consult' }} />
      <Tabs.Screen name="track" options={{ title: 'Track' }} />
      <Tabs.Screen name="help" options={{ title: 'Help' }} />
    </Tabs>
  );
}
