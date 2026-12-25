import React, { useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
} from 'react-native';
import { colors, typography, spacing, borderRadius } from '../theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  /** Shown above the field. Without it, the placeholder names the field for screen readers. */
  label?: string;
}

export const TextField: React.FC<TextFieldProps> = ({ label, onFocus, onBlur, ...inputProps }) => {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.text.secondary}
        accessibilityLabel={label ?? inputProps.placeholder}
        {...inputProps}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, focused && styles.inputFocused]}
      />
    </View>
  );
};

// The navy border already marks focus, so the browser's own outline is not needed
const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    flexShrink: 1,
    flexGrow: 1,
  },
  label: {
    ...typography.caption,
    color: colors.text.primary,
    marginBottom: 6,
  },
  input: {
    height: 48,
    backgroundColor: colors.background.field,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    fontSize: typography.body.fontSize,
    color: colors.text.primary,
    ...noOutline,
  },
  inputFocused: {
    borderColor: colors.accent.primary,
  },
});
