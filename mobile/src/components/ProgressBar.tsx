import React from 'react';
import { View, StyleSheet, PanResponder, Animated } from 'react-native';
import { colors } from '../theme';

/** Drawn in white, for use on a navy card */
interface ProgressBarProps {
  progress: number; // 0 to 1
  /** Leave out while the length is unknown: the bar then ignores touches */
  onSeek?: (position: number) => void;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ progress, onSeek }) => {
  const [containerWidth, setContainerWidth] = React.useState(0);
  const progressValue = React.useRef(new Animated.Value(progress)).current;
  const isDragging = React.useRef(false);
  const containerRef = React.useRef<View>(null);

  React.useEffect(() => {
    if (!isDragging.current) {
      Animated.timing(progressValue, {
        toValue: progress,
        duration: 100,
        useNativeDriver: false,
      }).start();
    }
  }, [progress]);

  const moveTo = (pageX: number, onMoved?: (position: number) => void) => {
    containerRef.current?.measure((_x, _y, width, _height, containerPageX) => {
      if (width > 0) {
        const position = Math.max(0, Math.min(1, (pageX - containerPageX) / width));
        progressValue.setValue(position);
        onMoved?.(position);
      }
    });
  };

  // The pan responder is created once, so it reaches the latest callback through a ref
  const onSeekRef = React.useRef(onSeek);
  onSeekRef.current = onSeek;

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !!onSeekRef.current,
      onStartShouldSetPanResponderCapture: () => !!onSeekRef.current,
      onMoveShouldSetPanResponder: () => !!onSeekRef.current,
      onMoveShouldSetPanResponderCapture: () => !!onSeekRef.current,
      onPanResponderTerminationRequest: () => false, // Keep the drag when the page could scroll
      onPanResponderGrant: (evt) => {
        isDragging.current = true;
        moveTo(evt.nativeEvent.pageX);
      },
      onPanResponderMove: (evt) => moveTo(evt.nativeEvent.pageX),
      // Seek once, on release: iOS cancels a seek when the next one starts
      onPanResponderRelease: (evt) => {
        isDragging.current = false;
        moveTo(evt.nativeEvent.pageX, (position) => onSeekRef.current?.(position));
      },
      onPanResponderTerminate: () => {
        isDragging.current = false;
      },
    })
  ).current;

  return (
    <View
      style={styles.container}
      ref={containerRef}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <View style={styles.trackContainer} {...panResponder.panHandlers}>
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.fill,
              {
                width: progressValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
        <Animated.View
          style={[
            styles.thumbTouchArea,
            {
              transform: [
                {
                  translateX: progressValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, containerWidth],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.thumb} />
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  trackContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  track: {
    width: '100%',
    height: 6,
    backgroundColor: colors.onAccent.track,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.onAccent.primary,
  },
  thumbTouchArea: {
    position: 'absolute',
    left: -20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.onAccent.primary,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
