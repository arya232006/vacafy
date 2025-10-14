// src/styles/theme.ts
// Design system and theme constants for Vacafy app

export const Colors = {
  // Primary brand colors
  primary: '#0b5cff',
  primaryLight: '#4285ff',
  primaryDark: '#0043cc',
  
  // Secondary colors
  secondary: '#ff6b35',
  secondaryLight: '#ff8a5c',
  secondaryDark: '#e5522b',
  
  // Neutral colors
  white: '#ffffff',
  black: '#000000',
  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray800: '#1f2937',
  gray900: '#111827',
  
  // Status colors
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  
  // Background colors
  background: '#ffffff',
  backgroundSecondary: '#f8fafc',
  surface: '#ffffff',
  surfaceSecondary: '#f1f5f9',
  
  // AI feature colors
  aiPrimary: '#8b5cf6',
  aiLight: '#a78bfa',
  aiBackground: '#f3f0ff',
  aiBorder: '#c4b5fd',
};

export const Typography = {
  // Font sizes
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  
  // Font weights
  weights: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  
  // Line heights
  lineHeights: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 48,
  '5xl': 64,
};

export const BorderRadius = {
  none: 0,
  sm: 4,
  base: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  base: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
};

export const Layout = {
  screen: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    ...Shadows.base,
  },
  button: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.base,
  },
};

// Component-specific styles
export const ComponentStyles = {
  card: {
    default: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.md,
      padding: Spacing.lg,
      marginBottom: Spacing.md,
      ...Shadows.base,
    },
    ai: {
      backgroundColor: Colors.aiBackground,
      borderRadius: BorderRadius.md,
      padding: Spacing.lg,
      marginBottom: Spacing.md,
      borderWidth: 1,
      borderColor: Colors.aiBorder,
    },
    attraction: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.lg,
      padding: Spacing.lg,
      marginBottom: Spacing.lg,
      ...Shadows.md,
    },
  },
  
  button: {
    primary: {
      backgroundColor: Colors.primary,
      borderRadius: BorderRadius.base,
      paddingHorizontal: Spacing.xl,
      paddingVertical: Spacing.md,
    },
    secondary: {
      backgroundColor: Colors.secondary,
      borderRadius: BorderRadius.base,
      paddingHorizontal: Spacing.xl,
      paddingVertical: Spacing.md,
    },
    outline: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: Colors.primary,
      borderRadius: BorderRadius.base,
      paddingHorizontal: Spacing.xl,
      paddingVertical: Spacing.md,
    },
    ai: {
      backgroundColor: Colors.aiPrimary,
      borderRadius: BorderRadius.base,
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.sm,
    },
  },
  
  text: {
    heading1: {
      fontSize: Typography['3xl'],
      fontWeight: Typography.weights.bold,
      color: Colors.gray900,
      lineHeight: Typography['3xl'] * Typography.lineHeights.tight,
    },
    heading2: {
      fontSize: Typography['2xl'],
      fontWeight: Typography.weights.bold,
      color: Colors.gray900,
      lineHeight: Typography['2xl'] * Typography.lineHeights.tight,
    },
    heading3: {
      fontSize: Typography.xl,
      fontWeight: Typography.weights.semibold,
      color: Colors.gray900,
      lineHeight: Typography.xl * Typography.lineHeights.normal,
    },
    body: {
      fontSize: Typography.base,
      fontWeight: Typography.weights.normal,
      color: Colors.gray700,
      lineHeight: Typography.base * Typography.lineHeights.normal,
    },
    caption: {
      fontSize: Typography.sm,
      fontWeight: Typography.weights.normal,
      color: Colors.gray500,
      lineHeight: Typography.sm * Typography.lineHeights.normal,
    },
    small: {
      fontSize: Typography.xs,
      fontWeight: Typography.weights.normal,
      color: Colors.gray500,
      lineHeight: Typography.xs * Typography.lineHeights.normal,
    },
  },
};

export const theme = {
  colors: Colors,
  typography: Typography,
  spacing: Spacing,
  borderRadius: BorderRadius,
  shadows: Shadows,
  layout: Layout,
  components: ComponentStyles,
};

export default theme;