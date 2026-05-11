# Project Status

## Current Phase: Phase 2 (AI & Vision Integration)

### Completed Work
- **Frontend Infrastructure**: React (Vite) app setup with persistent navigation and dark-mode glassmorphism styling.
- **Backend Infrastructure**: FastAPI app with CORS middleware.
- **Onboarding (Phase 1 & 2)**: UI implemented and wired to DeepSeek-V4 API to dynamically generate macros.
- **Food Logging (Phase 1 & 2)**: Diet tab UI complete. Camera/Photo logging wired to Gemini 2.5 Flash for image recognition. Manual queries wired to DeepSeek-V4.
- **Dynamic Training (Phase 1 & 2)**: Train tab UI complete. Fetches daily readiness (HRV/Sleep) from local state and requests a dynamically adjusted workout plan from DeepSeek-V4.
- **AI Coach Chat (Phase 1 & 2)**: Chat UI complete with message history, typing indicators, and **Voice Input (Web Speech API)**. Wired to DeepSeek-V4.
- **Profile Module**: Implemented UI to modify Readiness Data and User Goals. Includes **Wearable Sync (Simulated API)** to fetch real-looking HRV/Sleep data.
- **Barcode Lookup**: Enhanced barcode logging logic to use DeepSeek-V4 for "guessing" nutritional content of scanned items.

### Recent Updates (Phase 2 Migration)
- Replaced mock AI logic in the backend with real API calls using the `openai` SDK (for DeepSeek) and `google-genai` SDK.
- Changed backend port to `8888` (from `8000`).
- Updated frontend fetch requests to point to port `8888`.
- Integrated `.env` configuration for securely managing `DEEPSEEK_API_KEY` and `GEMINI_API_KEY`.
- Created comprehensive `documentation/` folder for architecture, wireframes, and status.

### Next Steps & Action Items (Phase 3: Persistence & Auth)
1. **Database Persistence**: Swap out `localStorage` for a proper database like PostgreSQL (using SQLAlchemy or SQLModel) to permanently save food logs, training history, and chat context.
2. **User Authentication**: Implement JWT-based auth and secure login routes.
3. **Cloud Deployment**: Prepare the app for deployment (Dockerization, environment config).
4. **Enhanced Prompts**: Fine-tune the DeepSeek and Gemini system prompts to guarantee stable JSON parsing in edge cases.
