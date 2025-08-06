import { configureFonts, MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

// Font configuration for better typography
const fontConfig = {
  default: {
    regular: {
      fontFamily: 'System',
      fontWeight: '400',
    },
    medium: {
      fontFamily: 'System',
      fontWeight: '500',
    },
    light: {
      fontFamily: 'System',
      fontWeight: '300',
    },
    thin: {
      fontFamily: 'System',
      fontWeight: '100',
    },
  },
};

// Light theme configuration
export const lightTheme = {
  ...MD3LightTheme,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3LightTheme.colors,
    primary: '#6200EE',
    primaryContainer: '#BB86FC',
    secondary: '#03DAC6',
    secondaryContainer: '#018786',
    tertiary: '#FF6B35',
    surface: '#FFFFFF',
    surfaceVariant: '#F5F5F5',
    background: '#FFFFFF',
    error: '#B00020',
    errorContainer: '#FDEAEA',
    onPrimary: '#FFFFFF',
    onSecondary: '#000000',
    onSurface: '#000000',
    onBackground: '#000000',
    onError: '#FFFFFF',
    outline: '#79747E',
    shadow: '#000000',
    inverseSurface: '#2D2D2D',
    inverseOnSurface: '#F1F1F1',
    inversePrimary: '#BB86FC',
    elevation: {
      level0: '#FFFFFF',
      level1: '#F7F7F7',
      level2: '#F2F2F2',
      level3: '#EEEEEE',
      level4: '#ECECEC',
      level5: '#E8E8E8',
    },
    // Custom colors for Todo app
    success: '#4CAF50',
    warning: '#FF9800',
    info: '#2196F3',
    priority: {
      low: '#4CAF50',
      medium: '#FF9800',
      high: '#F44336',
    },
    category: {
      personal: '#9C27B0',
      work: '#3F51B5',
      shopping: '#FF5722',
      health: '#4CAF50',
      education: '#2196F3',
      travel: '#795548',
      other: '#607D8B',
    },
  },
  roundness: 12,
  animation: {
    scale: 1.0,
  },
};

// Dark theme configuration
export const darkTheme = {
  ...MD3DarkTheme,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#BB86FC',
    primaryContainer: '#6200EE',
    secondary: '#03DAC6',
    secondaryContainer: '#018786',
    tertiary: '#FF6B35',
    surface: '#1E1E1E',
    surfaceVariant: '#2D2D2D',
    background: '#121212',
    error: '#CF6679',
    errorContainer: '#5C1C1C',
    onPrimary: '#000000',
    onSecondary: '#000000',
    onSurface: '#FFFFFF',
    onBackground: '#FFFFFF',
    onError: '#000000',
    outline: '#8C8C8C',
    shadow: '#000000',
    inverseSurface: '#E6E6E6',
    inverseOnSurface: '#2D2D2D',
    inversePrimary: '#6200EE',
    elevation: {
      level0: '#121212',
      level1: '#1E1E1E',
      level2: '#232323',
      level3: '#252525',
      level4: '#272727',
      level5: '#2C2C2C',
    },
    // Custom colors for Todo app (adjusted for dark mode)
    success: '#4CAF50',
    warning: '#FFB74D',
    info: '#64B5F6',
    priority: {
      low: '#81C784',
      medium: '#FFB74D',
      high: '#E57373',
    },
    category: {
      personal: '#CE93D8',
      work: '#9FA8DA',
      shopping: '#FFAB91',
      health: '#A5D6A7',
      education: '#90CAF9',
      travel: '#BCAAA4',
      other: '#B0BEC5',
    },
  },
  roundness: 12,
  animation: {
    scale: 1.0,
  },
};

// Navigation theme (React Navigation)
export const navigationLightTheme = {
  dark: false,
  colors: {
    primary: '#6200EE',
    background: '#FFFFFF',
    card: '#FFFFFF',
    text: '#000000',
    border: '#E0E0E0',
    notification: '#FF6B35',
  },
};

export const navigationDarkTheme = {
  dark: true,
  colors: {
    primary: '#BB86FC',
    background: '#121212',
    card: '#1E1E1E',
    text: '#FFFFFF',
    border: '#2D2D2D',
    notification: '#FF6B35',
  },
};
