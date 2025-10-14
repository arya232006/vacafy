// src/components/Typography.tsx
import React from 'react';
import { Text as RNText, StyleSheet } from 'react-native';

type TypographyVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'caption' | 'small';

interface TypographyProps {
  children: React.ReactNode;
  variant?: TypographyVariant;
  style?: any;
  numberOfLines?: number;
}

export function Typography({
  children,
  variant = 'body',
  style,
  numberOfLines,
}: TypographyProps) {
  const textStyle = [styles[variant], style];
  
  return (
    <RNText style={textStyle} numberOfLines={numberOfLines}>
      {children}
    </RNText>
  );
}

// Convenience components
export const Heading1 = (props: Omit<TypographyProps, 'variant'>) => 
  <Typography variant="h1" {...props} />;

export const Heading2 = (props: Omit<TypographyProps, 'variant'>) => 
  <Typography variant="h2" {...props} />;

export const Heading3 = (props: Omit<TypographyProps, 'variant'>) => 
  <Typography variant="h3" {...props} />;

export const Heading4 = (props: Omit<TypographyProps, 'variant'>) => 
  <Typography variant="h4" {...props} />;

export const Body = (props: Omit<TypographyProps, 'variant'>) => 
  <Typography variant="body" {...props} />;

export const Caption = (props: Omit<TypographyProps, 'variant'>) => 
  <Typography variant="caption" {...props} />;

export const Small = (props: Omit<TypographyProps, 'variant'>) => 
  <Typography variant="small" {...props} />;

const styles = StyleSheet.create({
  h1: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#111827',
  },
  h2: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  h3: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  h4: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  body: {
    fontSize: 16,
    color: '#374151',
  },
  caption: {
    fontSize: 14,
    color: '#6b7280',
  },
  small: {
    fontSize: 12,
    color: '#6b7280',
  },
});