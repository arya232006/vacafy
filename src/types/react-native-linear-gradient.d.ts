// src/types/react-native-linear-gradient.d.ts
declare module 'react-native-linear-gradient' {
  import React from 'react';
  import { ViewProps } from 'react-native';

  interface LinearGradientProps extends ViewProps {
    colors: string[];
    start?: { x: number; y: number };
    end?: { x: number; y: number };
    locations?: number[];
    useAngle?: boolean;
    angle?: number;
    angleCenter?: { x: number; y: number };
  }

  const LinearGradient: React.ComponentType<LinearGradientProps>;
  export default LinearGradient;
}