import React, { useEffect, useState } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import SignupScreen from '../screens/SignupScreen.simple';
import LoginScreen from '../screens/LoginScreen.simple';
import OnboardingScreen from '../screens/OnboardingScreen';
import FeedManagementScreen from '../screens/FeedManagementScreen';
import PreferencesScreen from '../screens/PreferencesScreen';
import EpisodeListScreen from '../screens/EpisodeListScreen';
import AccountScreen from '../screens/AccountScreen';
import AudioPlayerScreen from '../screens/AudioPlayerScreen';
import { colors } from '../theme';
import { onboardingApi } from '../utils/apiClient';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accent.primary,
    background: colors.background.primary,
    card: colors.background.primary,
    text: colors.text.primary,
    border: colors.border,
  },
};

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Filled for the open tab, outlined for the others */
const tabIcon = (filled: IconName, outline: IconName) =>
  function TabIcon({ focused, color, size }: { focused: boolean; color: string; size: number }) {
    return <Ionicons name={focused ? filled : outline} size={size} color={color} />;
  };

// Bottom tab navigator for authenticated users
function MainTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.background.primary,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
          elevation: 0,
        },
        tabBarActiveTintColor: colors.accent.primary,
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Episodes"
        component={EpisodeListScreen}
        options={{ tabBarIcon: tabIcon('radio', 'radio-outline') }}
      />
      <Tab.Screen
        name="Feeds"
        component={FeedManagementScreen}
        options={{ tabBarIcon: tabIcon('newspaper', 'newspaper-outline') }}
      />
      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{ tabBarIcon: tabIcon('person', 'person-outline') }}
      />
      <Tab.Screen
        name="Preferences"
        component={PreferencesScreen}
        options={{ tabBarIcon: tabIcon('settings', 'settings-outline') }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);

  useEffect(() => {
    if (user) {
      checkOnboardingStatus();
    } else {
      setCheckingOnboarding(false);
      setOnboardingCompleted(false);
    }
    // Depend on the id only: the user object is replaced on every token refresh
  }, [user?.id]);

  const checkOnboardingStatus = async () => {
    // Show the loading screen meanwhile, or returning users would briefly see onboarding
    setCheckingOnboarding(true);
    try {
      console.log('Checking onboarding status...');
      const status = await onboardingApi.getStatus();
      console.log('Onboarding status:', status);
      setOnboardingCompleted(status.onboardingCompleted);
    } catch (error) {
      console.error('Failed to check onboarding status:', error);
      // If check fails, assume onboarding is needed
      setOnboardingCompleted(false);
    } finally {
      setCheckingOnboarding(false);
    }
  };

  if (loading || (user && checkingOnboarding)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          onboardingCompleted ? (
            <>
              <Stack.Screen name="Main" component={MainTabs} />
              <Stack.Screen name="AudioPlayer" component={AudioPlayerScreen} />
            </>
          ) : (
            <Stack.Screen name="Onboarding">
              {() => <OnboardingScreen onComplete={() => setOnboardingCompleted(true)} />}
            </Stack.Screen>
          )
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
});
