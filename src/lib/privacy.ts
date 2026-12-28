import { usePreventScreenCapture } from 'expo-screen-capture';

/**
 * Marks a screen private: Android's FLAG_SECURE blocks screenshots and screen
 * recording on it and blanks it in the recent-apps switcher. Used on Help,
 * the screenings, the counselling intake, the journal and the health record.
 */
// Development builds stay capturable, so these screens can be checked. __DEV__ is false in every build a person installs.
const block: (key: string) => void = __DEV__ ? () => undefined : usePreventScreenCapture;
export function usePrivateScreen(key = 'private') {
  block(key);
}
