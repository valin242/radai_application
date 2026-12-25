import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { colors, typography, spacing, borderRadius } from '../theme';
import {
  BentoGrid,
  BentoItem,
  Card,
  IconButton,
  Notice,
  Screen,
  ScreenHeader,
  StatCard,
  TextField,
} from '../components';
import { preferencesApi, onboardingApi, statisticsApi } from '../utils/apiClient';

interface Topic {
  id: string;
  name: string;
  description: string;
}

export default function PreferencesScreen() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);

  // User preferences
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [customKeywords, setCustomKeywords] = useState<string[]>([]);
  const [relevanceThreshold, setRelevanceThreshold] = useState(25);
  const [newKeyword, setNewKeyword] = useState('');
  const [error, setError] = useState('');

  // Statistics
  const [stats, setStats] = useState<any>({
    totalArticles: 0,
    includedArticles: 0,
    filteredOutArticles: 0,
    inclusionPercentage: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [topicsData, prefsData, statsData] = await Promise.all([
        onboardingApi.getTopics(),
        preferencesApi.get(),
        statisticsApi.getFiltering().catch(() => null),
      ]);

      setTopics(topicsData.topics);
      setSelectedTopics(prefsData.selectedTopics || []);
      setCustomKeywords(prefsData.customKeywords || []);
      setRelevanceThreshold(prefsData.relevanceThreshold ?? 25);
      if (statsData) {
        setStats(statsData);
      }
    } catch (error) {
      console.error('Failed to load preferences:', error);
      setError('Your preferences could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  const toggleTopic = async (topicId: string) => {
    const currentTopics = selectedTopics || [];
    const newTopics = currentTopics.includes(topicId)
      ? currentTopics.filter((id) => id !== topicId)
      : [...currentTopics, topicId];

    if (newTopics.length === 0) {
      setError('Keep at least one topic selected.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      await preferencesApi.updateTopics(newTopics);
      setSelectedTopics(newTopics);
    } catch (error) {
      console.error('Failed to update topics:', error);
      setError('Your topics could not be updated. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const addKeyword = async () => {
    if (!newKeyword.trim()) return;

    try {
      setSaving(true);
      setError('');
      await preferencesApi.addKeyword(newKeyword.trim());
      setCustomKeywords([...customKeywords, newKeyword.trim()]);
      setNewKeyword('');
    } catch (error) {
      console.error('Failed to add keyword:', error);
      setError('The keyword could not be added. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const removeKeyword = async (keyword: string) => {
    try {
      setSaving(true);
      setError('');
      await preferencesApi.removeKeyword(keyword);
      setCustomKeywords(customKeywords.filter((k) => k !== keyword));
    } catch (error) {
      console.error('Failed to remove keyword:', error);
      setError('The keyword could not be removed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateThreshold = async (value: number) => {
    try {
      await preferencesApi.updateThreshold(Math.round(value));
      setRelevanceThreshold(Math.round(value));
    } catch (error) {
      console.error('Failed to update threshold:', error);
      setError('The threshold could not be updated. Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  const thresholdHint =
    relevanceThreshold < 20
      ? 'Includes more articles, some only loosely related'
      : relevanceThreshold <= 40
        ? 'A balance of quantity and relevance'
        : 'Only articles that closely match your topics';

  return (
    <Screen>
      <ScreenHeader title="Preferences" subtitle="Choose what makes it into your briefings" />
      {error ? <Notice message={error} /> : null}

      <BentoGrid>
        {stats.totalArticles === 0 ? (
          <BentoItem span={2} wideSpan={4}>
            <Card>
              <Text style={styles.cardTitle}>Filtering results</Text>
              <Text style={styles.cardDescription}>
                After your first briefing, you will see here how many articles were kept.
              </Text>
            </Card>
          </BentoItem>
        ) : (
          <>
            <BentoItem>
              <StatCard
                tone="navy"
                icon="funnel-outline"
                value={`${Math.round(stats.inclusionPercentage ?? 0)}%`}
                label="Articles kept"
              />
            </BentoItem>
            <BentoItem>
              <StatCard icon="documents-outline" value={stats.totalArticles} label="Checked" />
            </BentoItem>
            <BentoItem>
              <StatCard icon="checkmark-outline" value={stats.includedArticles} label="Included" />
            </BentoItem>
            <BentoItem>
              <StatCard icon="close-outline" value={stats.filteredOutArticles} label="Left out" />
            </BentoItem>
          </>
        )}

        <BentoItem span={2} wideSpan={4}>
          <Card>
            <Text style={styles.cardTitle}>Topics</Text>
            <Text style={styles.cardDescription}>Articles about these are kept.</Text>
            <View style={styles.chips}>
              {topics.map((topic) => {
                const selected = selectedTopics.includes(topic.id);
                return (
                  <TouchableOpacity
                    key={topic.id}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => toggleTopic(topic.id)}
                    disabled={saving}
                    accessibilityRole="checkbox"
                    accessibilityLabel={topic.name}
                    accessibilityState={{ checked: selected, disabled: saving }}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {topic.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>
        </BentoItem>

        <BentoItem span={2}>
          <Card>
            <Text style={styles.cardTitle}>Keywords</Text>
            <Text style={styles.cardDescription}>Add anything more specific than a topic.</Text>
            <View style={styles.keywordInput}>
              <TextField
                placeholder="For example, electric cars"
                value={newKeyword}
                onChangeText={setNewKeyword}
                onSubmitEditing={addKeyword}
                editable={!saving}
              />
              <IconButton
                icon="add"
                label="Add keyword"
                variant="primary"
                onPress={addKeyword}
                disabled={!newKeyword.trim() || saving}
              />
            </View>
            {customKeywords.length > 0 && (
              <View style={styles.chips}>
                {customKeywords.map((keyword) => (
                  <View key={keyword} style={[styles.chip, styles.keywordChip]}>
                    <Text style={styles.chipText}>{keyword}</Text>
                    <TouchableOpacity
                      onPress={() => removeKeyword(keyword)}
                      disabled={saving}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${keyword}`}
                    >
                      <Ionicons name="close" size={16} color={colors.text.secondary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </BentoItem>

        <BentoItem span={2}>
          <Card>
            <View style={styles.thresholdHeader}>
              <Text style={styles.cardTitle}>Relevance threshold</Text>
              <Text style={styles.thresholdValue}>{relevanceThreshold}%</Text>
            </View>
            <Text style={styles.cardDescription}>{thresholdHint}</Text>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={100}
              step={5}
              value={relevanceThreshold}
              onValueChange={setRelevanceThreshold}
              onSlidingComplete={updateThreshold}
              minimumTrackTintColor={colors.accent.primary}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.accent.primary}
              accessibilityLabel="Relevance threshold"
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>More articles</Text>
              <Text style={styles.sliderLabel}>More relevant</Text>
            </View>
          </Card>
        </BentoItem>
      </BentoGrid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text.primary,
  },
  cardDescription: {
    ...typography.small,
    color: colors.text.secondary,
    marginTop: 2,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    backgroundColor: colors.background.field,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.full,
    paddingHorizontal: 14,
  },
  chipSelected: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  chipText: {
    ...typography.caption,
    color: colors.text.primary,
  },
  chipTextSelected: {
    color: colors.onAccent.primary,
  },
  keywordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  keywordInput: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  thresholdHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  thresholdValue: {
    ...typography.h2,
    fontVariant: ['tabular-nums'],
    color: colors.accent.primary,
  },
  slider: {
    width: '100%',
    height: 40,
    marginTop: spacing.md,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderLabel: {
    ...typography.small,
    color: colors.text.secondary,
  },
});
