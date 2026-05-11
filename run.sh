#!/bin/bash

echo "🔥 Starting AI Fitness Assistant..."

# 1. Start Backend in background
echo "⚡ Starting Backend API (Port 8888)..."
cd backend
source venv/bin/activate
uvicorn main:app --port 8888 &
BACKEND_PID=$!

# 2. Start Frontend
echo "🌐 Starting Frontend (Vite)..."
cd ..
npm run dev

# Cleanup backend on exit
trap "kill $BACKEND_PID" EXIT
