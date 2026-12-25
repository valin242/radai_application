import React, { useState, useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApiCall } from '../hooks/useApiCall';
import { episodesApi, feedsApi, Episode, Story } from '../utils/apiClient';
import {
  BentoGrid,
  BentoItem,
  IconButton,
  Notice,
  PlayButton,
  ProgressBar,
  SpeedButton,
  StoryBackdrop,
  StoryCard,
  Waveform,
} from '../components';
import { colors, typography, spacing, layout } from '../theme';
import { briefingTitle, formatLongDate, pluralize } from '../utils/format';

// Below this the controls would be squeezed, so a shorter window scrolls instead
const MIN_PLAYER_HEIGHT = 580;
// The bar that stays at the top while the stories are in view
const HEADER_HEIGHT = 56;
const HEADER_WAVE_HEIGHT = 44;
const HEADER_PLAY_SIZE = 44;
const PLAY_SIZE = 80; // Size of a large PlayButton

export default function AudioPlayerScreen({ route, navigation }: any) {
  const { episodes, index: startIndex } = route.params as { episodes: Episode[]; index: number };
  const [index, setIndex] = useState(startIndex);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [error, setError] = useState('');
  // What the listener last asked for, so a briefing they skip to starts playing if this one was
  const wantsToPlay = useRef(false);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [screenHeight, setScreenHeight] = useState(useWindowDimensions().height);
  const screenWidth = useWindowDimensions().width;
  // Where the waves and the play button sit before scrolling, measured within the player
  const [waveBox, setWaveBox] = useState({ y: 0, height: 0 });
  const [controlsBox, setControlsBox] = useState({ y: 0, height: 0 });
  const [fullStories, setFullStories] = useState<{ episodeId: string; stories: Story[] }>();
  const [feedNames, setFeedNames] = useState<Record<string, string>>({});
  const { makeApiCall } = useApiCall();
  const scrollY = useRef(new Animated.Value(0)).current;

  const episode = episodes[index];
  const hasNext = index < episodes.length - 1;

  useEffect(() => {
    let current = true;
    let loadedSound: Audio.Sound | null = null;

    const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
      if (!current || !status.isLoaded) return;
      setPosition(status.positionMillis);
      setDuration(status.durationMillis || 0);
      setIsPlaying(status.isPlaying);
      if (status.didJustFinish) wantsToPlay.current = false;
    };

    const loadAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          shouldDuckAndroid: true,
        });
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: episode.audio_url },
          { shouldPlay: false, rate: playbackSpeed, shouldCorrectPitch: true },
          onPlaybackStatusUpdate
        );
        // The listener moved on while this one was still loading
        if (!current) {
          await newSound.unloadAsync();
          return;
        }
        loadedSound = newSound;
        setSound(newSound);
        if (wantsToPlay.current) await newSound.playAsync();
      } catch (error) {
        if (!current) return;
        console.error('Error loading audio:', error);
        setError('The audio could not be loaded.');
      } finally {
        if (current) setIsLoading(false);
      }
    };

    loadAudio();

    return () => {
      current = false;
      loadedSound?.unloadAsync();
    };
    // A change of speed goes to the loaded sound, so it must not load the audio again
  }, [episode.episode_id]);

  useEffect(() => {
    let current = true;
    makeApiCall(() => episodesApi.get(episode.episode_id))
      .then((full) => {
        if (current && full?.articles) {
          setFullStories({ episodeId: episode.episode_id, stories: full.articles });
        }
      })
      // The cards then show only the titles, which came with the list
      .catch((error) => console.error('Error loading the stories:', error));
    return () => {
      current = false;
    };
  }, [episode.episode_id, makeApiCall]);

  // A followed feed is stored without a name, so names come from the popular feeds
  useEffect(() => {
    makeApiCall(() => feedsApi.listPopular())
      .then((popular) => {
        if (popular) {
          setFeedNames(Object.fromEntries(popular.feeds.map((feed) => [feed.url, feed.name])));
        }
      })
      .catch((error) => console.error('Error loading the feed names:', error));
  }, [makeApiCall]);

  const openBriefing = (newIndex: number) => {
    setSound(null);
    setIsPlaying(false);
    setIsLoading(true);
    setPosition(0);
    setDuration(0);
    setError('');
    setIndex(newIndex);
  };

  const handlePlayPause = async () => {
    if (!sound) return;
    wantsToPlay.current = !isPlaying;

    try {
      if (isPlaying) {
        await sound.pauseAsync();
      } else if (duration > 0 && position >= duration) {
        await sound.replayAsync({ rate: playbackSpeed, shouldCorrectPitch: true });
      } else {
        await sound.playAsync();
      }
    } catch (error) {
      console.error('Error toggling playback:', error);
      setError('Playback failed. Please try again.');
    }
  };

  const seekTo = async (millis: number) => {
    if (!sound) return;
    const target = Math.max(0, Math.min(millis, duration));
    // Move at once, so quick repeated presses add up
    setPosition(target);
    try {
      await sound.setPositionAsync(target);
    } catch (error) {
      // iOS cancels a seek when the next one starts, which is what quick presses do
      if (!String(error).includes('interrupted')) console.error('Error seeking:', error);
    }
  };

  // Like other players: go back to the start first, and only then to the previous briefing
  const handlePrevious = () => {
    if (position > 3000 || index === 0) {
      seekTo(0);
    } else {
      openBriefing(index - 1);
    }
  };

  const handleSpeedChange = async (speed: number) => {
    const previous = playbackSpeed;
    setPlaybackSpeed(speed);
    try {
      await sound?.setRateAsync(speed, true);
    } catch (error) {
      console.error('Error changing speed:', error);
      setPlaybackSpeed(previous);
    }
  };

  const formatTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const stories =
    fullStories?.episodeId === episode.episode_id ? fullStories.stories : (episode.articles ?? []);
  const canSeek = !!sound && duration > 0;

  const playerHeight = Math.max(MIN_PLAYER_HEIGHT, screenHeight);
  const headerHeight = insets.top + HEADER_HEIGHT;
  const headerMiddle = insets.top + HEADER_HEIGHT / 2;
  // Scrolling this far puts the stories right below the header
  const collapseAt = playerHeight - headerHeight;

  const waveMiddle = waveBox.y + waveBox.height / 2;
  // The controls are placed within the details, which start where the waves end. Their own page
  // position is not used, as browsers report a layout only when its size changes.
  const playMiddle = waveBox.y + waveBox.height + controlsBox.y + controlsBox.height / 2;
  const measured = waveBox.height > 0 && controlsBox.height > 0;

  const between = (from: number, to: number, outputRange: number[]) =>
    scrollY.interpolate({
      inputRange: [from * collapseAt, to * collapseAt],
      outputRange,
      extrapolate: 'clamp',
    });
  // From a resting place in the player to the middle of the header. Pulling the page down past
  // its top moves the player down, so the pieces follow.
  const toHeader = (middle: number) =>
    scrollY.interpolate({
      inputRange: [-100, 0, collapseAt],
      outputRange: [100, 0, headerMiddle - middle],
      extrapolateRight: 'clamp',
    });

  const showStories = () => scrollRef.current?.scrollTo({ y: collapseAt, animated: true });
  const showPlayer = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  return (
    <View
      style={styles.page}
      onLayout={(event) => setScreenHeight(event.nativeEvent.layout.height)}
    >
      <StatusBar style="light" />
      {/* Fades in with the stories, so the player itself stays a single soft blue */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: between(0.3, 1, [0, 1]) }]}
      >
        <StoryBackdrop width={screenWidth} height={screenHeight} plainHeight={headerHeight} />
      </Animated.View>
      <Animated.ScrollView
        ref={scrollRef}
        style={styles.scroll}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: Platform.OS !== 'web',
        })}
        scrollEventThrottle={16}
        // Rest with either the player or the stories in view, then scroll freely through them
        snapToOffsets={stories.length > 0 ? [0, collapseAt] : undefined}
        snapToEnd={false}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            minHeight: playerHeight,
            paddingTop: headerHeight,
            paddingBottom: insets.bottom + spacing.sm,
            opacity: between(0, 0.5, [1, 0]),
          }}
        >
          {error ? (
            <View style={styles.error}>
              <Notice message={error} />
            </View>
          ) : null}

          <View style={styles.waves} onLayout={(event) => setWaveBox(event.nativeEvent.layout)} />

          <View style={styles.details}>
            <Text style={styles.date}>{formatLongDate(new Date(episode.created_at))}</Text>
            <Text style={styles.title}>{briefingTitle(episode.created_at)}</Text>

            <View style={styles.progress}>
              <ProgressBar
                progress={duration > 0 ? position / duration : 0}
                onSeek={canSeek ? (ratio) => seekTo(ratio * duration) : undefined}
              />
              <View style={styles.times}>
                <Text style={styles.time}>{formatTime(position)}</Text>
                <Text style={styles.time}>
                  {duration > 0 ? `-${formatTime(Math.max(0, duration - position))}` : '--:--'}
                </Text>
              </View>
            </View>

            <View
              style={styles.controls}
              onLayout={(event) => setControlsBox(event.nativeEvent.layout)}
            >
              <Control
                label={index === 0 ? 'Back to the start' : 'Previous briefing'}
                onPress={handlePrevious}
                disabled={index === 0 && !canSeek}
              >
                <Ionicons name="play-skip-back" size={26} color={colors.onAccent.primary} />
              </Control>
              <Control
                label="Back 15 seconds"
                onPress={() => seekTo(position - 15000)}
                disabled={!canSeek}
              >
                <MaterialCommunityIcons
                  name="rewind-15"
                  size={36}
                  color={colors.onAccent.primary}
                />
              </Control>
              <View style={styles.playSpace} />
              <Control
                label="Forward 30 seconds"
                onPress={() => seekTo(position + 30000)}
                disabled={!canSeek}
              >
                <MaterialCommunityIcons
                  name="fast-forward-30"
                  size={36}
                  color={colors.onAccent.primary}
                />
              </Control>
              <Control
                label="Next briefing"
                onPress={() => openBriefing(index + 1)}
                disabled={!hasNext}
              >
                <Ionicons name="play-skip-forward" size={26} color={colors.onAccent.primary} />
              </Control>
            </View>

            <SpeedButton speed={playbackSpeed} onChange={handleSpeedChange} />
          </View>

          {stories.length > 0 ? (
            <Pressable
              style={styles.storiesHint}
              onPress={showStories}
              accessibilityRole="button"
              accessibilityLabel="Show what is in this briefing"
            >
              <Ionicons name="chevron-up" size={20} color={colors.onAccent.primary} />
              <Text style={styles.storiesHintText}>
                {pluralize(stories.length, 'story', 'stories')}
              </Text>
            </Pressable>
          ) : null}
        </Animated.View>

        {stories.length > 0 ? (
          <View
            style={[
              styles.stories,
              {
                minHeight: screenHeight - headerHeight,
                paddingBottom: insets.bottom + layout.pagePadding,
              },
            ]}
          >
            <Text style={styles.storiesTitle}>In this briefing</Text>
            <BentoGrid>
              {stories.map((story, storyIndex) => (
                <BentoItem key={story.article_id ?? storyIndex} span={2}>
                  <StoryCard story={story} sourceName={feedNames[story.feed_url ?? '']} />
                </BentoItem>
              ))}
            </BentoGrid>
          </View>
        ) : null}
      </Animated.ScrollView>

      {/* Hides the stories as they pass under the header. Pressing it goes back to the player. */}
      <Animated.View
        style={[styles.header, { height: headerHeight, opacity: between(0.85, 1, [0, 1]) }]}
      >
        <Pressable style={styles.headerPress} onPress={showPlayer} accessible={false} />
      </Animated.View>

      {measured ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floatingWaves,
              {
                top: waveBox.y,
                height: waveBox.height,
                opacity: between(0.55, 0.85, [1, 0]),
                transform: [
                  { translateY: toHeader(waveMiddle) },
                  { scaleY: between(0, 1, [1, HEADER_HEIGHT / waveBox.height]) },
                ],
              },
            ]}
          >
            <Waveform isPlaying={isPlaying} />
          </Animated.View>
          {/* Squeezed waves turn into hairlines, so a small set takes over on the way up */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.headerWaves,
              {
                top: waveMiddle - HEADER_WAVE_HEIGHT / 2,
                opacity: between(0.6, 0.9, [0, 1]),
                transform: [{ translateY: toHeader(waveMiddle) }],
              },
            ]}
          >
            <Waveform isPlaying={isPlaying} compact background={colors.accent.soft} />
          </Animated.View>
          <Animated.View
            style={[
              styles.floatingPlay,
              {
                top: playMiddle - PLAY_SIZE / 2,
                left: (screenWidth - PLAY_SIZE) / 2,
                transform: [
                  {
                    translateX: between(0, 1, [
                      0,
                      screenWidth / 2 - layout.pagePadding - HEADER_PLAY_SIZE / 2,
                    ]),
                  },
                  { translateY: toHeader(playMiddle) },
                  { scale: between(0, 1, [1, HEADER_PLAY_SIZE / PLAY_SIZE]) },
                ],
              },
            ]}
          >
            <PlayButton
              isPlaying={isPlaying}
              loading={isLoading}
              onPress={handlePlayPause}
              tone="white"
            />
          </Animated.View>
        </>
      ) : null}

      <View style={[styles.back, { top: headerMiddle - 24 }]}>
        <IconButton
          icon="chevron-back"
          label="Back"
          variant="onNavy"
          onPress={() => navigation.goBack()}
        />
      </View>
    </View>
  );
}

