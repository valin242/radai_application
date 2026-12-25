import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from './Card';
import { colors, typography, spacing } from '../theme';

interface EmptyStateProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
  children?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, message, children }) => (
  <Card style={styles.card}>
    <Ionicons name={icon} size={32} color={colors.accent.primary} />
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.message}>{message}</Text>
    {children ? <View style={styles.action}>{children}</View> : null}
  </Card>
);

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  title: {
    ...typography.h3,
    color: colors.text.primary,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  message: {
    ...typography.caption,
    fontWeight: '400',
    color: colors.text.secondary,
    marginTop: spacing.xs,
    textAlign: 'center',
    maxWidth: 300,
  },
  action: {
    marginTop: spacing.lg,
  },
});
