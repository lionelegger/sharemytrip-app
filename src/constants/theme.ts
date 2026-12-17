/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/**
 * The palette of the original Share My Trip (2016): Bootstrap blue, the five
 * payment-status colours, a light grey page and white cards under a black navbar.
 */
export const Palette = {
  primary: '#337ab7',
  warning: '#ed984c',
  danger: '#9b1003',
  success: '#2e753f',
  lightgrey: '#b3b3b3',
  darkgrey: '#777777',
  navbar: '#222222',
  navbarText: '#9d9d9d',
  border: '#e7e7e7',
} as const;

const light = {
  text: '#333333',
  background: '#eeeeee',
  backgroundElement: '#ffffff',
  backgroundSelected: '#e7e7e7',
  textSecondary: '#777777',
};

/** The original app was light only; dark mode uses the same colours. */
export const Colors = { light, dark: light } as const;

/** Open Sans Condensed, as in the original, plus the map-icons glyph font. */
export const FontFamily = {
  light: 'OpenSansCondensed_300Light',
  italic: 'OpenSansCondensed_300Light_Italic',
  bold: 'OpenSansCondensed_700Bold',
  icons: 'map-icons',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Room for the floating tab bar at the top of the web layout. */
export const TopTabInset = Platform.select({ web: 80 }) ?? 0;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/** Height of the dark navigation bar on the web, on every page. */
export const NavbarHeight = 56;
