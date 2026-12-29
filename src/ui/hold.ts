import { createContext } from 'react';
import type { GestureType } from 'react-native-gesture-handler';

/** A sheet's own drag, for a wheel inside it: while the wheel turns, the sheet has to wait. */
export const SheetDrag = createContext<GestureType | null>(null);
