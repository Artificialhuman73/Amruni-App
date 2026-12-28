/**
 * Colour roles, read off the approved design canvas.
 *
 * Roles, not hexes: every screen asks for `c.brand` or `c.inkMuted`, so light
 * and dark resolve in one place and a dark scheme is a designed scheme, not an
 * invert. Brand = camellia rose on a plum-black field, gold kept for the
 * camellia's own centre and the rare accent.
 */
export type Palette = {
  bg: string;          // app background
  bgSoft: string;      // onboarding / sign-in ground, a breath pinker
  surface: string;     // cards, sheets
  surface2: string;    // inset fills, segmented tracks, skeletons
  nav: string;         // navigation bar
  border: string;      // hairlines around cards
  borderStrong: string;// input outlines
  divider: string;     // list separators

  ink: string;
  inkMuted: string;
  inkSubtle: string;
  inkOnDark: string;

  brand: string;       // primary actions
  brandPress: string;
  onBrand: string;
  brandSoft: string;   // tonal fill (selected pill, nav indicator)
  onBrandSoft: string;
  brandMid: string;    // focused input ring
  brandWash: string;   // 12% ring around a focused field

  gold: string;
  goldBright: string;

  emergency: string;
  emergencyPress: string;
  emergencySoft: string;
  emergencyInk: string;
  alert: string;       // error words and destructive labels, on any ground

  success: string;
  successSoft: string;
  successInk: string;
  warning: string;
  warningSoft: string;
  warningBg: string;
  warningBorder: string;
  warningInk: string;
  sky: string;
  skySoft: string;
  mauve: string;
  mauveSoft: string;
  fertile: string;
  fertileSoft: string;
  onTone: string;      // words on a solid mauve or fertile fill

  scrim: string;
  toast: string;
  onToast: string;
  toastAction: string;
};

export const lightColors: Palette = {
  bg: '#FAF6F7',
  bgSoft: '#FBF1F3',
  surface: '#FFFFFF',
  surface2: '#F4ECEF',
  nav: '#FFFFFF',
  border: '#EFE4E8',
  borderStrong: '#E2CDD5',
  divider: '#F2EAED',

  ink: '#26121C',
  inkMuted: '#5E4A54',
  inkSubtle: '#6B5560',
  inkOnDark: '#F6ECF0',

  brand: '#A42A5E',
  brandPress: '#8A2250',
  onBrand: '#FFFFFF',
  brandSoft: '#FBE3EA',
  onBrandSoft: '#4A1530',
  brandMid: '#C24A78',
  brandWash: 'rgba(194,74,120,0.14)',

  gold: '#B8860F',
  goldBright: '#E0AC30',

  emergency: '#C0262D',
  emergencyPress: '#A51E24',
  emergencySoft: '#FDECEC',
  emergencyInk: '#6E1418',
  alert: '#C0262D',

  success: '#2D7652',
  successSoft: '#E6F2EC',
  successInk: '#24613F',
  warning: '#8A5A00',
  warningSoft: '#FFF1D9',
  warningBg: '#FFF6E6',
  warningBorder: '#F3DDB4',
  warningInk: '#5C3D00',
  sky: '#285E8C',
  skySoft: '#E3EEF7',
  mauve: '#7A3A80',
  mauveSoft: '#F0E4F1',
  fertile: '#1C727E',
  fertileSoft: '#E3F1F2',
  onTone: '#FFFFFF',

  scrim: 'rgba(38,18,28,0.42)',
  toast: '#2E2228',
  onToast: '#F6ECF0',
  toastAction: '#F2A7C3',
};

export const darkColors: Palette = {
  bg: '#170C12',
  bgSoft: '#1B0E15',
  surface: '#271820',
  surface2: '#2F1E27',
  nav: '#1F1218',
  border: '#3A2630',
  borderStrong: '#4A3340',
  divider: '#33212B',

  ink: '#F6ECF0',
  inkMuted: '#D9C6CE',
  inkSubtle: '#B9A2AE',
  inkOnDark: '#F6ECF0',

  brand: '#E27AA3',
  brandPress: '#D1628E',
  onBrand: '#3B0A20',
  brandSoft: '#4A2236',
  onBrandSoft: '#F7C8D9',
  brandMid: '#F2A7C3',
  brandWash: 'rgba(242,167,195,0.18)',

  gold: '#E0AC30',
  goldBright: '#F6D77A',

  emergency: '#D8343B',
  emergencyPress: '#E24D54',
  emergencySoft: '#3A1519',
  emergencyInk: '#F6C9CB',
  alert: '#FF9296',

  success: '#7CC9A0',
  successSoft: '#15291F',
  successInk: '#A9D9BF',
  warning: '#E3B25A',
  warningSoft: '#3A2A10',
  warningBg: '#2E2210',
  warningBorder: '#5C4318',
  warningInk: '#F3DDB4',
  sky: '#8DB8E0',
  skySoft: '#182838',
  mauve: '#D2A4D8',
  mauveSoft: '#2E1B33',
  fertile: '#7CC9D3',
  fertileSoft: '#15292C',
  onTone: '#1B0E15',

  scrim: 'rgba(0,0,0,0.6)',
  toast: '#F2E6EB',
  onToast: '#2E2228',
  toastAction: '#A42A5E',
};
