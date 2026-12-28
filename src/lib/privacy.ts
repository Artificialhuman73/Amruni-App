import { useCallback, useId } from 'react';
import { useFocusEffect } from 'expo-router';
import { allowScreenCaptureAsync, preventScreenCaptureAsync } from 'expo-screen-capture';

/**
 * Marks a screen private: Android's FLAG_SECURE blocks screenshots and screen
 * recording on it and blanks it in the recent-apps switcher. Used on Help,
 * the screenings, the counselling intake, the journal and the health record.
 */
// Development builds stay capturable, so these screens can be checked. __DEV__ is false in every build a person installs.
export function usePrivateScreen() {
  // Its own key each: leaving one private page for another must not lift the block the second has just set.
  const key = useId();
  // Only while it is in front. A private page further back must not black out the one on top of it.
  useFocusEffect(useCallback(() => {
    if (__DEV__) return undefined;
    void preventScreenCaptureAsync(key).catch(() => undefined);
    return () => { void allowScreenCaptureAsync(key).catch(() => undefined); };
  }, [key]));
}
