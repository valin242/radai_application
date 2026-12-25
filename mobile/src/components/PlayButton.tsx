import React from 'react';
import { ActivityIndicator, TouchableOpacity, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

interface PlayButtonProps {
  isPlaying?: boolean;
  /** Shows a spinner and ignores presses until the audio is ready */
  loading?: boolean;
  /** Leave out inside a card that is itself pressable: it is then only an icon */
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
  /** Use white on a navy card */
  tone?: 'navy' | 'white';
}

const sizeMap = {
  small: { container: 36, icon: 18 },
  medium: { container: 56, icon: 28 },
  large: { container: 80, icon: 40 },
};

export const PlayButton: React.FC<PlayButtonProps> = ({
  isPlaying = false,
  loading = false,
  onPress,
  size = 'large',
  tone = 'navy',
}) => {
  const { container, icon } = sizeMap[size];
  const style = [
    styles.button,
    { width: container, height: container, borderRadius: container / 2 },
    tone === 'white' && styles.white,
  ];
  const color = tone === 'white' ? colors.accent.primary : colors.onAccent.primary;
  const glyph = loading ? (
    <ActivityIndicator color={color} />
  ) : (
    <Ionicons
      name={isPlaying ? 'pause' : 'play'}
      size={icon}
      color={color}
      // The play triangle looks off-center without a nudge
      style={!isPlaying && { marginLeft: icon / 10 }}
    />
  );

  if (!onPress) return <View style={style}>{glyph}</View>;

  return (
    <TouchableOpacity
      style={style}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
    >
      {glyph}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  white: {
    backgroundColor: colors.onAccent.primary,
  },
});
