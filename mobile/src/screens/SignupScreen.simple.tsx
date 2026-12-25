import React, { useState } from 'react';
import { AuthLayout, Button, TextField } from '../components';
import { useAuth } from '../contexts/AuthContext';

export default function SignupScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signUp } = useAuth();

  const handleSignup = async () => {
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    const { error: signUpError } = await signUp(email, password);
    setSubmitting(false);

    if (signUpError) {
      console.error('Signup error:', signUpError);
      setError(signUpError.message || 'Failed to create account');
    }
    // On success, AuthContext updates the user and the navigator moves on
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Turn the news you follow into a daily audio briefing."
      error={error}
      footerText="Already have an account?"
      footerAction="Sign in"
      onFooterPress={() => navigation.navigate('Login')}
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
        autoComplete="new-password"
        editable={!submitting}
      />
      <TextField
        label="Confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={handleSignup}
        editable={!submitting}
      />
      <Button
        title="Create account"
        onPress={handleSignup}
        disabled={!email || !password || !confirmPassword}
        loading={submitting}
        fullWidth
      />
    </AuthLayout>
  );
}
