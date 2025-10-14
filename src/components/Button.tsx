// src/components/Button.tsx
import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ai' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: any;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  style,
}: ButtonProps) {
  const buttonStyle = [
    styles.base,
    styles[variant],
    styles[`${size}Button`],
    (disabled || loading) && styles.disabled,
    style,
  ];
  
  const textStyle = [
    styles.text,
    styles[`${variant}Text`],
    styles[`${size}Text`],
  ];
  
  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator 
          size="small" 
          color={variant === 'outline' || variant === 'ghost' ? '#6b7280' : 'white'} 
        />
      ) : (
        <>
          {icon && <Text style={{ marginRight: 8 }}>{icon}</Text>}
          <Text style={textStyle}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  primary: { backgroundColor: '#0b5cff' },
  secondary: { backgroundColor: '#ff6b35' },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#0b5cff' },
  ai: { backgroundColor: '#8b5cf6' },
  ghost: { backgroundColor: 'transparent' },
  
  smButton: { paddingHorizontal: 12, paddingVertical: 8 },
  mdButton: { paddingHorizontal: 16, paddingVertical: 12 },
  lgButton: { paddingHorizontal: 24, paddingVertical: 16 },
  
  text: { fontWeight: '600' },
  primaryText: { color: 'white' },
  secondaryText: { color: 'white' },
  outlineText: { color: '#0b5cff' },
  aiText: { color: 'white' },
  ghostText: { color: '#374151' },
  
  smText: { fontSize: 14 },
  mdText: { fontSize: 16 },
  lgText: { fontSize: 18 },
  
  disabled: { opacity: 0.5 },
});