interface ControlProps {
  label: string;
  onPress: () => void;
  disabled: boolean;
  children: React.ReactNode;
}

const Control = ({ label, onPress, disabled, children }: ControlProps) => (
  <TouchableOpacity
    style={[styles.control, disabled && styles.controlDisabled]}
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
  >
    {children}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  page: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: colors.accent.soft,
  },
  scroll: {
    flex: 1,
  },
  back: {
    position: 'absolute',
    left: spacing.sm, // The arrow sits in the middle of a larger touch area
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.accent.soft,
    borderBottomWidth: 1,
    borderBottomColor: colors.onAccent.track,
  },
  headerPress: {
    flex: 1,
  },
  floatingWaves: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  headerWaves: {
    position: 'absolute',
    left: 56,
    right: layout.pagePadding + HEADER_PLAY_SIZE + spacing.sm,
    height: HEADER_WAVE_HEIGHT,
  },
  floatingPlay: {
    position: 'absolute',
    width: PLAY_SIZE,
    height: PLAY_SIZE,
  },
  playSpace: {
    width: PLAY_SIZE,
    height: PLAY_SIZE,
  },
  error: {
    paddingHorizontal: layout.pagePadding,
    paddingTop: spacing.sm,
  },
  waves: {
    flex: 1,
    minHeight: 160,
  },
  details: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.pagePadding,
    paddingTop: spacing.md,
  },
  storiesHint: {
    alignItems: 'center',
    alignSelf: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  storiesHintText: {
    ...typography.caption,
    color: colors.onAccent.primary,
  },
  stories: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.pagePadding,
    paddingTop: spacing.lg,
  },
  storiesTitle: {
    ...typography.h2,
    color: colors.onAccent.primary,
    marginBottom: spacing.md,
  },
  date: {
    ...typography.caption,
    color: colors.onAccent.primary,
  },
  title: {
    ...typography.h1,
    color: colors.onAccent.primary,
  },
  progress: {
    marginTop: spacing.sm,
  },
  times: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -spacing.sm,
  },
  time: {
    ...typography.small,
    fontVariant: ['tabular-nums'],
    color: colors.onAccent.primary,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  control: {
    width: 46,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlDisabled: {
    opacity: 0.35,
  },
});
