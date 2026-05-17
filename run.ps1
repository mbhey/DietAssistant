Write-Host "🔥 Starting AI Fitness Assistant..." -ForegroundColor Cyan

# 1. Start Backend API
Write-Host "⚡ Starting Backend API (Port 8888)..." -ForegroundColor Green
$BackendProcess = Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd backend; .\venv\Scripts\Activate.ps1; uvicorn main:app --port 8888 --reload" -PassThru

# 2. Start Frontend
Write-Host "🌐 Starting Frontend (Vite)..." -ForegroundColor Green
npm run dev

# Cleanup on exit (optional, depends on how user closes)
# Stop-Process -Id $BackendProcess.Id
