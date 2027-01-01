import type { ExpoConfig } from 'expo/config';

// Plain-HTTP traffic is only ever needed to reach a dev server on the host
// machine (http://10.0.2.2:4000 from the emulator). Production is HTTPS.
const devCleartext = process.env.AMRUNI_DEV_CLEARTEXT === '1';

const config: ExpoConfig = {
  name: 'Amruni',
  slug: 'amruni',
  owner: 'chiranthr_73',
  version: '1.0.0',
  platforms: ['ios', 'android'],
  // Free to rotate: layouts adapt to phones, foldables, tablets and landscape.
  orientation: 'default',
  scheme: 'amruni',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  android: {
    softwareKeyboardLayoutMode: 'resize',
    package: 'com.amruni.app',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-foreground.png',
      monochromeImage: './assets/adaptive-mono.png',
      backgroundColor: '#3A1828',
    },
    // Camera and microphone are not requested: a consultation opens in the
    // meeting app, which asks for them itself. Location is requested only after
    // she opts in to the journal weather or sends an SOS.
    // Exact alarms: without them Android may bring a medicine or visit reminder up to an hour late.
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'USE_BIOMETRIC', 'VIBRATE'],
  },
  plugins: [
    ['expo-router', { sitemap: false }],
    'expo-secure-store',
    'expo-font',
    ['expo-splash-screen', {
      image: './assets/splash-icon.png',
      imageWidth: 200,
      backgroundColor: '#3A1828',
      dark: { backgroundColor: '#170C12' },
    }],
    ['expo-build-properties', { android: { usesCleartextTraffic: devCleartext } }],
    ['expo-location', {
      locationWhenInUsePermission: 'Amruni uses your approximate location to add the weather to your journal entries, or to include it in an SOS alert you send.',
    }],
    ['expo-notifications', { icon: './assets/notification.png', color: '#A42A5E' }],
    ['expo-local-authentication', { faceIDPermission: 'Unlock Amruni with your face.' }],
    ['expo-image-picker', { photosPermission: false, cameraPermission: 'Take a photo of a report or prescription to add to your health record.' }],
    'expo-localization',
    'expo-web-browser',
  ],
  experiments: { typedRoutes: true },
  // Published updates open in Expo Go, which serves them by SDK version.
  runtimeVersion: { policy: 'sdkVersion' },
  updates: { url: 'https://u.expo.dev/e8f2d1e2-ea13-49ed-9d6c-8694c30b3845' },
  extra: {
    eas: { projectId: 'e8f2d1e2-ea13-49ed-9d6c-8694c30b3845' },
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://amruni-api-production.up.railway.app/api',
  },
};

export default config;
