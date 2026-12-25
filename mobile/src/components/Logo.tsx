import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

interface LogoProps {
  size?: number;
}

/** Drawn rather than an image: radiai_icon.png has white lettering, which needs a dark page */
export const Logo: React.FC<LogoProps> = ({ size = 48 }) => (
  <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel="RadiAi">
    <View style={[styles.mark, { width: size, height: size, borderRadius: size * 0.28 }]}>
      <Ionicons name="mic" size={size * 0.56} color={colors.onAccent.primary} />
    </View>
    <Text style={[styles.name, { fontSize: size * 0.72, letterSpacing: -size * 0.02 }]}>
      RadiAi
    </Text>
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mark: {
    backgroundColor: colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontWeight: '700',
    color: colors.accent.primary,
  },
});
