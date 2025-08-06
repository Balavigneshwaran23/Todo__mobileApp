@echo off
echo 🚀 Starting Todo Task Management App...

if not exist "node_modules" (
    echo 📦 Installing dependencies...
    npm install
)

if not exist "backend\node_modules" (
    echo 📦 Installing backend dependencies...
    cd backend && npm install && cd ..
)

echo ✅ Dependencies ready!

echo 🔧 Starting backend and frontend...
npm run dev
