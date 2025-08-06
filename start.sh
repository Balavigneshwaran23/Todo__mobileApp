#!/bin/bash

echo "🚀 Starting Todo Task Management App..."

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if backend dependencies are installed
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    cd backend && npm install && cd ..
fi

echo "✅ Dependencies ready!"

# Start both backend and frontend
echo "🔧 Starting backend and frontend..."
npm run dev
