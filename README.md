# AI Fitness & Nutrition Assistant (DietAssistant)

A premium, AI-powered personal assistant for elite fitness and nutrition tracking. Built with React, FastAPI, and cutting-edge LLMs.

## 🚀 Features

### Phase 1 & 2: Foundations & AI Integration
- **AI Food Logging**: Camera recognition (Gemini 2.5 Flash), barcode scanning, and natural language manual logging (DeepSeek).
- **Dynamic Training**: Daily readiness-based workout generation (HRV/Sleep sync).
- **AI Coach**: Persistent chat interface with voice-to-text and proactive coaching.
- **Glassmorphism UI**: High-end dark mode aesthetics with neon accents.

### Phase 3: Persistence & Auth
- **JWT Authentication**: Secure user accounts and data isolation.
- **SQLite/SQLAlchemy**: Persistent history for meals, workouts, and chat.
- **Unified Auth Wrapper**: `authFetch` ensures all API calls are secure.

### Phase 4: AI Meal Planning (In Progress)
- **Structured Planning**: AI generates multi-day meal plans based on goals.
- **One-Tap Execution**: Log planned meals directly to your daily intake.
- **Dashboard Integration**: "Today's Plan" checklist on the home screen.
- **Grocery Lists**: (Upcoming) Aggregate ingredients for the week.

## 🛠️ Tech Stack
- **Frontend**: React (Vite), Lucide-Icons, CSS Modules.
- **Backend**: Python (FastAPI), SQLAlchemy, Pydantic.
- **AI Models**: DeepSeek-V4 (Reasoning), Gemini 2.5 Flash (Vision).

## 🏃 Getting Started

### Prerequisites
- Node.js & npm
- Python 3.10+
- API Keys: `DEEPSEEK_API_KEY`, `GOOGLE_GENAI_API_KEY`

### Installation
1. Clone the repository.
2. Install frontend dependencies: `npm install`
3. Install backend dependencies: `pip install -r backend/requirements.txt`
4. Set up `.env` in the `backend/` directory.
5. Initialize DB: `python backend/create_new_tables.py`

### Running the App
- **Backend**: `cd backend && uvicorn main:app --reload`
- **Frontend**: `npm run dev`

## 📈 Project Status
See [documentation/project_status.md](documentation/project_status.md) for detailed progress.
