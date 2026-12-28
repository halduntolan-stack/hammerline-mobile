import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
  type StyleProp,
} from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

import { AppText } from './text';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  secure?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export function TextField({ label, error, hint, secure = false, containerStyle, style, ...rest }: Props) {
  const { t } = useI18n();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <AppText variant="label" color={focused ? Colors.gold : Colors.creamFaint}>
        {label}
      </AppText>
      <View
        style={[
          styles.inputRow,
          focused && styles.inputRowFocused,
          Boolean(error) && styles.inputRowError,
        ]}>
        <TextInput
          {...rest}
          style={[styles.input, style]}
          placeholderTextColor="rgba(23,19,15,0.3)"
          secureTextEntry={hidden}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          accessibilityLabel={label}
        />
        {secure ? (
          <Pressable onPress={() => setHidden((value) => !value)} hitSlop={10} accessibilityRole="button">
            <AppText variant="tiny" color={Colors.creamFaint} weight="700">
              {t(hidden ? 'common.show' : 'common.hide').toUpperCase()}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="tiny" color={Colors.danger}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="tiny" color={Colors.creamFaint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6, marginBottom: Spacing.md },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(23,19,15,0.04)',
    borderWidth: 1,
    borderColor: Colors.navyLine,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
  },
  inputRowFocused: { borderColor: 'rgba(201,162,39,0.55)', backgroundColor: 'rgba(201,162,39,0.05)' },
  inputRowError: { borderColor: 'rgba(224,97,79,0.65)' },
  input: {
    minWidth: 0,
    flex: 1,
    color: Colors.cream,
    fontSize: Typography.body.fontSize,
    paddingVertical: Spacing.sm,
  },
});
