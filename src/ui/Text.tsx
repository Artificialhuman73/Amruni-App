import { Text as RNText, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import type { ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import type { Palette } from '@/theme/colors';
import { fam, roles, type Role } from '@/theme/type';
import { hasKannada, useTr } from '@/lib/i18n';

type Props = TextProps & {
  variant?: Role;
  /** A palette role, or a literal colour for the mood fields. */
  color?: keyof Palette | (string & {});
  align?: TextStyle['textAlign'];
  weight?: 'regular' | 'medium' | 'semi' | 'bold';
  /** Words a person or a doctor wrote. Shown exactly as written, never looked up. */
  asIs?: boolean;
};

const weightFamily = { regular: fam.sans, medium: fam.sansMedium, semi: fam.sansSemi, bold: fam.sansBold } as const;

/** Faces that are drawn heavy, and so need the heavy Kannada one. */
const HEAVY = new Set<string | undefined>([fam.sansSemi, fam.sansBold, fam.display]);

/** Joins plain text children so `{n} doses left` can be looked up as one phrase. */
const plain = (ch: ReactNode): string | null => {
  if (typeof ch === 'string') return ch;
  if (Array.isArray(ch) && ch.every((x) => typeof x === 'string' || typeof x === 'number' || x == null || typeof x === 'boolean')) {
    return ch.filter((x) => typeof x === 'string' || typeof x === 'number').join('');
  }
  return null;
};

/**
 * Every word in the app goes through here, so type roles and colour roles are
 * the only two ways to style text, and translation happens in one place. Font
 * scaling follows the system setting, capped so large text fits a card.
 */
export function Text({ variant = 'body', color = 'ink', align, weight, style, maxFontSizeMultiplier = 1.6, asIs, children, ...rest }: Props) {
  const { c } = useTheme();
  const tr = useTr();
  const resolved = (c as unknown as Record<string, string>)[color] ?? color;
  const text = plain(children);
  const shown = text == null ? children : asIs ? text : tr(text);
  const base: TextStyle[] = [roles[variant], { color: resolved }];
  if (align) base.push({ textAlign: align });
  if (weight) base.push({ fontFamily: weightFamily[weight] });
  // Kannada stacks marks above and below the line, so it gets its own face and more leading.
  const kn = typeof shown === 'string' && hasKannada(shown);
  const flat = kn ? StyleSheet.flatten([base, style]) : null;
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...rest}
      style={[base, style, flat && { fontFamily: HEAVY.has(flat.fontFamily) ? fam.kannadaBold : fam.kannada, letterSpacing: 0, lineHeight: Math.round((flat.fontSize ?? 15) * 1.6), fontSize: (flat.fontSize ?? 15) * 0.94 }]}
    >
      {shown}
    </RNText>
  );
}
