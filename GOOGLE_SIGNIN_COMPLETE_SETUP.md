# Complete Google Sign-In Setup Guide

## 🎯 **Current Status**
✅ Backend Google OAuth is fully configured and ready  
✅ React Native Google Sign-In library is installed  
✅ Mobile authentication route is created  
✅ Frontend integration is implemented  
❌ **Native configuration files needed for full functionality**

## 🔧 **What's Already Done**

### Backend Setup ✅
- Google OAuth Strategy configured in Passport.js
- Environment variables set with your Google credentials:
  - `GOOGLE_CLIENT_ID`: 97224517277-p29fq0ecf0455tnj427ealqvf8kq8q32.apps.googleusercontent.com
  - `GOOGLE_CLIENT_SECRET`: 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
  - `GOOGLE_CALLBACK_URL`: http://localhost:3000/api/auth/google/callback
- Routes created: `/auth/google`, `/auth/google/callback`, `/auth/google/mobile`
- User model supports Google authentication

### Frontend Setup ✅
- `@react-native-google-signin/google-signin` library installed
- Google Sign-In configured in AuthContext.js
- LoginScreen updated with proper error handling
- app.json configured with iOS URL scheme

## 🚀 **Next Steps to Complete Setup**

### Step 1: Google Cloud Console Configuration

#### A. Create/Configure Your Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your existing project or create a new one
3. Enable these APIs:
   - Google Sign-In API
   - Google+ API (if available)

#### B. Create OAuth 2.0 Client IDs
You need **3 different client IDs**:

1. **Web Application Client ID** (Already have: `97224517277-p29fq0ecf0455tnj427ealqvf8kq8q32.apps.googleusercontent.com`)
   - Used for backend authentication

2. **Android Client ID** (Need to create)
   - Go to Credentials → Create Credentials → OAuth 2.0 Client IDs
   - Application type: Android
   - Package name: `com.todoapp.taskmanagement`
   - SHA-1 certificate fingerprint: [See Step 2 below]

3. **iOS Client ID** (Need to create)
   - Go to Credentials → Create Credentials → OAuth 2.0 Client IDs  
   - Application type: iOS
   - Bundle ID: `com.todoapp.taskmanagement`

### Step 2: Get SHA-1 Certificate Fingerprint

#### For Development (Debug):
```bash
# On Windows
keytool -list -v -keystore C:\Users\%USERNAME%\.android\debug.keystore -alias androiddebugkey -storepass android -keypass android

# On macOS/Linux  
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

#### For Production (Release):
```bash
# Generate release keystore if you don't have one
keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000

# Get SHA-1 from release keystore
keytool -list -v -keystore path-to-your-release.keystore -alias your-key-alias
```

### Step 3: Download Configuration Files

1. **For Android**: Download `google-services.json`
   - Go to Project Settings in Firebase Console OR Google Cloud Console
   - Download and place in your project root: `./google-services.json`

2. **For iOS**: Download `GoogleService-Info.plist`
   - Go to Project Settings in Firebase Console OR Google Cloud Console  
   - Download and place in your project root: `./GoogleService-Info.plist`

### Step 4: Update app.json Configuration

Update your `app.json` with the configuration files:

```json
{
  "expo": {
    "android": {
      "package": "com.todoapp.taskmanagement",
      "googleServicesFile": "./google-services.json"
    },
    "ios": {
      "bundleIdentifier": "com.todoapp.taskmanagement",
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

### Step 5: Create Development Build

Since Google Sign-In doesn't work in Expo Go, you need a development build:

```bash
# Install dev client
npx expo install expo-dev-client

# Create development build
npx expo run:android  # For Android
npx expo run:ios      # For iOS (requires macOS)
```

## 🔍 **Current Behavior**

### In Expo Go (Current)
- Shows message: "Google Sign-In requires additional native configuration"
- Falls back to email/password authentication
- This is the correct behavior until native setup is complete

### After Native Setup
- Native Google Sign-In will work seamlessly
- Users can authenticate with their Google accounts
- Automatic user creation/login on backend

## 📋 **Environment Variables You Have**

Already configured in `backend/.env`:
```env
GOOGLE_CLIENT_ID=97224517277-p29fq0ecf0455tnj427ealqvf8kq8q32.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
```

## ✨ **What You Need from Google Cloud Console**

To complete the setup, you need:

1. **Android OAuth Client ID** 
   - Package name: `com.todoapp.taskmanagement`
   - SHA-1 fingerprint from your debug/release keystore

2. **iOS OAuth Client ID**
   - Bundle identifier: `com.todoapp.taskmanagement`

3. **Configuration Files**
   - `google-services.json` (Android)
   - `GoogleService-Info.plist` (iOS)

## 🚨 **Important Notes**

1. **Web Client ID**: Your current web client ID is already configured correctly in the code
2. **Testing**: Use development build or physical device - Google Sign-In won't work in simulators/Expo Go
3. **Package Names**: Must match exactly between Google Console and app.json
4. **SHA-1 Fingerprints**: Different for debug and release builds - configure both

## 🎉 **Once Complete**

After following these steps:
1. Google Sign-In button will work natively
2. Users will see the native Google authentication screen
3. Seamless integration with your existing backend
4. Automatic user creation and JWT token generation

Would you like me to help you with any specific step of this process?
