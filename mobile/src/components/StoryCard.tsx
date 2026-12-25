import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Story } from '../utils/apiClient';
import { formatDay, formatTimeOfDay, hostName } from '../utils/format';
import { colors, typography, spacing, borderRadius, layout } from '../theme';

const publishedLabel = (date: string) => {
  const day = formatDay(date);
  return day === 'Today' ? formatTimeOfDay(date) : day;
};

interface StoryCardProps {
  story: Story;
  /** Name of the feed. Its address is shown when left out. */
  sourceName?: string;
}

/** See-through card for the navy player. Pressing it opens the rest of a long summary. */
export const StoryCard: React.FC<StoryCardProps> = ({ story, sourceName }) => {
  const [open, setOpen] = useState(false);
  const source = sourceName ?? (story.feed_url ? hostName(story.feed_url) : '');

  return (
    <Pressable
      onPress={() => setOpen(!open)}
      disabled={!story.summary}
      accessibilityRole={story.summary ? 'button' : 'text'}
      accessibilityState={story.summary ? { expanded: open } : undefined}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {source ? (
        <View style={styles.sourceRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {source.replace(/^the /i, '').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.source} numberOfLines={1}>
            {source}
          </Text>
          {story.published_at ? (
            <Text style={styles.time}>{publishedLabel(story.published_at)}</Text>
          ) : null}
        </View>
      ) : null}
      <Text style={styles.title}>{story.title}</Text>
      {story.summary ? (
        <Text style={styles.summary} numberOfLines={open ? undefined : 3}>
          {story.summary}
        </Text>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    padding: layout.cardPadding,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.onAccent.card,
  },
  pressed: {
    opacity: 0.8,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 12,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent.primary,
  },
  badgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.onAccent.primary,
  },
  source: {
    ...typography.caption,
    flex: 1,
    fontWeight: '600',
    color: colors.text.primary,
  },
  time: {
    ...typography.small,
    color: colors.text.secondary,
  },
  title: {
    ...typography.h3,
    lineHeight: 23,
    color: colors.text.primary,
  },
  summary: {
    ...typography.caption,
    fontWeight: '400',
    lineHeight: 21,
    color: colors.text.primary,
    marginTop: spacing.sm,
  },
});
