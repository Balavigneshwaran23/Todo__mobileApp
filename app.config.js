import 'dotenv/config';

export default {
  expo: {
    name: "Todo Task Management",
    slug: "todo-task-management",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/images/icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.todoapp.mobile"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.todoapp.mobile",
      googleServicesFile: "./google-services.json"
    },
    web: {
      favicon: "./assets/images/icon.png"
    },
    extra: {
      apiBaseUrl: process.env.API_BASE_URL,
      googleClientId: process.env.GOOGLE_CLIENT_ID,
      eas: {
        projectId: "your-eas-project-id"
      }
    },
    owner: "your-expo-username"
  }
};
