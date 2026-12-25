import React from 'react';
import { Pressable, View, StyleSheet, ViewStyle, StyleProp, AccessibilityRole } from 'react-native';
import { colors, borderRadius, layout, shadows } from '../theme';

interface CardProps {
  children: React.ReactNode;
  /** Use navy for the single most important card on a screen */
  tone?: 'default' | 'navy';
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  style?: StyleProp<ViewStyle>;
}

export const Card: React.FC<CardProps> = ({
  children,
  tone = 'default',
  selected = false,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityRole = 'button',
  style,
}) => {
  const cardStyle = [
    styles.card,
    tone === 'navy' && styles.navy,
    selected && styles.selected,
    style,
  ];

  if (!onPress) {
    return <View style={cardStyle}>{children}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{
        disabled,
        ...(accessibilityRole === 'checkbox' ? { checked: selected } : null),
      }}
      style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexGrow: 1, // Fill the grid cell, so cards in a row share one height
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'transparent', // Only a selected card shows its outline
    boxShadow: shadows.card,
    padding: layout.cardPadding,
  },
  navy: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  selected: {
    backgroundColor: colors.background.selected,
    borderColor: colors.accent.primary,
  },
  pressed: {
    opacity: 0.8,
  },
});
