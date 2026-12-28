import { createContext, useContext } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';

/** True while the app is covered. Pop-up windows draw above everything, so each one has to hide itself. */
export const LockedContext = createContext(false);
export const useLocked = () => useContext(LockedContext);

/** Any screen lock counts: a PIN or pattern is enough, a fingerprint is not required. */
export const hasScreenLock = async () => (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
