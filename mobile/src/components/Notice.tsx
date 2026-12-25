import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../theme';

interface NoticeProps {
  message: string;
  tone?: 'error' | 'success';
  actionLabel?: string;
  onAction?: () => void;
}

/** Inline message. Unlike Alert, it also shows up in the web version. */
export const Notice: React.FC<NoticeProps> = ({
  message,
  tone = 'error',
  actionLabel,
  onAction,
}) => {
  const color = colors.status[tone];
  return (
    <View
      style={[styles.notice, tone === 'success' ? styles.success : styles.error]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons
        name={tone === 'success' ? 'checkmark-circle' : 'alert-circle'}
        size={20}
        color={color}
      />
      <Text style={[styles.message, { color }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10}>
          <Text style={[styles.action, { color }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  error: {
    backgroundColor: colors.status.errorBackground,
  },
  success: {
    backgroundColor: colors.status.successBackground,
  },
  message: {
    ...typography.caption,
    flex: 1,
  },
  action: {
    ...typography.caption,
    fontWeight: '700',
  },
});
