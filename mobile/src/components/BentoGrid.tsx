import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, useWindowDimensions } from 'react-native';
import { layout } from '../theme';

/** 2 columns on phones, 4 on tablets and the web */
export function useBentoColumns(): 2 | 4 {
  return useWindowDimensions().width >= layout.wideBreakpoint ? 4 : 2;
}

interface BentoGridProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const BentoGrid: React.FC<BentoGridProps> = ({ children, style }) => (
  <View style={[styles.grid, style]}>{children}</View>
);

interface BentoItemProps {
  children: React.ReactNode;
  /** Columns to fill out of 2 on a phone */
  span?: 1 | 2;
  /** Columns to fill out of 4 on a wide screen. Same as `span` when left out. */
  wideSpan?: 1 | 2 | 3 | 4;
}

export const BentoItem: React.FC<BentoItemProps> = ({ children, span = 1, wideSpan = span }) => {
  const columns = useBentoColumns();
  const filled = columns === 4 ? wideSpan : span;
  return <View style={[styles.item, { width: `${(filled / columns) * 100}%` }]}>{children}</View>;
};

const styles = StyleSheet.create({
  // Half the gap around every cell, pulled back at the edges so cards align with the page
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    margin: -layout.gap / 2,
  },
  item: {
    padding: layout.gap / 2,
  },
});
