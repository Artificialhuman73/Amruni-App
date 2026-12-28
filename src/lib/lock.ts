import { createContext, useContext } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';

/** Pop-up windows draw above everything, the lock included, so each one has to cover itself. */
export const LockContext = createContext({ locked: false, busy: false, unlock: () => undefined as void });
export const useLock = () => useContext(LockContext);
export const useLocked = () => useLock().locked;

/** Any screen lock counts: a PIN or pattern is enough, a fingerprint is not required. */
export const hasScreenLock = async () => (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
