// src/components/Card.tsx
import React from 'react';
import { cn } from '../lib/utils';

type CardVariant = 'default' | 'ai' | 'attraction' | 'elevated';

interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

const variantStyles = {
  default: 'bg-white border border-gray-200',
  ai: 'bg-purple-50 border border-purple-200',
  attraction: 'bg-white shadow-lg border border-gray-100',
  elevated: 'bg-white shadow-md border border-gray-100'
};

export default function Card({
  children,
  variant = 'default',
  onClick,
  className,
  style
}: CardProps) {
  const baseStyles = 'rounded-xl p-4 mb-4';
  const variantStyle = variantStyles[variant];
  const interactiveStyles = onClick ? 'cursor-pointer hover:shadow-lg transition-shadow duration-200' : '';

  if (onClick) {
    return (
      <div
        className={cn(baseStyles, variantStyle, interactiveStyles, className)}
        onClick={onClick}
        style={style}
      >
        {children}
      </div>
    );
  }

  return (
    <div className={cn(baseStyles, variantStyle, className)} style={style}>
      {children}
    </div>
  );
}