# Architecture & Execution Plan: AI Fitness & Nutrition Assistant

## 1. High-Level System Architecture

### 1.1 Mobile App Architecture (Web/PWA MVP)
- **Pattern**: Clean Architecture with React (Vite).
- **Layers**:
  - **UI Layer**: React Functional Components (`src/components/`).
  - **State Management**: React Hooks (`useState`, `useEffect`) and `localStorage` for persistence.
  - **API Integration**: Native `fetch` calling the local FastAPI backend.

### 1.2 Backend Architecture
- **Pattern**: Modular Monolith.
- **Components**:
  - **API Gateway**: FastAPI (`main.py`).
  - **AI Integration**: 
    - `DeepSeek-V4` for NLP/Reasoning (Diet generation, Training plans, Chat).
    - `Gemini 2.5 Flash` for Vision (Food Image logging).
  - **Endpoints**:
    - `/api/onboarding`: Generates daily macro targets.
    - `/api/food/log`: Processes images/barcodes/text for macro estimation.
    - `/api/training/plan`: Dynamic workout generation based on HRV/Sleep.
    - `/api/chat`: Conversational AI coach interface.

### 1.3 AI/ML Pipeline Architecture
```mermaid
graph TD
    A[React Client] -->|HTTP| B(FastAPI Backend)
    B --> C{AI Agent Service}
    C -->|Image Base64| D[Gemini 2.5 Flash]
    C -->|Text Prompts| E[DeepSeek-V4 Flash]
    D --> B
    E --> B
    B --> A
```

### 1.4 Database Schema (Mocked via LocalStorage currently)
- **UserGoals**: name, weight_kg, height_cm, goal, daily_calories, macros
- **LoggedFoods**: list of {name, calories, macros, icon}
- **ReadinessData**: hrv_ms, sleep_score

---

## 2. Feature-by-Feature Technical Breakdown

| Feature | Internal Workflow | APIs / Models |
|---|---|---|
| **Onboarding** | Client form -> POST `/api/onboarding` -> LLM reasoning -> Saves to LocalStorage | DeepSeek-V4 |
| **Food Recognition** | Client uploads base64 image -> POST `/api/food/log` -> Vision API -> Logs macros | Gemini 2.5 Flash |
| **Manual Logging** | Client searches text -> POST `/api/food/log` -> LLM macro extraction -> Logs macros | DeepSeek-V4 |
| **Training Generation** | Client sends readiness -> POST `/api/training/plan` -> LLM adjusts plan -> Returns JSON | DeepSeek-V4 |
| **AI Coach Chat** | Client sends message history -> POST `/api/chat` -> LLM responds with text & suggestions | DeepSeek-V4 |

---

## 3. Tech Stack

- **Frontend**: React (Vite), CSS Modules, Lucide-React for icons.
- **Backend**: Python, FastAPI, Uvicorn, Pydantic.
- **AI Models**: Google GenAI (Gemini), OpenAI SDK (DeepSeek).

---

## 4. Development Roadmap

### Phase 1: MVP (Complete)
- Basic auth & onboarding questionnaire.
- Manual food logging + mock UI.
- Pre-set training templates.
- Basic AI coach UI.

### Phase 2: AI & Vision Integration (Complete)
- [x] AI food image recognition integration (Gemini).
- [x] Dynamic workout generation based on daily readiness (DeepSeek).
- [x] AI chat interface for fitness/diet queries (DeepSeek).
- [x] Wearable integration (Simulated API for HRV/Sleep sync).
- [x] Voice-to-Text input for AI Coach.

### Phase 3: Persistence & Security (Complete)
- [x] Database integration (SQLite/SQLAlchemy).
- [x] User authentication (JWT).
- [x] Persistent history for chat, food, and training.
- [x] Auth-guarded API endpoints.

### Phase 4: AI Meal Planning & Execution (In Progress)
- [ ] **Meal Plan Models**: `MealPlan`, `PlannedMeal`, `PlannedItem` for structured multi-day planning.
- [ ] **AI Planning Engine**: DeepSeek-powered meal plan generation from chat context.
- [ ] **One-Tap Logging**: Transition from "Planned" to "Logged" with single click.
- [ ] **Execution Dashboard**: Track daily completion of planned nutrition.
- [ ] **Grocery Lists**: Aggregate ingredients from upcoming planned meals.
