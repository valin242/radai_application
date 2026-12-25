import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';

/** Drawn in white, for use on a navy card */
interface WaveformProps {
  /** Waves swell while playing and settle to a gentle ripple when paused */
  isPlaying: boolean;
  /** For a small space inside a card: tighter waves that fade out at both ends */
  compact?: boolean;
  /** Color behind a compact waveform, for its ends to fade into */
  background?: string;
}

interface Layer {
  /** Distance after which the wave repeats, which is also how far it drifts per loop */
  period: number;
  amplitude: number; // Share of the half height, 0 to 1
  phase: number;
  driftMs: number;
  direction: 1 | -1;
  fill: number;
  line: number;
}

// Back to front. Uneven periods and speeds keep the layers from ever lining up the same way.
const LAYERS: Layer[] = [
  { period: 420, amplitude: 0.95, phase: 0, driftMs: 11000, direction: 1, fill: 0.2, line: 0.25 },
  { period: 340, amplitude: 0.75, phase: 2, driftMs: 8000, direction: -1, fill: 0.24, line: 0.4 },
  { period: 280, amplitude: 0.6, phase: 4, driftMs: 6000, direction: 1, fill: 0.3, line: 0.9 },
];

const COMPACT_LAYERS = LAYERS.map((layer) => ({
  ...layer,
  period: layer.period * 0.3,
  driftMs: layer.driftMs * 0.6,
}));

const RESTING_SCALE = 0.35;
const COMPACT_RESTING_SCALE = 0.75;
// Swells while playing, as a share of the full height. Each layer starts at a different one.
const SWELLS = [1, 0.55, 0.85, 0.45, 0.95, 0.65];

// Transforms can run off the JavaScript thread on phones, but not on the web
const useNativeDriver = Platform.OS !== 'web';

/** A ribbon between two waves that cross each other, repeating every `period` */
const ribbonPaths = ({ period, amplitude, phase }: Layer, width: number, height: number) => {
  const middle = height / 2;
  const reach = middle * amplitude * 0.95;
  const step = period / 60;
  const upper: string[] = [];
  const lower: string[] = [];
  for (let x = 0; x <= width + step; x += step) {
    const t = (x / period) * Math.PI * 2;
    const top = middle + reach * (0.7 * Math.sin(t + phase) + 0.3 * Math.sin(2 * t + phase * 1.7));
    const bottom = middle + reach * 0.5 * Math.sin(t + phase + 1.9);
    upper.push(`${x.toFixed(1)} ${top.toFixed(1)}`);
    lower.push(`${x.toFixed(1)} ${bottom.toFixed(1)}`);
  }
  return {
    line: `M${upper.join('L')}`,
    ribbon: `M${upper.join('L')}L${lower.reverse().join('L')}Z`,
  };
};

interface WaveLayerProps {
  layer: Layer;
  index: number;
  width: number;
  height: number;
  isPlaying: boolean;
  restingScale: number;
  still: boolean;
}

const WaveLayer: React.FC<WaveLayerProps> = ({
  layer,
  index,
  width,
  height,
  isPlaying,
  restingScale,
  still,
}) => {
  const drift = useRef(new Animated.Value(0)).current;
  const swell = useRef(new Animated.Value(restingScale)).current;
  const drawnWidth = width + layer.period;
  const paths = useMemo(() => ribbonPaths(layer, drawnWidth, height), [layer, drawnWidth, height]);
  // Two waveforms can be on the page at once, and ids are shared by the whole page on the web
  const gradientId = `wave${useId().replace(/\W/g, '')}`;

  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.timing(drift, {
        toValue: 1,
        duration: layer.driftMs,
        easing: Easing.linear,
        useNativeDriver,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [drift, layer, still]);

  useEffect(() => {
    const swellTo = (toValue: number, duration: number) =>
      Animated.timing(swell, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver,
      });
    const animation =
      isPlaying && !still
        ? Animated.loop(
            Animated.sequence(
              SWELLS.map((_, step) =>
                swellTo(SWELLS[(step + index * 2) % SWELLS.length], 420 + index * 90)
              )
            ),
            // Carry on from the current height instead of jumping back to the first one
            { resetBeforeIteration: false }
          )
        : swellTo(isPlaying ? 0.8 : restingScale, 600);
    animation.start();
    return () => animation.stop();
  }, [swell, index, isPlaying, restingScale, still]);

  return (
    <Animated.View
      style={[
        styles.layer,
        {
          width: drawnWidth,
          transform: [
            {
              translateX: drift.interpolate({
                inputRange: [0, 1],
                outputRange: layer.direction === 1 ? [-layer.period, 0] : [0, -layer.period],
              }),
            },
            { scaleY: swell },
          ],
        },
      ]}
    >
      <Svg width={drawnWidth} height={height}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.onAccent.primary} stopOpacity={layer.fill * 1.6} />
            <Stop offset="1" stopColor={colors.onAccent.primary} stopOpacity={layer.fill * 0.3} />
          </LinearGradient>
        </Defs>
        <Path d={paths.ribbon} fill={`url(#${gradientId})`} />
        <Path
          d={paths.line}
          fill="none"
          stroke={colors.onAccent.primary}
          strokeOpacity={layer.line}
          strokeWidth={2.5}
        />
      </Svg>
    </Animated.View>
  );
};

/** Flowing waves that fill their parent. Decorative: they do not follow the audio. */
export const Waveform: React.FC<WaveformProps> = ({
  isPlaying,
  compact = false,
  background = colors.accent.primary,
}) => {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [still, setStill] = useState(false);
  const fadeId = `fade${useId().replace(/\W/g, '')}`;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => subscription.remove();
  }, []);

  return (
    <View
      style={styles.container}
      onLayout={(event) => setSize(event.nativeEvent.layout)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {width > 0
        ? (compact ? COMPACT_LAYERS : LAYERS).map((layer, index) => (
            <WaveLayer
              key={index}
              layer={layer}
              index={index}
              width={width}
              height={height}
              isPlaying={isPlaying}
              restingScale={compact ? COMPACT_RESTING_SCALE : RESTING_SCALE}
              still={still}
            />
          ))
        : null}
      {compact && width > 0 ? (
        // Slightly too wide, so rounding cannot leave a sliver of wave at the edge
        <Svg width={width + 2} height={height} style={styles.layer}>
          <Defs>
            <LinearGradient id={fadeId} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={background} stopOpacity={1} />
              <Stop offset="0.35" stopColor={background} stopOpacity={0} />
              <Stop offset="0.65" stopColor={background} stopOpacity={0} />
              <Stop offset="0.97" stopColor={background} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width={width + 2} height={height} fill={`url(#${fadeId})`} />
        </Svg>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
