import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from './Card';
import { Logo } from './Logo';
import { Notice } from './Notice';
import { colors, typography, spacing, layout } from '../theme';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  error?: string;
  children: React.ReactNode;
  footerText: string;
  footerAction: string;
  onFooterPress: () => void;
}

/** Shared by the login and signup screens */
export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  error,
  children,
  footerText,
  footerAction,
  onFooterPress,
}) => {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.page}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          <Logo size={44} />
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Card>
            {error ? <Notice message={error} /> : null}
            <View style={styles.form}>{children}</View>
          </Card>
          <View style={styles.footer}>
            <Text style={styles.footerText}>{footerText}</Text>
            <Pressable onPress={onFooterPress} accessibilityRole="link" hitSlop={12}>
              <Text style={styles.link}>{footerAction}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: layout.pagePadding,
  },
  column: {
    width: '100%',
    maxWidth: 420,
  },
  title: {
    ...typography.h1,
    color: colors.text.primary,
    marginTop: spacing.xl,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  form: {
    gap: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  footerText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  link: {
    ...typography.body,
    fontWeight: '600',
    color: colors.accent.primary,
  },
});
