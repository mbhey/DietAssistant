from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from datetime import datetime, timezone
import os

DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./fitness_assistant.db")

# SQLite needs check_same_thread=False; safe to pass for Postgres too
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ---------- Models ----------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # One-to-one profile
    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete")
    food_logs = relationship("FoodLog", back_populates="user", cascade="all, delete")
    training_logs = relationship("TrainingLog", back_populates="user", cascade="all, delete")
    chat_messages = relationship("ChatMessage", back_populates="user", cascade="all, delete")
    meal_plans = relationship("MealPlan", back_populates="user", cascade="all, delete")


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    weight_kg = Column(Float, default=70.0)
    height_cm = Column(Float, default=175.0)
    goal = Column(String, default="maintenance")
    daily_calories = Column(Integer, default=2000)
    protein_g = Column(Integer, default=150)
    carbs_g = Column(Integer, default=200)
    fats_g = Column(Integer, default=60)
    hrv_ms = Column(Float, default=55.0)
    sleep_score = Column(Float, default=75.0)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="profile")


class FoodLog(Base):
    __tablename__ = "food_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    name = Column(String, nullable=False)
    calories = Column(Integer, default=0)
    protein_g = Column(Float, default=0)
    carbs_g = Column(Float, default=0)
    fats_g = Column(Float, default=0)
    weight_g = Column(Float, default=100.0)
    icon = Column(String, default="🍽️")
    logged_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    user = relationship("User", back_populates="food_logs")


class TrainingLog(Base):
    __tablename__ = "training_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    session_title = Column(String, nullable=False)
    duration_minutes = Column(Integer, default=0)
    intensity = Column(String, default="moderate")
    notes = Column(Text, default="")
    logged_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    user = relationship("User", back_populates="training_logs")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    role = Column(String, nullable=False)  # "user" or "ai"
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    user = relationship("User", back_populates="chat_messages")


class MealPlan(Base):
    __tablename__ = "meal_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, default="Weekly Plan")
    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="meal_plans")
    meals = relationship("PlannedMeal", back_populates="meal_plan", cascade="all, delete")


class PlannedMeal(Base):
    __tablename__ = "planned_meals"

    id = Column(Integer, primary_key=True, index=True)
    meal_plan_id = Column(Integer, ForeignKey("meal_plans.id"), nullable=False)
    day_name = Column(String, nullable=False)  # e.g., "Monday"
    meal_type = Column(String, nullable=False)  # e.g., "Breakfast"
    is_logged = Column(Integer, default=0)

    meal_plan = relationship("MealPlan", back_populates="meals")
    items = relationship("PlannedItem", back_populates="planned_meal", cascade="all, delete")


class PlannedItem(Base):
    __tablename__ = "planned_items"

    id = Column(Integer, primary_key=True, index=True)
    planned_meal_id = Column(Integer, ForeignKey("planned_meals.id"), nullable=False)
    name = Column(String, nullable=False)
    weight_g = Column(Float, default=100.0)
    calories = Column(Integer, default=0)
    protein_g = Column(Float, default=0)
    carbs_g = Column(Float, default=0)
    fats_g = Column(Float, default=0)

    planned_meal = relationship("PlannedMeal", back_populates="items")


# ---------- Helpers ----------

def get_db():
    """Dependency for FastAPI routes."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables():
    Base.metadata.create_all(bind=engine)
