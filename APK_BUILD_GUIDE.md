# Quick APK Build Guide

## 🏗️ **Option 1: Using EAS Build (Recommended)**

### Step 1: Setup EAS
```bash
# Login to Expo (create account at expo.dev if needed)
eas login

# Configure EAS for your project
eas build:configure
```

### Step 2: Build APK
```bash
# Build preview APK (for testing) - FREE
eas build --platform android --profile preview

# Build production APK - Requires paid plan
eas build --platform android --profile production
```

## 🎯 **Option 2: Using Expo Build (Legacy - Still Works)**

### Build APK directly
```bash
# Install Expo CLI if not already installed
npm install -g @expo/cli

# Build standalone APK
expo build:android

# Choose APK when prompted
# Wait for build to complete
# Download from expo.dev
```

## 📱 **Option 3: Development Build (For Google OAuth)**

Since you're using Google OAuth, a development build might be better:

```bash
# Create development build
eas build --platform android --profile development

# Install Expo Dev Client on your phone
# Install the built APK
# Use Expo Dev Client to run your app
```

## 🔄 **Current Status**

Your app is now configured for production deployment:

✅ **Environment Variables**: Set to use production URLs  
✅ **EAS CLI**: Installed and ready  
✅ **Build Configuration**: Created in `eas.json`  
✅ **App Configuration**: Updated for deployment  

## 🚀 **Next Steps**

1. **Deploy Backend First**
   - Choose: Vercel, Heroku, or Azure
   - Get your production URL
   - Update `.env` files with real URLs

2. **Update Google OAuth**
   - Add production callback URL to Google Console
   - Add Expo Auth URL to Google Console

3. **Build APK**
   - Use one of the methods above
   - Test on Android device
   - Verify Google Sign-In works

4. **Deploy**
   - Upload to Google Play Store (optional)
   - Or distribute APK directly

## 💡 **Tips**

- **Free Option**: Use `expo build:android` (legacy but works)
- **Best Quality**: Use EAS Build with preview profile
- **For Store**: Use EAS Build with production profile
- **For OAuth**: Consider development build + Expo Dev Client
