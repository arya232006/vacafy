// src/components/Typography.tsx
import React from 'react';
import { cn } from '../lib/utils';

type TypographyVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'caption' | 'small';

interface TypographyProps {
  children: React.ReactNode;
  variant?: TypographyVariant;
  className?: string;
}

const variantStyles = {
  h1: 'text-3xl font-bold text-gray-900',
  h2: 'text-2xl font-bold text-gray-900', 
  h3: 'text-xl font-semibold text-gray-900',
  h4: 'text-lg font-semibold text-gray-900',
  body: 'text-base text-gray-700',
  caption: 'text-sm text-gray-500',
  small: 'text-xs text-gray-500'
};

export function Typography({
  children,
  variant = 'body',
  className,
}: TypographyProps) {
  const baseStyles = variantStyles[variant];
  
  switch (variant) {
    case 'h1':
      return <h1 className={cn(baseStyles, className)}>{children}</h1>;
    case 'h2':
      return <h2 className={cn(baseStyles, className)}>{children}</h2>;
    case 'h3':
      return <h3 className={cn(baseStyles, className)}>{children}</h3>;
    case 'h4':
      return <h4 className={cn(baseStyles, className)}>{children}</h4>;
    case 'small':
      return <span className={cn(baseStyles, className)}>{children}</span>;
    default:
      return <p className={cn(baseStyles, className)}>{children}</p>;
  }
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