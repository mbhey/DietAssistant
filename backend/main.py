from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from datetime import date
import os
import json
import base64
from typing import Optional
from dotenv import load_dotenv
from openai import OpenAI
from google import genai
from google.genai import types

from database import get_db, create_tables, User, UserProfile, FoodLog, TrainingLog, ChatMessage
from auth import (
    hash_password, verify_password, create_access_token, get_current_user
)

load_dotenv()

app = FastAPI(title="AI Fitness Assistant API - Phase 4")

deepseek_client = OpenAI(
    api_key=os.environ.get("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)

# ── Create DB tables on startup ──────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    create_tables()

# ── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Helpers ───────────────────────────────────────────────────────────────────
def parse_llm_json(text: str) -> dict:
    """Robustly extract JSON from an LLM response that may have markdown fences."""
    text = text.strip()
    # Strip ```json ... ``` or ``` ... ```
    if text.startswith("```"):
        lines = text.split("\n")
        # Remove first and last fence line
        inner = lines[1:-1] if lines[-1].strip() == "```" else lines[1:]
        text = "\n".join(inner).strip()
    # Remove bare leading "json" keyword that slipped through
    if text.lower().startswith("json"):
        text = text[4:].strip()
    # Remove any character before the first '{' (like LLM chatter)
    if '{' in text:
        text = text[text.find('{'):]
    # Remove any character after the last '}'
    if '}' in text:
        text = text[:text.rfind('}')+1]
    
    return json.loads(text)


# ════════════════════════════════════════════════════════════════════════════
#  AUTH ENDPOINTS
# ════════════════════════════════════════════════════════════════════════════

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str


@app.post("/api/auth/register", status_code=201)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=req.email,
        name=req.name,
        hashed_password=hash_password(req.password)
    )
    db.add(user)
    db.flush()  # get user.id
    # Create default profile
    profile = UserProfile(user_id=user.id)
    db.add(profile)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": str(user.id)})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "name": user.name, "email": user.email}
    }


@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token({"sub": str(user.id)})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "name": user.name, "email": user.email}
    }


@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = current_user.profile
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "profile": {
            "weight_kg": profile.weight_kg if profile else 70,
            "height_cm": profile.height_cm if profile else 175,
            "goal": profile.goal if profile else "maintenance",
            "daily_calories": profile.daily_calories if profile else 2000,
            "macros": {
                "protein_g": profile.protein_g if profile else 150,
                "carbs_g": profile.carbs_g if profile else 200,
                "fats_g": profile.fats_g if profile else 60,
            },
            "hrv_ms": profile.hrv_ms if profile else 55,
            "sleep_score": profile.sleep_score if profile else 75,
        }
    }


# ════════════════════════════════════════════════════════════════════════════
#  ONBOARDING / PROFILE
# ════════════════════════════════════════════════════════════════════════════

class UserGoal(BaseModel):
    weight_kg: float
    height_cm: float
    goal: str


@app.post("/api/onboarding")
def handle_onboarding(
    user_data: UserGoal,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        prompt = f"""Elite Nutritionist. Goal: {user_data.goal}, Weight: {user_data.weight_kg}kg, Height: {user_data.height_cm}cm.
        Calculate precise daily calories and macros (protein, carbs, fats in grams).
        Return ONLY JSON: {{"daily_calories": 2500, "macros": {{"protein_g": 180, "carbs_g": 250, "fats_g": 70}}}}"""

        res = deepseek_client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"}
        )
        data = parse_llm_json(res.choices[0].message.content)
    except Exception as e:
        print(f"Onboarding AI Error: {e}")
        base_cals = user_data.weight_kg * 24
        data = {
            "daily_calories": int(base_cals),
            "macros": {
                "protein_g": int(user_data.weight_kg * 2),
                "carbs_g": int(base_cals * 0.1),
                "fats_g": 60
            }
        }

    # Persist profile
    profile = current_user.profile
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    profile.weight_kg = user_data.weight_kg
    profile.height_cm = user_data.height_cm
    profile.goal = user_data.goal
    profile.daily_calories = data.get("daily_calories", 2000)
    macros = data.get("macros", {})
    profile.protein_g = macros.get("protein_g", 150)
    profile.carbs_g = macros.get("carbs_g", 200)
    profile.fats_g = macros.get("fats_g", 60)
    db.commit()

    return data


