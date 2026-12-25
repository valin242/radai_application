import React, { useState } from 'react';
import { AuthLayout, Button, TextField } from '../components';
import { useAuth } from '../contexts/AuthContext';

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signIn } = useAuth();

  const handleLogin = async () => {
    setError('');

    setSubmitting(true);
    const { error: signInError } = await signIn(email, password);
    setSubmitting(false);

    if (signInError) {
      console.error('Login error:', signInError);
      setError(signInError.message || 'Failed to sign in');
    }
    // On success, AuthContext updates the user and the navigator moves on
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to hear your news briefing."
      error={error}
      footerText="New to RadiAi?"
      footerAction="Sign up"
      onFooterPress={() => navigation.navigate('Signup')}
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        editable={!submitting}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={handleLogin}
        editable={!submitting}
      />
      <Button
        title="Sign in"
        onPress={handleLogin}
        disabled={!email || !password}
        loading={submitting}
        fullWidth
      />
    </AuthLayout>
  );
}
