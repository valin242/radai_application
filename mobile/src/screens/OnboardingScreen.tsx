import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, layout } from '../theme';
import {
  BentoGrid,
  BentoItem,
  Button,
  Card,
  IconButton,
  Notice,
  OptionCard,
  TextField,
} from '../components';
import { onboardingApi, PopularFeed } from '../utils/apiClient';

interface Topic {
  id: string;
  name: string;
  description: string;
}

const STEPS = [
  { title: 'What are you into?', description: 'Pick at least one topic for your briefings.' },
  { title: 'Choose your sources', description: 'Follow popular feeds, or skip and add your own.' },
  { title: 'Add your own feeds', description: 'Optional. Any RSS address works.' },
];

interface OnboardingScreenProps {
  /** Called once onboarding is saved, so the app can move on to the main screens */
  onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [popularFeeds, setPopularFeeds] = useState<PopularFeed[]>([]);

  // User selections
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedFeedIds, setSelectedFeedIds] = useState<string[]>([]);
  const [customFeedUrl, setCustomFeedUrl] = useState('');
  const [customFeedUrls, setCustomFeedUrls] = useState<string[]>([]);
  const [error, setError] = useState('');
  const insets = useSafeAreaInsets();

  useEffect(() => {
    loadOnboardingData();
  }, []);

  const loadOnboardingData = async () => {
    try {
      setLoading(true);
      setError('');
      const [topicsData, feedsData] = await Promise.all([
        onboardingApi.getTopics(),
        onboardingApi.getPopularFeeds(),
      ]);
      setTopics(topicsData.topics);
      setPopularFeeds(feedsData.feeds);
    } catch (error) {
      console.error('Failed to load onboarding data:', error);
      setError('Topics and feeds could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  const toggleTopic = (topicId: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  };

  const toggleFeed = (feedId: string) => {
    setSelectedFeedIds((prev) =>
      prev.includes(feedId) ? prev.filter((id) => id !== feedId) : [...prev, feedId]
    );
  };

  const addCustomFeed = () => {
    const url = customFeedUrl.trim();
    if (url) {
      setCustomFeedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
      setCustomFeedUrl('');
    }
  };

  const removeCustomFeed = (url: string) => {
    setCustomFeedUrls((prev) => prev.filter((u) => u !== url));
  };

  const handleComplete = async () => {
    if (selectedTopics.length === 0) {
      setError('Pick at least one topic.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await onboardingApi.complete({
        topics: selectedTopics,
        feedIds: selectedFeedIds.length > 0 ? selectedFeedIds : undefined,
        customFeedUrls: customFeedUrls.length > 0 ? customFeedUrls : undefined,
      });
      onComplete();
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      setError('Your choices could not be saved. Please try again.');
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return selectedTopics.length > 0;
    return true;
  };

  if (loading && topics.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View
          style={styles.progress}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Step ${step} of ${STEPS.length}`}
        >
          {STEPS.map((_, index) => (
            <View key={index} style={[styles.segment, index < step && styles.segmentDone]} />
          ))}
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {STEPS[step - 1].title}
        </Text>
        <Text style={styles.description}>{STEPS[step - 1].description}</Text>
      </View>

      <ScrollView
        key={step} // Start each step at the top
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <Notice
            message={error}
            actionLabel={topics.length === 0 ? 'Try again' : undefined}
            onAction={loadOnboardingData}
          />
        ) : null}

        {step === 1 && (
          <BentoGrid>
            {topics.map((topic) => (
              <BentoItem key={topic.id}>
                <OptionCard
                  title={topic.name}
                  description={topic.description}
                  selected={selectedTopics.includes(topic.id)}
                  onPress={() => toggleTopic(topic.id)}
                />
              </BentoItem>
            ))}
          </BentoGrid>
        )}

        {step === 2 && (
          <BentoGrid>
            {popularFeeds.map((feed) => (
              <BentoItem key={feed.feed_id}>
                <OptionCard
                  title={feed.name}
                  category={feed.category}
                  description={feed.description}
                  selected={selectedFeedIds.includes(feed.feed_id)}
                  onPress={() => toggleFeed(feed.feed_id)}
                />
              </BentoItem>
            ))}
          </BentoGrid>
        )}

        {step === 3 && (
          <BentoGrid>
            <BentoItem span={2} wideSpan={4}>
              <Card>
                <View style={styles.addRow}>
                  <TextField
                    placeholder="https://example.com/feed.xml"
                    value={customFeedUrl}
                    onChangeText={setCustomFeedUrl}
                    onSubmitEditing={addCustomFeed}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                  />
                  <IconButton
                    icon="add"
                    label="Add feed"
                    variant="primary"
                    onPress={addCustomFeed}
                    disabled={!customFeedUrl.trim()}
                  />
                </View>
              </Card>
            </BentoItem>
            {customFeedUrls.map((url) => (
              <BentoItem key={url} span={2} wideSpan={4}>
                <Card style={styles.customFeed}>
                  <Text style={styles.customFeedUrl} numberOfLines={1}>
                    {url}
                  </Text>
                  <IconButton
                    icon="close"
                    label={`Remove ${url}`}
                    variant="ghost"
                    onPress={() => removeCustomFeed(url)}
                  />
                </Card>
              </BentoItem>
            ))}
          </BentoGrid>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.footerContent}>
          {step > 1 && (
            <Button
              title="Back"
              onPress={() => setStep(step - 1)}
              variant="secondary"
              disabled={loading}
              style={styles.backButton}
            />
          )}
          {step < STEPS.length ? (
            <Button
              title="Next"
              onPress={() => setStep(step + 1)}
              disabled={!canProceed() || loading}
              style={styles.nextButton}
            />
          ) : (
            <Button
              title="Finish"
              onPress={handleComplete}
              disabled={!canProceed()}
              loading={loading}
              style={styles.nextButton}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
  header: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.pagePadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  progress: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: spacing.lg,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  segmentDone: {
    backgroundColor: colors.accent.primary,
  },
  title: {
    ...typography.h1,
    color: colors.text.primary,
  },
  description: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.pagePadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  addRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  customFeed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  customFeedUrl: {
    ...typography.caption,
    color: colors.text.primary,
    flex: 1,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    paddingHorizontal: layout.pagePadding,
  },
  footerContent: {
    width: '100%',
    maxWidth: layout.maxWidth - layout.pagePadding * 2,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: layout.gap,
  },
  backButton: {
    flex: 1,
  },
  nextButton: {
    flex: 2,
  },
});
