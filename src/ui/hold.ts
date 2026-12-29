import { createContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/** Set while a finger is on a wheel inside a sheet, so rolling it down does not drag the sheet away too. */
export const SheetHold = createContext<SharedValue<boolean> | null>(null);
