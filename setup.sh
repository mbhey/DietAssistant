#!/bin/bash

echo "🚀 Starting environment setup..."

# 1. Install Frontend Dependencies
echo "📦 Installing frontend dependencies..."
npm install

# 2. Setup Backend
echo "🐍 Setting up Python virtual environment..."
cd backend
python3 -m venv venv
source venv/bin/activate

echo "🛠️ Installing backend requirements..."
pip install -r requirements.txt

# 3. Handle .env
if [ ! -f .env ]; then
    echo "📄 Creating .env from .env.example..."
    cp .env.example .env
    echo "⚠️  IMPORTANT: Please fill in your API keys in backend/.env before running the app."
fi

cd ..
echo "✅ Setup complete! Use ./run.sh to start the app."
