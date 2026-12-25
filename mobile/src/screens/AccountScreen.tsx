import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BentoGrid, BentoItem, Button, Card, Screen, ScreenHeader } from '../components';
import { colors, typography, spacing } from '../theme';
import { useAuth } from '../contexts/AuthContext';

export default function AccountScreen() {
  const { signOut, user } = useAuth();
  const email = user?.email ?? '';

  return (
    <Screen>
      <ScreenHeader title="Account" />
      <BentoGrid>
        <BentoItem span={2} wideSpan={4}>
          <Card tone="navy">
            <View style={styles.profile}>
              <View style={styles.avatar}>
                <Text style={styles.initial}>{email.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.profileText}>
                <Text style={styles.signedInAs}>Signed in as</Text>
                <Text style={styles.email} numberOfLines={1}>
                  {email}
                </Text>
              </View>
            </View>
          </Card>
        </BentoItem>
        <BentoItem span={2}>
          <Card>
            <Text style={styles.label}>Member since</Text>
            <Text style={styles.value}>
              {user
                ? new Date(user.created_at).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : ''}
            </Text>
          </Card>
        </BentoItem>
        <BentoItem span={2}>
          <Card>
            <Text style={styles.label}>User ID</Text>
            <Text style={styles.userId} selectable>
              {user?.id}
            </Text>
          </Card>
        </BentoItem>
      </BentoGrid>
      <View style={styles.signOut}>
        <Button title="Sign out" onPress={signOut} variant="secondary" fullWidth />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.onAccent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    ...typography.h2,
    color: colors.accent.primary,
  },
  profileText: {
    flex: 1,
  },
  signedInAs: {
    ...typography.caption,
    color: colors.onAccent.secondary,
  },
  email: {
    ...typography.h3,
    color: colors.onAccent.primary,
  },
  label: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  value: {
    ...typography.h3,
    color: colors.text.primary,
  },
  userId: {
    ...typography.small,
    lineHeight: 22,
    color: colors.text.primary,
  },
  signOut: {
    marginTop: spacing.lg,
  },
});
