import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, GOOGLE_CLIENT_ID } from '@env';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { apiRequest } from '../utils/api';

// Safely import GoogleSignin - will be null if not available (in Expo Go)
let GoogleSignin, statusCodes;
let isNativeGoogleSignInAvailable = false;

try {
  const googleSignInModule = require('@react-native-google-signin/google-signin');
  GoogleSignin = googleSignInModule.GoogleSignin;
  statusCodes = googleSignInModule.statusCodes;
  isNativeGoogleSignInAvailable = true;
  
  // Configure Google Sign-In only if available
  GoogleSignin.configure({
    webClientId: GOOGLE_CLIENT_ID,
    offlineAccess: true,
    hostedDomain: '',
    forceCodeForRefreshToken: true,
    accountName: '',
  });
} catch (error) {
  console.log('Native Google Sign-In not available, using web-based auth');
  GoogleSignin = null;
  statusCodes = null;
  isNativeGoogleSignInAvailable = false;
}

const AuthContext = createContext();

// Configure WebBrowser for authentication
WebBrowser.maybeCompleteAuthSession();

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_START':
      return {
        ...state,
        loading: true,
        error: null,
      };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        loading: false,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
        error: null,
      };
    case 'LOGIN_FAILURE':
      return {
        ...state,
        loading: false,
        isAuthenticated: false,
        user: null,
        token: null,
        error: action.payload,
      };
    case 'LOGOUT':
      return {
        ...state,
        loading: false,
        isAuthenticated: false,
        user: null,
        token: null,
        error: null,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload,
      };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    token: null,
    isAuthenticated: false,
    loading: true,
    error: null,
  });

  // Check if user is already logged in
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        // Verify token with backend
        const response = await apiRequest('/auth/me', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response && response.success) {
          dispatch({
            type: 'LOGIN_SUCCESS',
            payload: {
              user: response.user,
              token,
            },
          });
        } else {
          // Token is invalid, remove it
          console.log('Token verification failed, clearing stored token');
          await AsyncStorage.removeItem('token');
          dispatch({ type: 'LOGOUT' });
        }
      } else {
        dispatch({ type: 'LOGOUT' });
      }
    } catch (error) {
      console.log('Auth check failed (expected during first run):', error.message);
      
      // If it's a JWT error, clear the invalid token
      if (error.message.includes('token') || error.message.includes('authorized')) {
        console.log('Clearing invalid token from storage');
        await AsyncStorage.removeItem('token');
      }
      
      dispatch({ type: 'LOGOUT' });
    }
  };

  const login = async (email, password) => {
    dispatch({ type: 'LOGIN_START' });

    try {
      const response = await apiRequest('/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (response.success) {
        await AsyncStorage.setItem('token', response.token);
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: {
            user: response.user,
            token: response.token,
          },
        });
        return { success: true };
      } else {
        dispatch({
          type: 'LOGIN_FAILURE',
          payload: response.message || 'Login failed',
        });
        return { success: false, message: response.message };
      }
    } catch (error) {
      const errorMessage = error.message || 'Network error';
      dispatch({
        type: 'LOGIN_FAILURE',
        payload: errorMessage,
      });
      return { success: false, message: errorMessage };
    }
  };

  const register = async (name, email, password) => {
    dispatch({ type: 'LOGIN_START' });

    try {
      const response = await apiRequest('/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password }),
      });

      if (response.success) {
        await AsyncStorage.setItem('token', response.token);
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: {
            user: response.user,
            token: response.token,
          },
        });
        return { success: true };
      } else {
        dispatch({
          type: 'LOGIN_FAILURE',
          payload: response.message || 'Registration failed',
        });
        return { success: false, message: response.message };
      }
    } catch (error) {
      const errorMessage = error.message || 'Network error';
      dispatch({
        type: 'LOGIN_FAILURE',
        payload: errorMessage,
      });
      return { success: false, message: errorMessage };
    }
  };

  const logout = async () => {
    try {
      // Call logout endpoint to clear server-side session
      if (state.token) {
        await apiRequest('/auth/logout', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${state.token}`,
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage and state
      await AsyncStorage.removeItem('token');
      dispatch({ type: 'LOGOUT' });
    }
  };

  const updateUser = async (userData) => {
    try {
      const response = await apiRequest('/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify(userData),
      });

      if (response.success) {
        dispatch({
          type: 'UPDATE_USER',
          payload: response.user,
        });
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const updatePassword = async (currentPassword, newPassword) => {
    try {
      const response = await apiRequest('/auth/updatepassword', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (response.success) {
        await AsyncStorage.setItem('token', response.token);
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: {
            user: response.user,
            token: response.token,
          },
        });
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const updatePreferences = async (preferences) => {
    try {
      const response = await apiRequest('/auth/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({ preferences }),
      });

      if (response.success) {
        dispatch({
          type: 'UPDATE_USER',
          payload: { preferences: response.preferences },
        });
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const updateAvatar = async (avatarUri) => {
    try {
      // For now, we'll just save the URI directly to the backend
      // In a real app, you'd upload to a file storage service first
      const response = await apiRequest('/users/avatar', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({ avatar: avatarUri }),
      });

      if (response.success) {
        dispatch({
          type: 'UPDATE_USER',
          payload: { avatar: response.avatar },
        });
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const loginWithGoogle = async () => {
    dispatch({ type: 'LOGIN_START' });

    try {
      if (isNativeGoogleSignInAvailable && GoogleSignin) {
        // Use native Google Sign-In (Development Build)
        console.log('Using native Google Sign-In');
        
        // Check if your device supports Google Play
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        
        // Get the users ID token
        const userInfo = await GoogleSignin.signIn();
        
        console.log('Google Sign-In Success:', userInfo);

        // Send the ID token to your backend for verification
        const response = await apiRequest('/auth/google/mobile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            idToken: userInfo.idToken,
            accessToken: userInfo.serverAuthCode,
            user: {
              id: userInfo.user.id,
              name: userInfo.user.name,
              email: userInfo.user.email,
              photo: userInfo.user.photo,
            }
          }),
        });

        if (response.success) {
          await AsyncStorage.setItem('token', response.token);
          dispatch({
            type: 'LOGIN_SUCCESS',
            payload: {
              user: response.user,
              token: response.token,
            },
          });
          return { success: true };
        } else {
          dispatch({
            type: 'LOGIN_FAILURE',
            payload: response.message || 'Google authentication failed',
          });
          return { success: false, message: response.message };
        }
        
      } else {
        // Use web-based Google Sign-In (Expo Go)
        console.log('Using web-based Google Sign-In for Expo Go');
        console.log('GOOGLE_CLIENT_ID:', GOOGLE_CLIENT_ID);
        console.log('API_BASE_URL:', API_BASE_URL);
        
        // Use Expo's proxy system for proper redirect URI
        const redirectUri = AuthSession.makeRedirectUri({ 
          useProxy: true
        });
        console.log('Redirect URI:', redirectUri);
        const request = new AuthSession.AuthRequest({
          clientId: GOOGLE_CLIENT_ID,
          scopes: ['openid', 'profile', 'email'],
          responseType: AuthSession.ResponseType.IdToken,
          redirectUri,
        });

        const result = await request.promptAsync({
          authorizationEndpoint: 'https://accounts.google.com/oauth/authorize',
        });

        console.log('Google Auth Result:', result);

        if (result.type === 'success' && result.params.id_token) {
          // Send the ID token to your backend
          const response = await apiRequest('/auth/google/web', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              idToken: result.params.id_token,
            }),
          });

          if (response.success) {
            await AsyncStorage.setItem('token', response.token);
            dispatch({
              type: 'LOGIN_SUCCESS',
              payload: {
                user: response.user,
                token: response.token,
              },
            });
            return { success: true };
          } else {
            dispatch({
              type: 'LOGIN_FAILURE',
              payload: response.message || 'Google authentication failed',
            });
            return { success: false, message: response.message };
          }
        } else {
          dispatch({
            type: 'LOGIN_FAILURE',
            payload: 'Authentication was cancelled or failed',
          });
          return { success: false, message: 'Authentication was cancelled' };
        }
      }

    } catch (error) {
      console.error('Google Login Error:', error);
      
      let errorMessage = 'Google authentication failed';
      
      if (isNativeGoogleSignInAvailable && statusCodes) {
        if (error.code === statusCodes.SIGN_IN_CANCELLED) {
          errorMessage = 'Authentication was cancelled';
        } else if (error.code === statusCodes.IN_PROGRESS) {
          errorMessage = 'Authentication is already in progress';
        } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          errorMessage = 'Google Play Services is not available or outdated';
        } else {
          errorMessage = error.message || 'Google authentication failed';
        }
      } else {
        errorMessage = error.message || 'Google authentication failed';
      }

      dispatch({
        type: 'LOGIN_FAILURE',
        payload: errorMessage,
      });
      return { success: false, message: errorMessage };
    }
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const forgotPassword = async (email) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const response = await apiRequest('/auth/forgotpassword', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      dispatch({ type: 'SET_LOADING', payload: false });

      if (response.success) {
        return { 
          success: true, 
          message: response.message,
          // For development/testing purposes
          resetToken: response.resetToken 
        };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      return { success: false, message: error.message || 'Network error' };
    }
  };

  const resetPassword = async (resetToken, newPassword) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const response = await apiRequest(`/auth/resetpassword/${resetToken}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: newPassword }),
      });

      if (response.success) {
        await AsyncStorage.setItem('token', response.token);
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: {
            user: response.user,
            token: response.token,
          },
        });
        return { success: true };
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
        return { success: false, message: response.message };
      }
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      return { success: false, message: error.message || 'Network error' };
    }
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    updateUser,
    updatePassword,
    updatePreferences,
    updateAvatar,
    loginWithGoogle,
    forgotPassword,
    resetPassword,
    clearError,
    checkAuthStatus,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
