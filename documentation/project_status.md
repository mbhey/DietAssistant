# Project Status

## Current Phase: Phase 3 (Persistence & Auth) ✅ COMPLETE

### Completed Work

#### Phase 1 & 2 (Foundation & AI Integration)
- **Frontend Infrastructure**: React (Vite) app with persistent navigation and dark-mode glassmorphism styling.
- **Backend Infrastructure**: FastAPI app with CORS middleware.
- **Onboarding**: UI wired to DeepSeek for dynamic macro generation.
- **Food Logging**: Camera/Photo logging (Gemini 2.5 Flash), barcode scanning (DeepSeek), manual text queries.
- **Dynamic Training**: Daily readiness (HRV/Sleep) fetched and used to generate AI workout plans via DeepSeek.
- **AI Coach Chat**: Chat UI with message history, typing indicators, and Voice Input (Web Speech API).
- **Profile Module**: Modify readiness data, user goals, Wearable Sync (Simulated API).
- **Barcode Lookup**: DeepSeek-powered nutritional guessing for scanned barcodes.

#### Phase 3 (Persistence & Auth) — Implemented 2026-05-12
- **Database Layer**: SQLAlchemy ORM with SQLite (local dev) / PostgreSQL-ready. Models: `User`, `UserProfile`, `FoodLog`, `TrainingLog`, `ChatMessage`.
- **JWT Authentication**: Register and Login endpoints with bcrypt password hashing and 7-day JWT tokens (PyJWT 2.12 RFC-7519 compliant — `sub` as string).
- **Auth Middleware**: `get_current_user` FastAPI dependency injected on every protected route.
- **Protected Endpoints**: All AI, food, training, chat, profile, and wearable endpoints now require a valid Bearer token.
- **Persistent Food Logs**: Food entries saved to DB per user. GET `/api/food/logs` (with date filter) and DELETE `/api/food/logs/{id}` available.
- **Persistent Training History**: Sessions logged to DB via POST `/api/training/log`. GET `/api/training/history` for last N sessions.
- **Persistent Chat History**: Every user/AI exchange saved to DB. GET `/api/chat/history` loads prior conversation on page load.
- **Profile Persistence**: User profile (weight, height, goal, HRV, sleep) saved to DB via PUT `/api/profile`.
- **Frontend Auth Flow**: `useAuth` hook manages login/register/logout with token in `localStorage`. `AuthView` with login/register tab toggle, password visibility toggle.
- **authFetch Wrapper**: Auto-injects Bearer token on all API calls. All components (DietView, TrainView, AICoachView, ProfileView, OnboardingView) migrated from raw `fetch` to `authFetch`.
- **TrainView History**: Shows last 3 sessions from DB, "Start & Log Session" button persists to DB.
- **AI Coach Persistent Context**: Chat history loaded from DB on mount; conversation survives page reloads.
- **ProfileView Enhancements**: User banner with avatar initial, Sign Out button.

### Recent Bug Fixes (Phase 3)
- **bcrypt 5.0 incompatibility**: Downgraded to `bcrypt==4.3.0` (passlib 1.7.4 has a bug with bcrypt 5.0 on Python 3.13).
- **PyJWT 2.12 RFC compliance**: `sub` claim must be a string — fixed `create_access_token` calls to pass `str(user.id)`.

### Next Steps — Phase 4 Options
1. **Cloud Deployment**: Dockerize the app (Dockerfile for backend + Nginx for frontend), configure for Railway/Render/Fly.io.
2. **PostgreSQL Migration**: Swap `DATABASE_URL` to a hosted Postgres instance for production persistence.
3. **Real Camera Integration**: Replace the placeholder base64 in Photo Log with actual `<input type="file" accept="image/*" capture="environment">`.
4. **Push Notifications / Reminders**: Add daily meal and workout reminders.
5. **Enhanced Prompt Engineering**: System prompts that include user macros and training history for more personalized AI responses.
