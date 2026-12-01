import type { ReactNode } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { Colors, Typography } from '@/constants/theme';

export type TextVariant = keyof typeof Typography;

type Props = TextProps & {
  variant?: TextVariant;
  color?: string;
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
  children?: ReactNode;
};

/** Tema tipografisini uygulayan metin bileşeni. */
export function AppText({
  variant = 'body',
  color = Colors.cream,
  weight,
  align,
  style,
  children,
  ...rest
}: Props) {
  return (
    <Text
      {...rest}
      style={[Typography[variant], { color }, weight ? { fontWeight: weight } : null, align ? { textAlign: align } : null, style]}>
      {children}
    </Text>
  );
}
