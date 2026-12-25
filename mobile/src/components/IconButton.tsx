import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius } from '../theme';

interface IconButtonProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  /** Read out by screen readers, since the button shows only an icon */
  label: string;
  onPress: () => void;
  /** Ghost and onNavy are bare icons, for white and navy backgrounds */
  variant?: 'primary' | 'secondary' | 'ghost' | 'onNavy';
  disabled?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  label,
  onPress,
  variant = 'secondary',
  disabled = false,
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    hitSlop={6}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
    style={({ pressed }) => [
      styles.base,
      styles[variant],
      pressed && styles.pressed,
      disabled && styles.disabled,
    ]}
  >
    <Ionicons
      name={icon}
      size={variant === 'ghost' ? 18 : variant === 'onNavy' ? 30 : 22}
      color={
        variant === 'primary' || variant === 'onNavy'
          ? colors.onAccent.primary
          : variant === 'ghost'
            ? colors.text.secondary
            : colors.accent.primary
      }
    />
  </Pressable>
);

const styles = StyleSheet.create({
  base: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.accent.primary,
  },
  secondary: {
    backgroundColor: colors.background.field,
    borderWidth: 1,
    borderColor: colors.border,
  },
  onNavy: {},
  ghost: {
    width: 32,
    height: 32,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
});
