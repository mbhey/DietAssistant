# Deployment Guide: AI Fitness & Nutrition Assistant

This guide explains how to deploy the application using Docker and Cloud providers like Railway or Render.

## Local Production Testing (Docker Compose)

To test the entire stack locally in a production-like environment:

1. **Set Environment Variables**:
   Create a `.env` file in the root directory (do not commit this):
   ```env
   DEEPSEEK_API_KEY=your_key_here
   GEMINI_API_KEY=your_key_here
   JWT_SECRET=your_secret_here
   ```

2. **Run with Docker Compose**:
   ```bash
   docker-compose up --build
   ```

3. **Access the App**:
   - Frontend: `http://localhost`
   - Backend API: `http://localhost/api` (proxied via Nginx)
   - PostgreSQL: `localhost:5432`

## Cloud Deployment (Railway Example)

Railway is recommended for its ease of use with Docker and PostgreSQL.

1. **Push Code to GitHub**:
   Ensure all changes are committed and pushed to your repository.

2. **Create a New Project on Railway**:
   - Go to [Railway.app](https://railway.app/).
   - Click "New Project" -> "Deploy from GitHub repo".
   - Select your repository.

3. **Add PostgreSQL Service**:
   - Click "Add" -> "Database" -> "Add PostgreSQL".
   - Railway will automatically provide a `DATABASE_URL` environment variable.

4. **Configure Services**:
   - **Backend**:
     - Service Settings: Set the build to use `Dockerfile.backend`.
     - Variables: Add `GEMINI_API_KEY`, `DEEPSEEK_API_KEY`, and `JWT_SECRET`.
     - `DATABASE_URL` will be linked automatically if you use Railway's reference system.
   - **Frontend**:
     - Service Settings: Set the build to use `Dockerfile.frontend`.
     - The Nginx config is set to proxy `/api` to `http://backend:8000`. Ensure your backend service is named `backend` in Railway or update `nginx.conf`.

5. **Deployment**:
   Railway will build the containers and deploy them. Once finished, you will get a public URL for your frontend.

## Database Migrations

The application uses SQLAlchemy with `Base.metadata.create_all(bind=engine)`. On first run against a fresh PostgreSQL database, it will automatically create the required tables. For future schema changes, it is recommended to integrate **Alembic**.

## Camera Permissions

Ensure your cloud deployment uses **HTTPS**. Browsers will not allow camera access via `getUserMedia` on non-secure origins (except for localhost).
