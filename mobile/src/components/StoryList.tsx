import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, typography, spacing } from '../theme';

interface StoryListProps {
  stories: Array<{ title: string }>;
  /** Show only this many, with a count of the rest */
  limit?: number;
}

export const StoryList: React.FC<StoryListProps> = ({ stories, limit = stories.length }) => {
  const hidden = stories.length - limit;
  return (
    <View>
      {stories.slice(0, limit).map((story, index) => (
        <View key={index} style={[styles.row, index > 0 && styles.divided]}>
          <Text style={styles.title} numberOfLines={3}>
            {story.title}
          </Text>
        </View>
      ))}
      {hidden > 0 ? <Text style={styles.more}>{hidden} more in this briefing</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    paddingVertical: 14,
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  title: {
    ...typography.body,
    lineHeight: 22,
    color: colors.text.primary,
  },
  more: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
});