class ProfileUpdateRequest(BaseModel):
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    goal: Optional[str] = None
    hrv_ms: Optional[float] = None
    sleep_score: Optional[float] = None


@app.put("/api/profile")
def update_profile(
    req: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    profile = current_user.profile
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    if req.weight_kg is not None:
        profile.weight_kg = req.weight_kg
    if req.height_cm is not None:
        profile.height_cm = req.height_cm
    if req.goal is not None:
        profile.goal = req.goal
    if req.hrv_ms is not None:
        profile.hrv_ms = req.hrv_ms
    if req.sleep_score is not None:
        profile.sleep_score = req.sleep_score

    db.commit()
    db.refresh(profile)
    return {"status": "success", "message": "Profile updated"}


# ════════════════════════════════════════════════════════════════════════════
#  FOOD LOGGING (with DB persistence)
# ════════════════════════════════════════════════════════════════════════════

class FoodLogRequest(BaseModel):
    image_base64: Optional[str] = None
    barcode: Optional[str] = None
    manual_query: Optional[str] = None
    selected_food: Optional[dict] = None
    weight_g: Optional[float] = 100.0  # Default to 100g if not specified

@app.post("/api/food/search")
def search_food(query: str, current_user: User = Depends(get_current_user)):
    try:
        prompt = f"""Nutritional Database. Query: "{query}". 
        Return a list of 5 likely food matches. 
        Each match must have: name, calories (per 100g), macros (protein_g, carbs_g, fats_g per 100g), emoji icon, and a typical_portion_g (suggested default weight in grams).
        Return ONLY JSON: {{"results": [ {{"name": "...", "calories": 100, "macros": {{...}}, "icon": "...", "typical_portion_g": 150}} ]}}"""
        
        res = deepseek_client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"}
        )
        return parse_llm_json(res.choices[0].message.content)
    except Exception as e:
        print(f"Search Error: {e}")
        return {"results": []}

