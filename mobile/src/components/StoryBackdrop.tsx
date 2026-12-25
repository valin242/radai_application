import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';

interface StoryBackdropProps {
  width: number;
  height: number;
  /** Height at the top that stays plain `accent.soft`, to blend with the player's header */
  plainHeight: number;
}

/**
 * Blue gradient behind the see-through story cards. It stays put while the cards scroll, so their
 * tint changes as they pass over it.
 */
export const StoryBackdrop: React.FC<StoryBackdropProps> = ({ width, height, plainHeight }) => {
  // Kept clear of the header, which would otherwise show an edge against it
  const glowHeight = height - plainHeight * 2;
  // Stretched on wide screens, where a round spot looks like a ball
  const glowWidth = Math.max(glowHeight, width * 1.4);

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient
          id="story-base"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={plainHeight}
          x2={0}
          y2={height}
        >
          <Stop offset="0" stopColor={colors.accent.soft} />
          <Stop offset="1" stopColor={colors.accent.primary} />
        </LinearGradient>
        <RadialGradient id="story-glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.accent.glow} stopOpacity={1} />
          <Stop offset="0.35" stopColor={colors.accent.glow} stopOpacity={0.7} />
          <Stop offset="0.7" stopColor={colors.accent.glow} stopOpacity={0.2} />
          <Stop offset="1" stopColor={colors.accent.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#story-base)" />
      <Rect
        x={width * 0.85 - glowWidth / 2}
        y={plainHeight}
        width={glowWidth}
        height={glowHeight}
        fill="url(#story-glow)"
      />
    </Svg>
  );
};
