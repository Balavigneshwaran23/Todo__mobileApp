import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { lightTheme, darkTheme, navigationLightTheme, navigationDarkTheme } from '../theme';

const ThemeContext = createContext();

const themeReducer = (state, action) => {
  switch (action.type) {
    case 'SET_THEME_MODE':
      return {
        ...state,
        mode: action.payload,
      };
    case 'SET_SYSTEM_THEME':
      return {
        ...state,
        systemTheme: action.payload,
      };
    case 'TOGGLE_THEME':
      const newMode = state.mode === 'light' ? 'dark' : 'light';
      return {
        ...state,
        mode: newMode,
      };
    default:
      return state;
  }
};

export const ThemeProvider = ({ children }) => {
  const [state, dispatch] = useReducer(themeReducer, {
    mode: 'system', // 'light', 'dark', or 'system'
    systemTheme: Appearance.getColorScheme() || 'light',
  });

  // Listen to system theme changes
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      dispatch({ type: 'SET_SYSTEM_THEME', payload: colorScheme || 'light' });
    });

    return () => subscription?.remove();
  }, []);

  // Load saved theme preference
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('themeMode');
        if (savedTheme) {
          dispatch({ type: 'SET_THEME_MODE', payload: savedTheme });
        }
      } catch (error) {
        console.error('Error loading theme preference:', error);
      }
    };

    loadTheme();
  }, []);

  // Save theme preference
  const setThemeMode = async (mode) => {
    try {
      await AsyncStorage.setItem('themeMode', mode);
      dispatch({ type: 'SET_THEME_MODE', payload: mode });
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  };

  const toggleTheme = () => {
    const newMode = state.mode === 'light' ? 'dark' : 'light';
    setThemeMode(newMode);
  };

  // Determine current theme
  const getCurrentTheme = () => {
    if (state.mode === 'system') {
      return state.systemTheme === 'dark' ? 'dark' : 'light';
    }
    return state.mode;
  };

  const currentTheme = getCurrentTheme();
  const theme = currentTheme === 'dark' ? darkTheme : lightTheme;
  const navigationTheme = currentTheme === 'dark' ? navigationDarkTheme : navigationLightTheme;

  const value = {
    mode: state.mode,
    systemTheme: state.systemTheme,
    currentTheme,
    theme,
    navigationTheme,
    isDark: currentTheme === 'dark',
    setThemeMode,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
