Write-Host "🚀 Starting environment setup..." -ForegroundColor Cyan

# 1. Install Frontend Dependencies
Write-Host "📦 Installing frontend dependencies..." -ForegroundColor Green
npm install

# 2. Setup Backend
Write-Host "🐍 Setting up Python virtual environment..." -ForegroundColor Green
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1

Write-Host "🛠️ Installing backend requirements..." -ForegroundColor Green
pip install -r requirements.txt

# 3. Handle .env
if (-not (Test-Path .env)) {
    Write-Host "📄 Creating .env from .env.example..." -ForegroundColor Yellow
    Copy-Item .env.example .env
    Write-Host "⚠️  IMPORTANT: Please fill in your API keys in backend/.env before running the app." -ForegroundColor Red
}

cd ..
Write-Host "✅ Setup complete! Use .\run.ps1 to start the app." -ForegroundColor Cyan
