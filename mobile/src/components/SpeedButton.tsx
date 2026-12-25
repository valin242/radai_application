import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../theme';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const COLLAPSED_WIDTH = 64;
const MAX_WIDTH = 420;

/** For the softer navy of the player */
interface SpeedButtonProps {
  speed: number;
  onChange: (speed: number) => void;
}

/** Shows the current speed, such as "1x". Pressing it opens the other speeds in place. */
export const SpeedButton: React.FC<SpeedButtonProps> = ({ speed, onChange }) => {
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(0);
  const expansion = useRef(new Animated.Value(0)).current;
  const openWidth = Math.max(COLLAPSED_WIDTH, Math.min(available, MAX_WIDTH));

  useEffect(() => {
    const animation = Animated.timing(expansion, {
      toValue: open ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // Width cannot run natively
    });
    animation.start();
    return () => animation.stop();
  }, [expansion, open]);

  const choose = (value: number) => {
    setOpen(false);
    if (value !== speed) onChange(value);
  };

  return (
    <View
      style={styles.container}
      onLayout={(event) => setAvailable(event.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          styles.pill,
          {
            width: expansion.interpolate({
              inputRange: [0, 1],
              outputRange: [COLLAPSED_WIDTH, openWidth],
            }),
          },
        ]}
      >
        {open ? (
          <View
            style={[styles.options, { width: openWidth }]}
            accessibilityRole="radiogroup"
            accessibilityLabel="Playback speed"
          >
            {SPEEDS.map((value) => {
              const active = value === speed;
              return (
                <Pressable
                  key={value}
                  style={[styles.option, active && styles.optionActive]}
                  onPress={() => choose(value)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${value} times`}
                  accessibilityState={{ checked: active }}
                >
                  <Text style={[styles.optionText, active && styles.optionTextActive]}>
                    {value}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Pressable
            style={styles.button}
            onPress={() => setOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Playback speed, ${speed} times`}
            accessibilityState={{ expanded: false }}
          >
            <Text style={styles.label}>{speed}x</Text>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  pill: {
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent.primary,
    overflow: 'hidden',
    alignItems: 'center',
  },
  button: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.body,
    fontWeight: '700',
    color: colors.onAccent.primary,
  },
  options: {
    height: '100%',
    flexDirection: 'row',
  },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  optionActive: {
    backgroundColor: colors.onAccent.primary,
  },
  optionText: {
    ...typography.small,
    fontWeight: '600',
    color: colors.onAccent.primary,
  },
  optionTextActive: {
    color: colors.accent.primary,
  },
});
