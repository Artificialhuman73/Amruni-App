import { usePreventScreenCapture } from 'expo-screen-capture';

/**
 * Marks a screen private: Android's FLAG_SECURE blocks screenshots and screen
 * recording on it and blanks it in the recent-apps switcher. Used on Help,
 * the screenings, the counselling intake, the journal and the health record.
 */
export function usePrivateScreen(key = 'private') {
  usePreventScreenCapture(key);
}
