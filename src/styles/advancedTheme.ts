// src/styles/advancedTheme.ts
// Advanced Design System with Premium Visual Elements

import { Dimensions } from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export const AdvancedColors = {
  // Primary brand palette with gradients
  primary: {
    50: '#f0f9ff',
    100: '#e0f2fe',
    200: '#bae6fd',
    300: '#7dd3fc',
    400: '#38bdf8',
    500: '#0ea5e9',
    600: '#0284c7',
    700: '#0369a1',
    800: '#075985',
    900: '#0c4a6e',
    gradient: ['#0ea5e9', '#3b82f6', '#6366f1'],
    darkGradient: ['#1e40af', '#3730a3', '#581c87'],
  },
  
  // Secondary with warm gradients
  secondary: {
    50: '#fff7ed',
    100: '#ffedd5',
    200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#f97316',
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12',
    gradient: ['#f97316', '#ef4444', '#ec4899'],
    sunsetGradient: ['#fbbf24', '#f59e0b', '#d97706'],
  },
  
  // AI/Premium features
  ai: {
    50: '#faf5ff',
    100: '#f3e8ff',
    200: '#e9d5ff',
    300: '#d8b4fe',
    400: '#c084fc',
    500: '#a855f7',
    600: '#9333ea',
    700: '#7c3aed',
    800: '#6b21a8',
    900: '#581c87',
    primary: '#a855f7', // Added primary alias
    gradient: ['#8b5cf6', '#a855f7', '#c084fc'],
    premiumGradient: ['#6366f1', '#8b5cf6', '#ec4899'],
  },
  
  // Neutral with depth
  neutral: {
    0: '#ffffff',
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#e5e5e5',
    300: '#d4d4d4',
    400: '#a3a3a3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
    1000: '#000000',
  },
  
  // Status colors with variations
  status: {
    success: {
      light: '#dcfce7',
      default: '#16a34a',
      dark: '#15803d',
      gradient: ['#22c55e', '#16a34a'],
    },
    warning: {
      light: '#fef3c7',
      default: '#d97706',
      dark: '#b45309',
      gradient: ['#f59e0b', '#d97706'],
    },
    error: {
      light: '#fee2e2',
      default: '#dc2626',
      dark: '#b91c1c',
      gradient: ['#ef4444', '#dc2626'],
    },
    info: {
      light: '#dbeafe',
      default: '#2563eb',
      dark: '#1d4ed8',
      gradient: ['#3b82f6', '#2563eb'],
    },
  },
  
  // Success colors (for components that need direct access)
  success: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d',
  },
  
  // Warning colors
  warning: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
  },
  
  // Danger/Error colors
  danger: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },
  
  // Background system
  background: {
    primary: '#ffffff',
    secondary: '#fafafa',
    tertiary: '#f5f5f5',
    overlay: 'rgba(0, 0, 0, 0.5)',
    glass: 'rgba(255, 255, 255, 0.1)',
    darkGlass: 'rgba(0, 0, 0, 0.2)',
  },
};

export const AdvancedShadows = {
  minimal: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 32,
    elevation: 16,
  },
  colored: {
    primary: {
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 4,
      lg: {
        shadowColor: '#3b82f6',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 24,
        elevation: 8,
      },
    },
    secondary: {
      shadowColor: '#f97316',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 4,
    },
    ai: {
      shadowColor: '#8b5cf6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 4,
    },
    success: {
      shadowColor: '#22c55e',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 4,
      md: {
        shadowColor: '#22c55e',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 4,
      },
    },
  },
};

export const AdvancedSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
  '7xl': 80,
  '8xl': 96,
  '9xl': 128,
};

export const AdvancedBorderRadius = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  '3xl': 24,
  '4xl': 32,
  full: 9999,
};

export const AdvancedTypography = {
  fonts: {
    heading: 'System',
    body: 'System',
    mono: 'Courier',
  },
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
    '6xl': 60,
    '7xl': 72,
    '8xl': 96,
    '9xl': 128,
  },
  weights: {
    thin: '100',
    extralight: '200',
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
  lineHeights: {
    none: 1,
    tight: 1.25,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  },
  letterSpacing: {
    tighter: -0.05,
    tight: -0.025,
    normal: 0,
    wide: 0.025,
    wider: 0.05,
    widest: 0.1,
  },
};

export const AdvancedAnimations = {
  timing: {
    fast: 150,
    normal: 300,
    slow: 500,
    slower: 700,
    slowest: 1000,
  },
  easing: {
    linear: 'linear',
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
    spring: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },
};

export const AdvancedLayout = {
  screen: {
    width: screenWidth,
    height: screenHeight,
    padding: AdvancedSpacing.lg,
    paddingHorizontal: AdvancedSpacing.lg,
    paddingVertical: AdvancedSpacing.md,
  },
  container: {
    maxWidth: screenWidth - (AdvancedSpacing.lg * 2),
    padding: AdvancedSpacing.lg,
  },
  grid: {
    gap: AdvancedSpacing.md,
    cols: {
      1: '100%',
      2: '50%',
      3: '33.333%',
      4: '25%',
    },
  },
};

// Premium component styles
export const PremiumComponents = {
  glassmorphism: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(10px)',
    ...AdvancedShadows.soft,
  },
  
  neumorphism: {
    backgroundColor: '#f0f0f0',
    shadowColor: '#ffffff',
    shadowOffset: { width: -5, height: -5 },
    shadowOpacity: 0.7,
    shadowRadius: 10,
    elevation: 5,
    // Inner shadow would need custom implementation
  },
  
  gradientCard: {
    borderRadius: AdvancedBorderRadius['2xl'],
    padding: AdvancedSpacing.xl,
    ...AdvancedShadows.large,
  },
  
  floatingButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    position: 'absolute',
    bottom: AdvancedSpacing['4xl'],
    right: AdvancedSpacing.lg,
    ...AdvancedShadows.xl,
  },
  
  premiumCard: {
    borderRadius: AdvancedBorderRadius['3xl'],
    padding: AdvancedSpacing['2xl'],
    backgroundColor: AdvancedColors.neutral[0],
    borderWidth: 1,
    borderColor: AdvancedColors.neutral[200],
    ...AdvancedShadows.medium,
  },
  
  heroSection: {
    height: screenHeight * 0.4,
    borderBottomLeftRadius: AdvancedBorderRadius['4xl'],
    borderBottomRightRadius: AdvancedBorderRadius['4xl'],
    overflow: 'hidden',
  },
};

export const AdvancedTheme = {
  colors: AdvancedColors,
  shadows: AdvancedShadows,
  spacing: AdvancedSpacing,
  borderRadius: AdvancedBorderRadius,
  typography: AdvancedTypography,
  animations: AdvancedAnimations,
  layout: AdvancedLayout,
  components: PremiumComponents,
};

export default AdvancedTheme;