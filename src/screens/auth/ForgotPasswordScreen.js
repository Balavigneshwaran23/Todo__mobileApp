import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Surface,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { validateEmail } from '../../utils/validation';
import { useAuth } from '../../context/AuthContext';

export default function ForgotPasswordScreen({ navigation }) {
  const theme = useTheme();
  const { forgotPassword, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState('');
  const [resetToken, setResetToken] = useState(''); // For development/testing

  const handleResetPassword = async () => {
    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setError('');

    const result = await forgotPassword(email.trim());
    
    if (result.success) {
      setEmailSent(true);
      // Store reset token for development/testing
      if (result.resetToken) {
        setResetToken(result.resetToken);
      }
    } else {
      setError(result.message || 'Failed to send reset email. Please try again.');
    }
  };

  if (emailSent) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.successContainer}>
          <Icon 
            name="mark-email-read" 
            size={80} 
            color={theme.colors.primary} 
            style={styles.successIcon}
          />
          <Text variant="headlineMedium" style={[styles.successTitle, { color: theme.colors.onBackground }]}>
            Check Your Email
          </Text>
          <Text variant="bodyMedium" style={[styles.successText, { color: theme.colors.onSurfaceVariant }]}>
            We've sent a password reset link to {email}
          </Text>
          <Text variant="bodySmall" style={[styles.successSubtext, { color: theme.colors.onSurfaceVariant }]}>
            If you don't see it, check your spam folder
          </Text>
          
          <Button
            mode="contained"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            contentStyle={styles.buttonContent}
          >
            Back to Login
          </Button>
          
          {/* For development/testing - show reset password button */}
          {resetToken && (
            <Button
              mode="outlined"
              onPress={() => navigation.navigate('ResetPassword', { resetToken })}
              style={styles.resetButton}
              contentStyle={styles.buttonContent}
            >
              Reset Password (Dev)
            </Button>
          )}
          
          <Button
            mode="text"
            onPress={() => setEmailSent(false)}
            style={styles.resendButton}
          >
            Try Different Email
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Icon 
              name="lock-reset" 
              size={64} 
              color={theme.colors.primary} 
              style={styles.logo}
            />
            <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.onBackground }]}>
              Reset Password
            </Text>
            <Text variant="bodyMedium" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              Enter your email address and we'll send you a link to reset your password
            </Text>
          </View>

          <Surface style={[styles.form, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <TextInput
              label="Email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (error) setError('');
              }}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={!!error}
              style={styles.input}
              left={<TextInput.Icon icon="email" />}
            />
            {error && (
              <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                {error}
              </Text>
            )}

            <Button
              mode="contained"
              onPress={handleResetPassword}
              loading={loading}
              disabled={loading}
              style={styles.resetButton}
              contentStyle={styles.buttonContent}
            >
              Send Reset Link
            </Button>
          </Surface>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.colors.onSurfaceVariant }]}>
              Remember your password?{' '}
            </Text>
            <Button
              mode="text"
              onPress={() => navigation.goBack()}
              compact
              style={styles.loginButton}
            >
              Sign In
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    marginBottom: 16,
  },
  title: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 20,
  },
  form: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  input: {
    marginBottom: 8,
  },
  errorText: {
    marginBottom: 12,
    marginLeft: 4,
  },
  resetButton: {
    marginTop: 8,
  },
  buttonContent: {
    height: 48,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
  },
  loginButton: {
    marginLeft: -8,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  successText: {
    textAlign: 'center',
    marginBottom: 8,
    fontSize: 16,
  },
  successSubtext: {
    textAlign: 'center',
    marginBottom: 32,
    maxWidth: 280,
  },
  backButton: {
    marginBottom: 12,
    minWidth: 200,
  },
  resetButton: {
    marginBottom: 12,
    minWidth: 200,
  },
  resendButton: {
    marginTop: 8,
  },
});
