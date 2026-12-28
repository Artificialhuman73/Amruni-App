import { requireOptionalNativeModule } from 'expo';

/** Android only, and only in a real build. Null on iPhone, on the web and in Expo Go, where expo-haptics is used instead. */
export const NativeFeel = requireOptionalNativeModule<{ pulse(kind: string): void }>('Feel');
