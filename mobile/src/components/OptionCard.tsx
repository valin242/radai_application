import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from './Card';
import { colors, typography, spacing } from '../theme';

interface OptionCardProps {
  title: string;
  category?: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}

/** A card that can be picked, such as a topic or a feed */
export const OptionCard: React.FC<OptionCardProps> = ({
  title,
  category,
  description,
  selected,
  onPress,
  disabled,
  loading,
}) => (
  <Card
    selected={selected}
    onPress={onPress}
    disabled={disabled || loading}
    accessibilityRole="checkbox"
    accessibilityLabel={[title, category, description].filter(Boolean).join(', ')}
  >
    {/* On its own row, so long names such as "Entertainment" get the card's full width */}
    <View style={styles.status}>
      {loading ? (
        <ActivityIndicator size="small" color={colors.accent.primary} />
      ) : (
        <Ionicons
          name={selected ? 'checkmark-circle' : 'add-circle-outline'}
          size={22}
          color={selected ? colors.accent.primary : colors.text.secondary}
        />
      )}
    </View>
    <Text style={styles.title}>{title}</Text>
    {category ? <Text style={styles.category}>{category}</Text> : null}
    {description ? (
      <Text style={styles.description} numberOfLines={4}>
        {description}
      </Text>
    ) : null}
  </Card>
);

const styles = StyleSheet.create({
  status: {
    height: 22,
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    ...typography.h3,
    color: colors.text.primary,
  },
  category: {
    ...typography.small,
    fontWeight: '600',
    color: colors.accent.primary,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  description: {
    ...typography.small,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
});
