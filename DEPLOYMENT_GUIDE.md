# Deployment Guide for Todo App

## 🚀 Deployment Steps

### Step 1: Backend Deployment

#### Option A: Deploy to Vercel (Recommended)
```bash
# Install Vercel CLI
npm install -g vercel

# In backend folder
cd backend
vercel

# Follow prompts and get your deployment URL
# Example: https://todo-backend-xyz.vercel.app
```

#### Option B: Deploy to Heroku
```bash
# Install Heroku CLI
# Create Heroku app
heroku create todo-backend-yourname

# Set environment variables
heroku config:set MONGODB_URI="your-mongodb-uri"
heroku config:set JWT_SECRET="your-jwt-secret"
heroku config:set GOOGLE_CLIENT_ID="your-google-client-id"
heroku config:set GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Deploy
git push heroku main
```

#### Option C: Deploy to Azure (Using Azure Tools)
```bash
# Install Azure CLI
az login

# Create resource group
az group create --name todo-app-rg --location eastus

# Create app service plan
az appservice plan create --name todo-app-plan --resource-group todo-app-rg --sku B1 --is-linux

# Create web app
az webapp create --resource-group todo-app-rg --plan todo-app-plan --name todo-backend-yourname --runtime "NODE|18-lts"

# Set environment variables
az webapp config appsettings set --resource-group todo-app-rg --name todo-backend-yourname --settings MONGODB_URI="your-mongodb-uri" JWT_SECRET="your-jwt-secret"

# Deploy code
az webapp deployment source config-zip --resource-group todo-app-rg --name todo-backend-yourname --src backend.zip
```

### Step 2: Update Configuration

After deploying backend, update the `.env` files:

1. **Backend .env**: Replace `YOUR_DEPLOYED_BACKEND_URL` with your actual URL
2. **Frontend .env**: Replace `YOUR_DEPLOYED_BACKEND_URL` with your actual URL

### Step 3: Google OAuth Configuration

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to APIs & Services → Credentials
3. Edit your OAuth 2.0 client
4. Add these Authorized Redirect URIs:
   - `https://your-deployed-backend-url/api/auth/google/callback`
   - `https://auth.expo.io/@your-expo-username/todo-task-management`

### Step 4: Build APK

#### Install EAS CLI
```bash
npm install -g @expo/eas-cli
```

#### Setup EAS
```bash
# Login to Expo
eas login

# Initialize EAS
eas build:configure
```

#### Build APK
```bash
# Build preview APK (for testing)
npm run build:preview

# Build production APK
npm run build:production
```

### Step 5: Testing

1. Download the APK from EAS Build
2. Install on Android device
3. Test Google Sign-In functionality
4. Verify all features work with production backend

## 📱 Alternative: Standalone APK (without EAS)

If you prefer not to use EAS:

```bash
# Build standalone APK
expo build:android -t apk

# Download from expo.io after build completes
```

## 🔧 Environment Variables

### Production Backend .env
```
NODE_ENV=production
MONGODB_URI=your-production-mongodb-uri
GOOGLE_CALLBACK_URL=https://your-deployed-backend-url/api/auth/google/callback
```

### Production Frontend .env
```
API_BASE_URL=https://your-deployed-backend-url/api
GOOGLE_CLIENT_ID=your-google-client-id
```

## 🎯 Next Steps

1. Choose your backend deployment platform
2. Deploy backend and get the URL
3. Update environment variables with production URLs
4. Update Google OAuth redirect URIs
5. Build and test APK
6. Deploy to app store (optional)

## 📞 Support

If you encounter issues during deployment:
1. Check logs on your deployment platform
2. Verify environment variables are set correctly
3. Test API endpoints directly
4. Check Google OAuth configuration
