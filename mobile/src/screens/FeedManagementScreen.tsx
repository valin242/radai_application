import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApiCall } from '../hooks/useApiCall';
import { feedsApi, Feed, PopularFeed } from '../utils/apiClient';
import {
  BentoGrid,
  BentoItem,
  Button,
  Card,
  EmptyState,
  IconButton,
  Notice,
  OptionCard,
  Screen,
  ScreenHeader,
  StatCard,
  TextField,
} from '../components';
import { colors, typography, spacing, layout } from '../theme';
import { formatDay, hostName } from '../utils/format';

interface Message {
  tone: 'error' | 'success';
  text: string;
}

export default function FeedManagementScreen() {
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [popularFeeds, setPopularFeeds] = useState<PopularFeed[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showPopularFeeds, setShowPopularFeeds] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [popularError, setPopularError] = useState('');
  /** URL being added, or id of the feed being removed */
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const { makeApiCall } = useApiCall();

  useEffect(() => {
    loadFeeds();
    loadPopularFeeds();
  }, []);

  const loadFeeds = async () => {
    try {
      const result = await makeApiCall(() => feedsApi.list(), { showExpiredAlert: true });
      if (result) {
        setFeeds(result.feeds);
      }
    } catch (error) {
      console.error('Failed to load feeds:', error);
      setMessage({ tone: 'error', text: 'Your feeds could not be loaded.' });
    } finally {
      setLoaded(true);
    }
  };

  const loadPopularFeeds = async () => {
    try {
      const result = await makeApiCall(() => feedsApi.listPopular(), { showExpiredAlert: true });
      if (result) {
        setPopularFeeds(result.feeds);
      }
    } catch (error) {
      console.error('Failed to load popular feeds:', error);
    }
  };

  /** Resolves to false when the feed could not be added */
  const addFeed = async (url: string): Promise<boolean> => {
    setBusy(url);
    try {
      const result = await makeApiCall(() => feedsApi.add(url), { showExpiredAlert: true });
      if (!result) return false;
      await loadFeeds();
      return true;
    } catch (error) {
      console.error('Failed to add feed:', error);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const handleAddFeed = async () => {
    const url = newFeedUrl.trim();
    if (!url) return;
    try {
      new URL(url);
    } catch {
      setMessage({ tone: 'error', text: 'Enter a full address, starting with https://' });
      return;
    }

    if (await addFeed(url)) {
      setNewFeedUrl('');
      setMessage({ tone: 'success', text: `${hostName(url)} added.` });
    } else {
      setMessage({
        tone: 'error',
        text: 'This feed could not be added. Check that the address is an RSS feed you do not have yet.',
      });
    }
  };

  const handleAddPopularFeed = async (feed: PopularFeed) => {
    setPopularError('');
    if (!(await addFeed(feed.url))) {
      setPopularError(`${feed.name} could not be added. Please try again.`);
    }
  };

  const handleDeleteFeed = async (feedId: string) => {
    setBusy(feedId);
    try {
      const result = await makeApiCall(() => feedsApi.delete(feedId), { showExpiredAlert: true });
      if (result) {
        setMessage(null);
        await loadFeeds();
      }
    } catch (error) {
      console.error('Failed to delete feed:', error);
      setMessage({ tone: 'error', text: 'This feed could not be removed. Please try again.' });
    } finally {
      setBusy(null);
      setConfirmingId(null);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFeeds();
    setRefreshing(false);
  };

  const openPopularFeeds = () => {
    setPopularError('');
    setShowPopularFeeds(true);
  };

  const renderFeed = (feed: Feed) => {
    const popular = popularFeeds.find((item) => item.url === feed.url);
    const name = popular?.name ?? hostName(feed.url);

    if (confirmingId === feed.feed_id) {
      return (
        <Card style={styles.feedCard}>
          <Text style={styles.feedName} numberOfLines={2}>
            Remove {name}?
          </Text>
          <View style={styles.confirmButtons}>
            <Button
              title="Remove"
              size="small"
              onPress={() => handleDeleteFeed(feed.feed_id)}
              loading={busy === feed.feed_id}
            />
            <Button
              title="Keep"
              size="small"
              variant="secondary"
              onPress={() => setConfirmingId(null)}
              disabled={busy === feed.feed_id}
            />
          </View>
        </Card>
      );
    }

    return (
      <Card style={styles.feedCard}>
        <View>
          <Text style={styles.feedName} numberOfLines={2}>
            {name}
          </Text>
          <Text style={[styles.feedDetail, popular && styles.feedCategory]} numberOfLines={1}>
            {popular ? popular.category : feed.url.replace(/^https?:\/\/(www\.)?/, '')}
          </Text>
        </View>
        <View style={styles.feedFooter}>
          <Text style={styles.feedDate}>Added {formatDay(feed.created_at).toLowerCase()}</Text>
          <IconButton
            icon="trash-outline"
            label={`Remove ${name}`}
            variant="ghost"
            onPress={() => setConfirmingId(feed.feed_id)}
          />
        </View>
      </Card>
    );
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.accent.primary}
        />
      }
    >
      <ScreenHeader title="Feeds" subtitle="The sources behind your briefings" />
      {message ? <Notice tone={message.tone} message={message.text} /> : null}

      <BentoGrid>
        <BentoItem>
          <Card tone="navy" onPress={openPopularFeeds} accessibilityLabel="Browse popular feeds">
            <Ionicons
              name="compass-outline"
              size={20}
              color={colors.onAccent.secondary}
              style={styles.browseIcon}
            />
            <Text style={styles.browseTitle}>Browse popular feeds</Text>
          </Card>
        </BentoItem>
        <BentoItem>
          <StatCard icon="newspaper-outline" value={feeds.length} label="Following" />
        </BentoItem>
        <BentoItem span={2}>
          <Card>
            <Text style={styles.cardTitle}>Add your own</Text>
            <View style={styles.addRow}>
              <TextField
                placeholder="RSS feed address"
                value={newFeedUrl}
                onChangeText={setNewFeedUrl}
                onSubmitEditing={handleAddFeed}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                editable={!busy}
              />
              <IconButton
                icon="add"
                label="Add feed"
                variant="primary"
                onPress={handleAddFeed}
                disabled={!!busy || !newFeedUrl.trim()}
              />
            </View>
          </Card>
        </BentoItem>
      </BentoGrid>

      <Text style={styles.sectionTitle}>Your feeds</Text>
      {!loaded ? (
        <ActivityIndicator size="large" color={colors.accent.primary} style={styles.loading} />
      ) : feeds.length === 0 ? (
        <EmptyState
          icon="newspaper-outline"
          title="No feeds yet"
          message="Follow at least one feed so there is news to build a briefing from."
        />
      ) : (
        <BentoGrid>
          {feeds.map((feed) => (
            <BentoItem key={feed.feed_id}>{renderFeed(feed)}</BentoItem>
          ))}
        </BentoGrid>
      )}

      <Modal
        visible={showPopularFeeds}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPopularFeeds(false)}
      >
        {/* A modal is its own window, so it needs its own safe area */}
        <SafeAreaProvider>
          <SafeAreaView style={styles.modal} edges={['top']}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} accessibilityRole="header">
                Popular feeds
              </Text>
              <Button title="Done" size="small" onPress={() => setShowPopularFeeds(false)} />
            </View>
            <ScrollView contentContainerStyle={styles.modalContent}>
              {popularError ? <Notice message={popularError} /> : null}
              {popularFeeds.length === 0 ? (
                <Notice
                  message="Popular feeds could not be loaded."
                  actionLabel="Try again"
                  onAction={loadPopularFeeds}
                />
              ) : null}
              <BentoGrid>
                {popularFeeds.map((feed) => {
                  const added = feeds.some((item) => item.url === feed.url);
                  return (
                    <BentoItem key={feed.feed_id}>
                      <OptionCard
                        title={feed.name}
                        category={feed.category}
                        description={feed.description}
                        selected={added}
                        onPress={() => handleAddPopularFeed(feed)}
                        disabled={added || !!busy}
                        loading={busy === feed.url}
                      />
                    </BentoItem>
                  );
                })}
              </BentoGrid>
            </ScrollView>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  browseIcon: {
    marginBottom: spacing.md,
  },
  browseTitle: {
    ...typography.h3,
    color: colors.onAccent.primary,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  addRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    marginTop: spacing.xxl,
    marginBottom: spacing.md,
  },
  loading: {
    marginTop: spacing.xl,
  },
  feedCard: {
    minHeight: 124,
    justifyContent: 'space-between',
  },
  feedName: {
    ...typography.h3,
    color: colors.text.primary,
  },
  feedDetail: {
    ...typography.small,
    color: colors.text.secondary,
    marginTop: 2,
  },
  feedCategory: {
    textTransform: 'capitalize',
  },
  feedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: -6,
    marginBottom: -6,
  },
  feedDate: {
    ...typography.small,
    color: colors.text.secondary,
    flexShrink: 1,
  },
  confirmButtons: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  modal: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  modalHeader: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.pagePadding,
    paddingVertical: spacing.md,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.text.primary,
  },
  modalContent: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.pagePadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
});
