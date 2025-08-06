# Google Sign-In Setup Guide

## Current Status
✅ Backend Google OAuth is configured and ready
❌ Frontend requires native Google Sign-In SDK configuration

## Why It's Showing "Requires Additional Native Configuration"
Google Sign-In in React Native/Expo requires:
1. Native configuration files (GoogleService-Info.plist for iOS, google-services.json for Android)
2. Proper SDK setup with OAuth client IDs
3. Development build (not supported in Expo Go)

## Steps to Enable Google Sign-In

### 1. Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API and Google Sign-In API

### 2. Create OAuth 2.0 Credentials
1. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client IDs"
2. Create credentials for:
   - **Android**: Use your app's package name and SHA-1 fingerprint
   - **iOS**: Use your app's bundle identifier
   - **Web**: For backend authentication

### 3. Download Configuration Files
- **Android**: Download `google-services.json`
- **iOS**: Download `GoogleService-Info.plist`

### 4. Update Expo Configuration
Add to your `app.json`:
```json
{
  "expo": {
    "plugins": [
      [
        "@react-native-google-signin/google-signin",
        {
          "iosUrlScheme": "YOUR_IOS_URL_SCHEME"
        }
      ]
    ],
    "android": {
      "googleServicesFile": "./google-services.json"
    },
    "ios": {
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

### 5. Configure Google Sign-In in Code
Update `AuthContext.js`:
```javascript
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId: 'YOUR_WEB_CLIENT_ID',
  offlineAccess: true,
});

const loginWithGoogle = async () => {
  try {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();
    
    // Send to your backend for verification
    const response = await apiRequest('/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        idToken: userInfo.idToken,
        accessToken: userInfo.accessToken 
      }),
    });
    
    if (response.success) {
      dispatch({ type: 'LOGIN_SUCCESS', payload: response });
      return { success: true };
    }
  } catch (error) {
    return { success: false, message: error.message };
  }
};
```

### 6. Create Development Build
Since Google Sign-In doesn't work in Expo Go:
```bash
npx expo install expo-dev-client
npx expo run:android  # or expo run:ios
```

## Current Workaround
For now, the app correctly shows the message:
> "Google sign-in requires additional native configuration. Please use email/password for now."

This is the appropriate behavior until the full Google Sign-In setup is completed.

## Backend is Ready
The backend already supports Google OAuth with:
- ✅ Passport Google Strategy configured
- ✅ `/auth/google` and `/auth/google/callback` routes
- ✅ User creation/login with Google provider
- ✅ JWT token generation for Google users

Once you complete the frontend setup, Google Sign-In will work seamlessly!
