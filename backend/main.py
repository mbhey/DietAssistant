from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import json
import base64
from dotenv import load_dotenv
from openai import OpenAI
from google import genai
from google.genai import types

load_dotenv()

app = FastAPI(title="AI Fitness Assistant API")
deepseek_client = OpenAI(api_key=os.environ.get("DEEPSEEK_API_KEY"), base_url="https://api.deepseek.com")

def parse_llm_json(text):
    clean = text.strip().strip("`").removeprefix("json").strip()
    return json.loads(clean)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For dev only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "ok", "message": "AI Fitness Assistant API is running"}

class UserGoal(BaseModel):
    weight_kg: float
    height_cm: float
    goal: str

@app.post("/api/onboarding")
def handle_onboarding(user_data: UserGoal):
    try:
        prompt = f"""Elite Nutritionist. Goal: {user_data.goal}, Weight: {user_data.weight_kg}kg, Height: {user_data.height_cm}cm.
        Calculate precise daily calories and macros (protein, carbs, fats in grams).
        Return ONLY JSON: {{"daily_calories": 2500, "macros": {{"protein_g": 180, "carbs_g": 250, "fats_g": 70}}}}"""

        res = deepseek_client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"}
        )
        return parse_llm_json(res.choices[0].message.content)
    except Exception as e:
        print(f"Onboarding Error: {e}")
        # Fallback to simple formula if AI fails
        base_cals = user_data.weight_kg * 24
        return {
            "daily_calories": int(base_cals),
            "macros": {"protein_g": int(user_data.weight_kg * 2), "carbs_g": int(base_cals * 0.1), "fats_g": 60}
        }

from typing import Optional

class FoodLogRequest(BaseModel):
    image_base64: Optional[str] = None
    barcode: Optional[str] = None
    manual_query: Optional[str] = None

@app.post("/api/food/log")
def log_food(request: FoodLogRequest):
    if request.image_base64:
        try:
            client = genai.Client() # Uses GEMINI_API_KEY from env
            image_data = request.image_base64
            if "," in image_data:
                image_data = image_data.split(",")[1]
            image_bytes = base64.b64decode(image_data)
            
            prompt = """Analyze this image of food and estimate its nutritional content. 
Return ONLY a JSON object with the following structure:
{
    "name": "Name of the food (estimated)",
    "calories": 400,
    "macros": {
        "protein_g": 30,
        "carbs_g": 40,
        "fats_g": 15
    },
    "icon": "🍔"
}"""
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=[
                    prompt,
                    types.Part.from_bytes(data=image_bytes, mime_type='image/jpeg')
                ]
            )
            result_text = response.text.strip()
            if result_text.startswith("```json"):
                result_text = result_text[7:-3].strip()
            elif result_text.startswith("```"):
                result_text = result_text[3:-3].strip()
                
            data = json.loads(result_text)
            food_name = data.get("name", "AI Estimated Food")
            cals = data.get("calories", 0)
            macros = data.get("macros", {"protein_g": 0, "carbs_g": 0, "fats_g": 0})
            icon = data.get("icon", "🍽️")
        except Exception as e:
            print(f"Error calling Gemini API: {e}")
            food_name = "Error processing image"
            cals = 0
            macros = {"protein_g": 0, "carbs_g": 0, "fats_g": 0}
            icon = "❌"
    elif request.barcode:
        # Improved Barcode simulation using AI to 'lookup' a random product
        try:
            prompt = f"Product lookup for barcode: {request.barcode}. Return a random healthy food product with macros. JSON ONLY: {{\"name\": \"Product\", \"calories\": 150, \"macros\": {{\"protein_g\": 10, \"carbs_g\": 20, \"fats_g\": 5}}, \"icon\": \"🍫\"}}"
            res = deepseek_client.chat.completions.create(
                model="deepseek-v4-flash",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"}
            )
            data = parse_llm_json(res.choices[0].message.content)
            food_name = data.get("name", "Scanned Product")
            cals = data.get("calories", 0)
            macros = data.get("macros", {"protein_g": 0, "carbs_g": 0, "fats_g": 0})
            icon = data.get("icon", "📦")
        except:
            food_name = "Protein Bar (Scanned)"
            cals = 220
            macros = {"protein_g": 20, "carbs_g": 25, "fats_g": 8}
            icon = "🍫"
    else:
        # AI Manual Query Parsing
        try:
            prompt = f"""Nutritional Parser. Query: "{request.manual_query}". 
            Estimate calories and macros. Return ONLY JSON: 
            {{"name": "Food Name", "calories": 300, "macros": {{"protein_g": 20, "carbs_g": 30, "fats_g": 10}}, "icon": "🍎"}}"""
            
            res = deepseek_client.chat.completions.create(
                model="deepseek-v4-flash",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"}
            )
            data = parse_llm_json(res.choices[0].message.content)
            food_name = data.get("name", "Custom Meal")
            cals = data.get("calories", 0)
            macros = data.get("macros", {"protein_g": 0, "carbs_g": 0, "fats_g": 0})
            icon = data.get("icon", "🍽️")
        except Exception as e:
            print(f"Manual Log Error: {e}")
            food_name = request.manual_query or "Custom Meal"
            cals = 500
            macros = {"protein_g": 30, "carbs_g": 45, "fats_g": 15}
            icon = "🍽️"
        
    return {
        "status": "success",
        "food": {
            "name": food_name,
            "calories": cals,
            "macros": macros,
            "icon": icon
        }
    }

class ReadinessRequest(BaseModel):
    hrv_ms: float
    sleep_score: float

@app.post("/api/training/plan")
def get_training_plan(readiness: ReadinessRequest):
    try:
        prompt = f"""Elite AI Trainer. Readiness: HRV {readiness.hrv_ms}ms, Sleep {readiness.sleep_score}/100.
Generate JSON with 'today_session' (title, reason, duration, intensity, exercises) and 'week_schedule' (4 days)."""

        res = deepseek_client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"}
        )
        data = parse_llm_json(res.choices[0].message.content)
        return {"status": "success", **data}
    except Exception as e:
        print(f"DeepSeek Error: {e}")
        return {"status": "error", "today_session": {"title": "Rest Day", "exercises": []}, "week_schedule": []}

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: list[ChatMessage]

@app.post("/api/chat")
def handle_chat(req: ChatRequest):
    try:
        msgs = [{"role": "system", "content": "Elite Coach. Concise, actionable. Return JSON: {content, suggestions: [2]}"}]
        msgs += [{"role": "assistant" if m.role == "ai" else m.role, "content": m.content} for m in req.messages]

        res = deepseek_client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=msgs,
            response_format={"type": "json_object"}
        )
        data = parse_llm_json(res.choices[0].message.content)
        return {"status": "success", "reply": {"role": "ai", **data}}
    except Exception as e:
        print(f"Chat Error: {e}")
        return {"status": "error", "reply": {"role": "ai", "content": "Brain fog. Try again!", "suggestions": ["Retry"]}}

@app.get("/api/wearable/sync")
def sync_wearable():
    # Simulate fetching from Apple Health / Google Fit
    import random
    return {
        "status": "success",
        "hrv_ms": random.randint(40, 85),
        "sleep_score": random.randint(60, 95),
        "source": "Simulated Wearable (HealthKit API)"
    }
