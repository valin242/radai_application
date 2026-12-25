import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApiCall } from '../hooks/useApiCall';
import { episodesApi, Episode } from '../utils/apiClient';
import {
  BentoGrid,
  BentoItem,
  Card,
  EmptyState,
  Notice,
  PlayButton,
  ScreenHeader,
  StatCard,
  StoryList,
  Waveform,
  useBentoColumns,
} from '../components';
import { colors, typography, spacing, layout } from '../theme';
import {
  briefingTitle,
  formatDay,
  formatDuration,
  formatLongDate,
  formatTimeOfDay,
  pluralize,
} from '../utils/format';

export default function EpisodeListScreen({ navigation }: any) {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const { makeApiCall } = useApiCall();
  const insets = useSafeAreaInsets();
  const columns = useBentoColumns();

  useEffect(() => {
    loadEpisodes();
  }, []);

  const loadEpisodes = async () => {
    try {
      const result = await makeApiCall(() => episodesApi.list(), { showExpiredAlert: true });
      if (result) {
        setEpisodes(result.episodes);
      }
      setFailed(false);
    } catch (error) {
      console.error('Failed to load episodes:', error);
      setFailed(true);
    } finally {
      setLoaded(true);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadEpisodes();
    setRefreshing(false);
  };

  // The player gets the whole list, so it can skip to the next or previous briefing
  const openEpisode = (episode: Episode) => {
    navigation.navigate('AudioPlayer', { episodes, index: episodes.indexOf(episode) });
  };

  if (!loaded) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  const [latest, ...earlier] = episodes;
  const latestStories = latest?.articles ?? [];

  const header = (
    <>
      <ScreenHeader title="Your briefings" subtitle={formatLongDate(new Date())} />
      {failed ? (
        <Notice
          message="Your briefings could not be loaded."
          actionLabel="Try again"
          onAction={loadEpisodes}
        />
      ) : null}

      {latest ? (
        <BentoGrid>
          <BentoItem span={2}>
            <Card
              tone="navy"
              onPress={() => openEpisode(latest)}
              accessibilityLabel={`Play ${briefingTitle(latest.created_at)}`}
              style={styles.latest}
            >
              <View>
                <Text style={styles.latestTitle}>{briefingTitle(latest.created_at)}</Text>
                <Text style={styles.latestTime}>Ready at {formatTimeOfDay(latest.created_at)}</Text>
              </View>
              <View style={styles.latestAction}>
                <PlayButton size="medium" tone="white" />
                <Text style={styles.latestActionText}>Listen now</Text>
                <View style={styles.latestWaveform}>
                  <Waveform isPlaying={false} compact />
                </View>
              </View>
            </Card>
          </BentoItem>
          <BentoItem>
            <StatCard
              icon="time-outline"
              value={formatDuration(latest.duration_minutes)}
              label="Listening time"
            />
          </BentoItem>
          <BentoItem>
            <StatCard icon="newspaper-outline" value={latestStories.length} label="Stories" />
          </BentoItem>
          {latestStories.length > 0 ? (
            <BentoItem span={2} wideSpan={4}>
              <Card>
                <Text style={styles.cardTitle}>In this briefing</Text>
                <StoryList stories={latestStories} limit={4} />
              </Card>
            </BentoItem>
          ) : null}
        </BentoGrid>
      ) : failed ? null : (
        <EmptyState
          icon="radio-outline"
          title="No briefings yet"
          message="A new one is made every day from the feeds you follow."
        />
      )}

      {earlier.length > 0 ? <Text style={styles.sectionTitle}>Earlier</Text> : null}
    </>
  );

  return (
    <FlatList
      // The number of columns can only change on a new list
      key={columns}
      numColumns={columns}
      style={styles.page}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
      data={earlier}
      keyExtractor={(item) => item.episode_id}
      ListHeaderComponent={header}
      columnWrapperStyle={styles.row}
      renderItem={({ item }) => (
        <BentoItem>
          <Card
            onPress={() => openEpisode(item)}
            accessibilityLabel={`Play ${briefingTitle(item.created_at)}`}
          >
            <Text style={styles.episodeDay}>{formatDay(item.created_at)}</Text>
            <Text style={styles.episodeTime}>{formatTimeOfDay(item.created_at)}</Text>
            <View style={styles.episodeFooter}>
              <View style={styles.episodeMeta}>
                <Text style={styles.episodeMetaText}>{formatDuration(item.duration_minutes)}</Text>
                <Text style={styles.episodeMetaText}>
                  {pluralize(item.articles?.length ?? 0, 'story', 'stories')}
                </Text>
              </View>
              <PlayButton size="small" />
            </View>
          </Card>
        </BentoItem>
      )}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.accent.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  content: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.pagePadding,
    paddingBottom: spacing.xl,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
  row: {
    marginHorizontal: -layout.gap / 2,
  },
  latest: {
    justifyContent: 'space-between',
    gap: spacing.xl,
    padding: spacing.lg,
  },
  latestTitle: {
    ...typography.h1,
    color: colors.onAccent.primary,
  },
  latestTime: {
    ...typography.caption,
    color: colors.onAccent.secondary,
    marginTop: spacing.xs,
  },
  latestAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  latestActionText: {
    ...typography.h3,
    color: colors.onAccent.primary,
  },
  latestWaveform: {
    flex: 1,
    height: 56,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    marginTop: spacing.xxl,
    marginBottom: spacing.md,
  },
  episodeDay: {
    ...typography.h3,
    color: colors.text.primary,
  },
  episodeTime: {
    ...typography.small,
    color: colors.text.secondary,
  },
  episodeFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  episodeMeta: {
    flexShrink: 1,
  },
  episodeMetaText: {
    ...typography.small,
    color: colors.text.secondary,
  },
});
