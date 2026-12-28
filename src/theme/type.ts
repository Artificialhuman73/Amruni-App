import type { TextStyle } from 'react-native';

/** Loaded in app/_layout.tsx. Names are the @expo-google-fonts export names. */
export const fam = {
  sans: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemi: 'DMSans_600SemiBold',
  sansBold: 'DMSans_700Bold',
  display: 'PlayfairDisplay_600SemiBold',
  displayItalic: 'PlayfairDisplay_500Medium_Italic',
  kannada: 'NotoSansKannada_500Medium',
  kannadaBold: 'NotoSansKannada_700Bold',
} as const;

/**
 * Material 3 type roles, with the brand faces themed in: Playfair for display
 * moments (a screen's title, a mood word), DM Sans for everything that is read
 * or tapped. Sizes are sp, so they follow the system font-size setting.
 */
export type Role =
  | 'displayLg' | 'display' | 'headline' | 'title' | 'titleSm'
  | 'bodyLg' | 'body' | 'bodySm' | 'label' | 'labelSm' | 'overline'
  | 'button' | 'serifBody';

export const roles: Record<Role, TextStyle> = {
  displayLg: { fontFamily: fam.display, fontSize: 34, lineHeight: 44, letterSpacing: -0.34 },
  display:   { fontFamily: fam.display, fontSize: 30, lineHeight: 39, letterSpacing: -0.3 },
  headline:  { fontFamily: fam.display, fontSize: 28, lineHeight: 36, letterSpacing: -0.2 },
  title:     { fontFamily: fam.sansBold, fontSize: 20, lineHeight: 26 },
  titleSm:   { fontFamily: fam.sansBold, fontSize: 16, lineHeight: 22 },
  bodyLg:    { fontFamily: fam.sans, fontSize: 16, lineHeight: 24 },
  body:      { fontFamily: fam.sans, fontSize: 15, lineHeight: 22 },
  bodySm:    { fontFamily: fam.sans, fontSize: 13.5, lineHeight: 20 },
  label:     { fontFamily: fam.sansSemi, fontSize: 14, lineHeight: 20 },
  labelSm:   { fontFamily: fam.sansSemi, fontSize: 12.5, lineHeight: 17 },
  /** The quiet line that names a group. Sentence case: a heading, not a kicker. */
  overline:  { fontFamily: fam.sansBold, fontSize: 14, lineHeight: 20 },
  button:    { fontFamily: fam.sansBold, fontSize: 16, lineHeight: 22 },
  serifBody: { fontFamily: fam.displayItalic, fontSize: 19, lineHeight: 29 },
};
