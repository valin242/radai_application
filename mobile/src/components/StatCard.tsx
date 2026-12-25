import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from './Card';
import { colors, typography, spacing } from '../theme';

interface StatCardProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  value: string | number;
  label: string;
  tone?: 'default' | 'navy';
}

export const StatCard: React.FC<StatCardProps> = ({ icon, value, label, tone = 'default' }) => {
  const navy = tone === 'navy';
  return (
    <Card tone={tone}>
      <Ionicons
        name={icon}
        size={22}
        color={navy ? colors.onAccent.secondary : colors.accent.primary}
        style={styles.icon}
      />
      <Text
        style={[styles.value, navy && styles.valueOnNavy]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[styles.label, navy && styles.labelOnNavy]}>{label}</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  icon: {
    marginBottom: spacing.md,
  },
  value: {
    ...typography.stat,
    color: colors.text.primary,
  },
  valueOnNavy: {
    color: colors.onAccent.primary,
  },
  label: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  labelOnNavy: {
    color: colors.onAccent.secondary,
  },
});
