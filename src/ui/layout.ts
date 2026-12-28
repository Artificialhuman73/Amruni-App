import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Reading measure for a single column, and the cap for screens that go multi-column. */
export const COLUMN = 640;
export const WIDE = 1040;
export const RAIL_WIDTH = 88;

/**
 * Window size classes, never device models: a tablet in split screen is a
 * phone, and a phone on its side is short, not wide. Structure is decided here
 * so every screen changes shape at the same widths.
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const short = height < 480;
  return {
    width, height, insets, short,
    landscape: width > height,
    /** Medium and up (Material: 600 dp). Two columns become possible. */
    wide: width >= 600,
    /** Expanded (840 dp): list and detail can sit side by side. */
    expanded: width >= 840,
    /** The bottom bar becomes a side rail when width is plentiful or height is scarce. */
    rail: width >= 600 || (short && width > height),
  };
}
