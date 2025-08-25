import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { Ionicons } from '@expo/vector-icons';

const AuthScreen: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { signIn, signUp, resetPassword } = useAuth();
  const { isDarkMode } = useTheme();

  const handleAuth = async () => {
    if (loading) return;

    // Basic validation
    if (!email.trim() || !password.trim()) {
      Alert.alert('❌ Error', 'Please fill in all required fields');
      return;
    }

    if (!isLogin) {
      if (!name.trim()) {
        Alert.alert('❌ Error', 'Please enter your name');
        return;
      }
      if (password !== confirmPassword) {
        Alert.alert('❌ Error', 'Passwords do not match');
        return;
      }
      if (password.length < 6) {
        Alert.alert('❌ Error', 'Password must be at least 6 characters long');
        return;
      }
    }

    setLoading(true);

    try {
      if (isLogin) {
        const result = await signIn(email.trim(), password);
        if (result.success) {
          Alert.alert('✅ Success', 'Welcome back! You have successfully signed in.');
        } else {
          let errorMessage = 'Sign in failed. Please try again.';
          if (result.error) {
            if (result.error.includes('user-not-found')) {
              errorMessage = '❌ No account found with this email address.';
            } else if (result.error.includes('wrong-password')) {
              errorMessage = '❌ Incorrect password. Please try again.';
            } else if (result.error.includes('invalid-email')) {
              errorMessage = '❌ Please enter a valid email address.';
            } else if (result.error.includes('too-many-requests')) {
              errorMessage = '❌ Too many failed attempts. Please try again later.';
            } else if (result.error.includes('network')) {
              errorMessage = '❌ Network error. Please check your internet connection.';
            }
          }
          Alert.alert('❌ Sign In Failed', errorMessage);
        }
      } else {
        const result = await signUp(email.trim(), password, name.trim(), phone.trim());
        if (result.success) {
          Alert.alert('✅ Success', 'Account created successfully! Welcome to Digital Khatabook.');
        } else {
          let errorMessage = 'Sign up failed. Please try again.';
          if (result.error) {
            if (result.error.includes('email-already-in-use')) {
              errorMessage = '❌ An account with this email already exists.';
            } else if (result.error.includes('invalid-email')) {
              errorMessage = '❌ Please enter a valid email address.';
            } else if (result.error.includes('weak-password')) {
              errorMessage = '❌ Password is too weak. Please choose a stronger password.';
            } else if (result.error.includes('network')) {
              errorMessage = '❌ Network error. Please check your internet connection.';
            }
          }
          Alert.alert('❌ Sign Up Failed', errorMessage);
        }
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      Alert.alert(
        '❌ Authentication Error',
        error.message || 'An error occurred during authentication'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('❌ Error', 'Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      const result = await resetPassword(email.trim());
      if (result.success) {
        Alert.alert(
          '✅ Password Reset',
          'Password reset email sent successfully! Please check your inbox and spam folder.'
        );
      } else {
        let errorMessage = 'Failed to send password reset email.';
        if (result.error) {
          if (result.error.includes('user-not-found')) {
            errorMessage = '❌ No account found with this email address.';
          } else if (result.error.includes('invalid-email')) {
            errorMessage = '❌ Please enter a valid email address.';
          } else if (result.error.includes('too-many-requests')) {
            errorMessage = '❌ Too many password reset requests. Please try again later.';
          } else if (result.error.includes('network')) {
            errorMessage = '❌ Network error. Please check your internet connection.';
          }
        }
        Alert.alert('❌ Password Reset Failed', errorMessage);
      }
    } catch (error: any) {
      console.error('Password reset error:', error);
      Alert.alert('❌ Error', 'Failed to send password reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsLogin(!isLogin);
    setPassword('');
    setConfirmPassword('');
    setName('');
    setPhone('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const themeStyles = {
    container: {
      backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB',
    },
    card: {
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
    },
    text: {
      color: isDarkMode ? '#FFFFFF' : '#000000',
    },
    secondaryText: {
      color: isDarkMode ? '#D1D5DB' : '#6B7280',
    },
    input: {
      backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
      color: isDarkMode ? '#FFFFFF' : '#000000',
      borderColor: isDarkMode ? '#6B7280' : '#D1D5DB',
    },
  };

  return (
    <SafeAreaView style={[styles.container, themeStyles.container]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={[styles.appTitle, themeStyles.text]}>
                Digital Khatabook
              </Text>
              <Text style={[styles.title, themeStyles.text]}>
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </Text>
              <Text style={[styles.subtitle, themeStyles.secondaryText]}>
                {isLogin
                  ? 'Sign in to your account'
                  : 'Sign up to get started with your digital khatabook'}
              </Text>
            </View>

            {/* Form */}
            <View style={[styles.form, themeStyles.card]}>
              {!isLogin && (
                <View style={styles.inputContainer}>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                       name="person-outline"
                       size={20}
                       color={isDarkMode ? '#9CA3AF' : '#6B7280'}
                       style={styles.inputIcon}
                     />
                    <TextInput
                      style={[styles.input, themeStyles.input]}
                      placeholder="Full Name"
                      placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                      value={name}
                      onChangeText={setName}
                      autoCapitalize="words"
                    />
                  </View>
                </View>
              )}

              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <Ionicons
                     name="mail-outline"
                     size={20}
                     color={isDarkMode ? '#9CA3AF' : '#6B7280'}
                     style={styles.inputIcon}
                   />
                  <TextInput
                    style={[styles.input, themeStyles.input]}
                    placeholder="Email"
                    placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>

              {!isLogin && (
                <View style={styles.inputContainer}>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                       name="call-outline"
                       size={20}
                       color={isDarkMode ? '#9CA3AF' : '#6B7280'}
                       style={styles.inputIcon}
                     />
                    <TextInput
                      style={[styles.input, themeStyles.input]}
                      placeholder="Phone Number (Optional)"
                      placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
              )}

              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <Ionicons
                       name="lock-closed-outline"
                       size={20}
                       color={isDarkMode ? '#9CA3AF' : '#6B7280'}
                       style={styles.inputIcon}
                     />
                  <TextInput
                    style={[styles.input, themeStyles.input, styles.passwordInput]}
                    placeholder="Password"
                    placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    {showPassword ? (
                       <Ionicons name="eye-off-outline" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                     ) : (
                       <Ionicons name="eye-outline" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                     )}
                  </TouchableOpacity>
                </View>
              </View>

              {!isLogin && (
                <View style={styles.inputContainer}>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                     name="lock-closed-outline"
                     size={20}
                     color={isDarkMode ? '#9CA3AF' : '#6B7280'}
                     style={styles.inputIcon}
                   />
                    <TextInput
                      style={[styles.input, themeStyles.input, styles.passwordInput]}
                      placeholder="Confirm Password"
                      placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={styles.eyeIcon}
                    >
                                          {showConfirmPassword ? (
                       <Ionicons name="eye-off-outline" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                     ) : (
                       <Ionicons name="eye-outline" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                     )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {isLogin && (
                <TouchableOpacity 
                  onPress={handleForgotPassword} 
                  style={[styles.forgotPassword, loading && styles.forgotPasswordDisabled]}
                  disabled={loading}
                >
                  <Text style={[styles.forgotPasswordText, { color: loading ? '#9CA3AF' : '#10B981' }]}>
                    {loading ? 'Sending...' : 'Forgot Password?'}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.authButton, loading && styles.authButtonDisabled]}
                onPress={handleAuth}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.authButtonText}>
                    {isLogin ? 'Sign In' : 'Sign Up'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Toggle Auth Mode */}
            <View style={styles.toggleContainer}>
              <Text style={[styles.toggleText, themeStyles.secondaryText]}>
                {isLogin ? "Don't have an account?" : 'Already have an account?'}
              </Text>
              <TouchableOpacity onPress={toggleAuthMode}>
                <Text style={[styles.toggleButton, { color: '#10B981' }]}>
                  {isLogin ? 'Sign Up' : 'Sign In'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: 32,
    alignItems: 'center',
  },
  appTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
    color: '#10B981',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    padding: 24,
    borderRadius: 16,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  input: {
    flex: 1,
    height: 48,
    paddingLeft: 44,
    paddingRight: 12,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeIcon: {
    position: 'absolute',
    right: 12,
    padding: 4,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordDisabled: {
    opacity: 0.6,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '500',
  },
  authButton: {
    backgroundColor: '#10B981',
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authButtonDisabled: {
    opacity: 0.6,
  },
  authButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  toggleText: {
    fontSize: 14,
    marginRight: 4,
  },
  toggleButton: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AuthScreen;