@app.post("/api/food/log")
def log_food(
    request: FoodLogRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    food_name, cals, macros, icon = "", 0, {"protein_g": 0, "carbs_g": 0, "fats_g": 0}, "🍽️"
    weight_multiplier = (request.weight_g or 100.0) / 100.0

    if request.selected_food:
        # User selected a result from search
        food_name = request.selected_food.get("name", "Unknown Food")
        cals = request.selected_food.get("calories", 0) * weight_multiplier
        orig_macros = request.selected_food.get("macros", {})
        macros = {k: v * weight_multiplier for k, v in orig_macros.items()}
        icon = request.selected_food.get("icon", "🍽️")

    elif request.image_base64:
        try:
            client = genai.Client()
            image_data = request.image_base64
            if "," in image_data:
                image_data = image_data.split(",")[1]
            image_bytes = base64.b64decode(image_data)

            prompt = """Analyze this food image. Estimate portions and total nutritional content.
Return ONLY a JSON object:
{
    "name": "Name of the food",
    "calories": 400,
    "macros": {"protein_g": 30, "carbs_g": 40, "fats_g": 15},
    "icon": "🍔"
}"""
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=[prompt, types.Part.from_bytes(data=image_bytes, mime_type='image/jpeg')]
            )
            data = parse_llm_json(response.text)
            food_name = data.get("name", "AI Estimated Food")
            cals = data.get("calories", 0)
            macros = data.get("macros", macros)
            icon = data.get("icon", "🍽️")
        except Exception as e:
            print(f"Gemini Error: {e}")
            food_name, cals, icon = "Error processing image", 0, "❌"

    elif request.barcode:
        try:
            # Removed the specific "Chocolate Bar" example values to prevent model copying
            prompt = f'Product lookup for barcode: {request.barcode}. Identify the specific food product. Return nutritional data per 100g. JSON ONLY: {{"name": "...", "calories": 0, "macros": {{"protein_g": 0, "carbs_g": 0, "fats_g": 0}}, "icon": "..."}}'
            res = deepseek_client.chat.completions.create(
                model="deepseek-v4-flash",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"}
            )
            data = parse_llm_json(res.choices[0].message.content)
            food_name = data.get("name", "Scanned Product")
            cals = data.get("calories", 0) * weight_multiplier
            orig_macros = data.get("macros", {})
            macros = {k: v * weight_multiplier for k, v in orig_macros.items()}
            icon = data.get("icon", "📦")
        except Exception as e:
            print(f"Barcode AI Error: {e}")
            food_name, cals, icon = "Scanned Item", 200 * weight_multiplier, "📦"
            macros = {"protein_g": 10 * weight_multiplier, "carbs_g": 20 * weight_multiplier, "fats_g": 5 * weight_multiplier}

    else:
        # Manual log without selection
        try:
            prompt = f'Nutritional Parser. Query: "{request.manual_query}". Estimate total nutrition. Return ONLY JSON: {{"name": "Food Name", "calories": 300, "macros": {{"protein_g": 20, "carbs_g": 30, "fats_g": 10}}, "icon": "🍎"}}'
            res = deepseek_client.chat.completions.create(
                model="deepseek-v4-flash",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"}
            )
            data = parse_llm_json(res.choices[0].message.content)
            food_name = data.get("name", "Custom Meal")
            cals = data.get("calories", 0)
            macros = data.get("macros", macros)
            icon = data.get("icon", "🍽️")
        except Exception as e:
            print(f"Manual Log Error: {e}")
            food_name, cals, icon = request.manual_query or "Custom Meal", 500, "🍽️"
            macros = {"protein_g": 30, "carbs_g": 45, "fats_g": 15}

    # Persist to DB
    entry = FoodLog(
        user_id=current_user.id,
        name=food_name,
        calories=int(cals),
        protein_g=macros.get("protein_g", 0),
        carbs_g=macros.get("carbs_g", 0),
        fats_g=macros.get("fats_g", 0),
        weight_g=request.weight_g or 100.0,
        icon=icon
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    return {
        "status": "success",
        "food": {
            "id": entry.id,
            "name": food_name,
            "calories": int(cals),
            "macros": macros,
            "weight_g": entry.weight_g,
            "icon": icon,
            "logged_at": entry.logged_at.isoformat()
        }
    }


@app.get("/api/food/logs")
def get_food_logs(
    filter_date: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get food logs. Optionally filter by date (YYYY-MM-DD). Defaults to today."""
    query = db.query(FoodLog).filter(FoodLog.user_id == current_user.id)
    if filter_date:
        target = date.fromisoformat(filter_date)
    else:
        from datetime import datetime, timezone
        target = datetime.now(timezone.utc).date()

    from datetime import datetime, timezone
    day_start = datetime(target.year, target.month, target.day, tzinfo=timezone.utc)
    day_end = datetime(target.year, target.month, target.day, 23, 59, 59, tzinfo=timezone.utc)
    query = query.filter(FoodLog.logged_at >= day_start, FoodLog.logged_at <= day_end)
    logs = query.order_by(FoodLog.logged_at.desc()).all()

    return {
        "status": "success",
        "logs": [
            {
                "id": l.id,
                "name": l.name,
                "calories": l.calories,
                "macros": {"protein_g": l.protein_g, "carbs_g": l.carbs_g, "fats_g": l.fats_g},
                "weight_g": l.weight_g,
                "icon": l.icon,
                "logged_at": l.logged_at.isoformat()
            }
            for l in logs
        ]
    }


class UpdateFoodLogRequest(BaseModel):
    weight_g: float

@app.post("/api/food/logs/update/{log_id}")
def update_food_log(
    log_id: int,
    req: UpdateFoodLogRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    entry = db.query(FoodLog).filter(FoodLog.id == log_id, FoodLog.user_id == current_user.id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Log not found")
    
    if req.weight_g <= 0:
        raise HTTPException(status_code=400, detail="Weight must be positive")

    # Ratio based on previous weight
    # We must use float division and ensure we don't divide by zero
    old_weight = float(entry.weight_g or 100.0)
    if old_weight <= 0: old_weight = 100.0
    
    ratio = float(req.weight_g) / old_weight
    
    # Scale all values
    entry.calories = int(round(entry.calories * ratio))
    entry.protein_g = float(entry.protein_g * ratio)
    entry.carbs_g = float(entry.carbs_g * ratio)
    entry.fats_g = float(entry.fats_g * ratio)
    entry.weight_g = float(req.weight_g)
    
    db.commit()
    db.refresh(entry)
    
    return {
        "status": "success",
        "food": {
            "id": entry.id,
            "name": entry.name,
            "calories": entry.calories,
            "macros": {"protein_g": entry.protein_g, "carbs_g": entry.carbs_g, "fats_g": entry.fats_g},
            "weight_g": entry.weight_g,
            "icon": entry.icon,
            "logged_at": entry.logged_at.isoformat()
        }
    }


@app.delete("/api/food/logs/{log_id}")
def delete_food_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    entry = db.query(FoodLog).filter(FoodLog.id == log_id, FoodLog.user_id == current_user.id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Log not found")
    db.delete(entry)
    db.commit()
    return {"status": "success", "message": "Food log deleted"}


# ════════════════════════════════════════════════════════════════════════════
#  TRAINING
# ════════════════════════════════════════════════════════════════════════════

class ReadinessRequest(BaseModel):
    hrv_ms: float
    sleep_score: float


@app.post("/api/training/plan")
def get_training_plan(
    readiness: ReadinessRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        profile = current_user.profile
        recent_workouts = db.query(TrainingLog).filter(TrainingLog.user_id == current_user.id).order_by(TrainingLog.logged_at.desc()).limit(3).all()
        workout_context = ", ".join([w.session_title for w in recent_workouts]) if recent_workouts else "None"

        prompt = f"""Elite AI Trainer. 
User Goal: {profile.goal if profile else 'maintenance'}. 
Readiness: HRV {readiness.hrv_ms}ms, Sleep {readiness.sleep_score}/100.
Recent History: {workout_context}.
Generate JSON with 'today_session' (title, reason, duration, intensity, exercises[]) and 'week_schedule' (array of 4 days with day, title, duration)."""

        res = deepseek_client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"}
        )
        data = parse_llm_json(res.choices[0].message.content)
        return {"status": "success", **data}
    except Exception as e:
        print(f"Training Plan Error: {e}")
        return {
            "status": "error",
            "today_session": {"title": "Rest Day", "exercises": [], "reason": "AI unavailable", "duration": 0, "intensity": "none"},
            "week_schedule": []
        }


class TrainingLogRequest(BaseModel):
    session_title: str
    duration_minutes: int
    intensity: str
    notes: Optional[str] = ""


@app.post("/api/training/log")
def log_training(
    req: TrainingLogRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    entry = TrainingLog(
        user_id=current_user.id,
        session_title=req.session_title,
        duration_minutes=req.duration_minutes,
        intensity=req.intensity,
        notes=req.notes or ""
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return {"status": "success", "log_id": entry.id}


@app.get("/api/training/history")
def get_training_history(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    logs = (
        db.query(TrainingLog)
        .filter(TrainingLog.user_id == current_user.id)
        .order_by(TrainingLog.logged_at.desc())
        .limit(limit)
        .all()
    )
    return {
        "status": "success",
        "history": [
            {
                "id": l.id,
                "session_title": l.session_title,
                "duration_minutes": l.duration_minutes,
                "intensity": l.intensity,
                "notes": l.notes,
                "logged_at": l.logged_at.isoformat()
            }
            for l in logs
        ]
    }


# ════════════════════════════════════════════════════════════════════════════
#  AI COACH CHAT (with persistent history)
# ════════════════════════════════════════════════════════════════════════════

class ChatMsg(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMsg]
    save_history: bool = True


@app.post("/api/chat")
def handle_chat(
    req: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        print(f"--- Chat Request for User {current_user.email} ---")
        profile = current_user.profile
        
        # Fetch context: recent food and training
        recent_meals = db.query(FoodLog).filter(FoodLog.user_id == current_user.id).order_by(FoodLog.logged_at.desc()).limit(3).all()
        recent_workouts = db.query(TrainingLog).filter(TrainingLog.user_id == current_user.id).order_by(TrainingLog.logged_at.desc()).limit(3).all()
        
        meal_context = ", ".join([f"{m.name} ({m.calories}kcal)" for m in recent_meals]) if recent_meals else "None"
        workout_context = ", ".join([f"{w.session_title} ({w.intensity})" for w in recent_workouts]) if recent_workouts else "None"

        system_prompt = (
            f"You are an elite personal fitness and nutrition coach. "
            f"User profile: {profile.goal if profile else 'maintenance'} goal, "
            f"{profile.weight_kg if profile else 70}kg, {profile.height_cm if profile else 175}cm. "
            f"Recent Meals: {meal_context}. "
            f"Recent Workouts: {workout_context}. "
            f"Be concise, motivating, and actionable. "
            f"If the user asks for a meal plan, generate a structured plan in the 'meal_plan' field. "
            f"A meal plan should cover at least 1-3 days if not specified. "
            f'Return JSON: {{"content": "reply", "suggestions": [], "meal_plan": {{"title": "Plan Name", "meals": [{{"day_name": "Monday", "meal_type": "Breakfast", "items": [{{"name": "Food", "weight_g": 100, "calories": 150, "protein_g": 10, "carbs_g": 20, "fats_g": 5}}]}}]}}}}'
        )
        msgs = [{"role": "system", "content": system_prompt}]
        msgs += [
            {"role": "assistant" if m.role == "ai" else m.role, "content": m.content}
            for m in req.messages
        ]

        res = deepseek_client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=msgs,
            response_format={"type": "json_object"}
        )
        data = parse_llm_json(res.choices[0].message.content)
        reply_content = data.get("content", "")

        # Persist the latest user message + AI reply
        if req.save_history and req.messages:
            last_user = req.messages[-1]
            if last_user.role == "user":
                db.add(ChatMessage(user_id=current_user.id, role="user", content=last_user.content))
            db.add(ChatMessage(user_id=current_user.id, role="ai", content=reply_content))
            db.commit()

        return {"status": "success", "reply": {"role": "ai", **data}}
    except Exception as e:
        print(f"Chat Error: {e}")
        return {
            "status": "error",
            "reply": {"role": "ai", "content": "Brain fog. Try again!", "suggestions": ["Retry"]}
        }


@app.get("/api/chat/history")
def get_chat_history(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    msgs = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.asc())
        .limit(limit)
        .all()
    )
    return {
        "status": "success",
        "messages": [{"role": m.role, "content": m.content, "created_at": m.created_at.isoformat()} for m in msgs]
    }


# ════════════════════════════════════════════════════════════════════════════
#  MEAL PLANNING (Phase 4)
# ════════════════════════════════════════════════════════════════════════════

from database import MealPlan, PlannedMeal, PlannedItem

class PlannedItemSchema(BaseModel):
    name: str
    weight_g: float
    calories: int
    protein_g: float
    carbs_g: float
    fats_g: float

class PlannedMealSchema(BaseModel):
    day_name: str
    meal_type: str
    items: list[PlannedItemSchema]

class MealPlanCreateRequest(BaseModel):
    title: str = "Weekly Plan"
    meals: list[PlannedMealSchema]

@app.post("/api/meal-plan")
def create_meal_plan(
    req: MealPlanCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Deactivate previous plans? For now, just add new.
    # db.query(MealPlan).filter(MealPlan.user_id == current_user.id).update({"is_active": 0})
    
    plan = MealPlan(user_id=current_user.id, title=req.title, is_active=1)
    db.add(plan)
    db.flush()

    for m_req in req.meals:
        meal = PlannedMeal(
            meal_plan_id=plan.id,
            day_name=m_req.day_name,
            meal_type=m_req.meal_type
        )
        db.add(meal)
        db.flush()
        
        for i_req in m_req.items:
            item = PlannedItem(
                planned_meal_id=meal.id,
                name=i_req.name,
                weight_g=i_req.weight_g,
                calories=i_req.calories,
                protein_g=i_req.protein_g,
                carbs_g=i_req.carbs_g,
                fats_g=i_req.fats_g
            )
            db.add(item)
    
    db.commit()
    return {"status": "success", "meal_plan_id": plan.id}

@app.get("/api/meal-plan/active")
def get_active_meal_plan(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = db.query(MealPlan).filter(MealPlan.user_id == current_user.id, MealPlan.is_active == 1).order_by(MealPlan.created_at.desc()).first()
    if not plan:
        return {"status": "not_found", "plan": None}
    
    return {
        "status": "success",
        "plan": {
            "id": plan.id,
            "title": plan.title,
            "meals": [
                {
                    "id": m.id,
                    "day_name": m.day_name,
                    "meal_type": m.meal_type,
                    "is_logged": m.is_logged,
                    "items": [
                        {
                            "id": i.id,
                            "name": i.name,
                            "weight_g": i.weight_g,
                            "calories": i.calories,
                            "macros": {"protein_g": i.protein_g, "carbs_g": i.carbs_g, "fats_g": i.fats_g}
                        }
                        for i in m.items
                    ]
                }
                for m in plan.meals
            ]
        }
    }

class LogMealOverride(BaseModel):
    item_overrides: Optional[list[dict]] = None  # [{"id": 1, "weight_g": 150}, ...]

@app.post("/api/meal-plan/log-meal/{meal_id}")
def log_planned_meal(
    meal_id: int,
    req: Optional[LogMealOverride] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find the planned meal
    meal = db.query(PlannedMeal).join(MealPlan).filter(
        PlannedMeal.id == meal_id, 
        MealPlan.user_id == current_user.id
    ).first()
    
    if not meal:
        raise HTTPException(status_code=404, detail="Planned meal not found")
    
    if meal.is_logged:
        return {"status": "already_logged"}

    overrides = {o["id"]: o["weight_g"] for o in req.item_overrides} if req and req.item_overrides else {}

    # Convert to FoodLogs
    for item in meal.items:
        weight = overrides.get(item.id, item.weight_g)
        ratio = weight / item.weight_g if item.weight_g > 0 else 1.0
        
        log_entry = FoodLog(
            user_id=current_user.id,
            name=item.name,
            calories=int(round(item.calories * ratio)),
            protein_g=item.protein_g * ratio,
            carbs_g=item.carbs_g * ratio,
            fats_g=item.fats_g * ratio,
            weight_g=weight,
            icon="📅"
        )
        db.add(log_entry)
    
    meal.is_logged = 1
    db.commit()
    
    return {"status": "success"}


# ════════════════════════════════════════════════════════════════════════════
#  WEARABLE SYNC
# ════════════════════════════════════════════════════════════════════════════

@app.get("/api/wearable/sync")
def sync_wearable(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    import random
    hrv = random.randint(40, 85)
    sleep = random.randint(60, 95)

    # Persist to profile
    profile = current_user.profile
    if profile:
        profile.hrv_ms = hrv
        profile.sleep_score = sleep
        db.commit()

    return {
        "status": "success",
        "hrv_ms": hrv,
        "sleep_score": sleep,
        "source": "Simulated Wearable (HealthKit API)"
    }


# ════════════════════════════════════════════════════════════════════════════
#  HEALTH CHECK
# ════════════════════════════════════════════════════════════════════════════

@app.get("/")
def read_root():
    return {"status": "ok", "message": "AI Fitness Assistant API - Phase 4 (Meal Planning)"}
