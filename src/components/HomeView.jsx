import React, { useState, useEffect } from 'react';
import { Camera, Play, Activity, Heart, Moon, CheckCircle2, Circle, Clock, Utensils } from 'lucide-react';

export default function HomeView({ userGoals, loggedFoods = [], readinessData, setActiveTab, authFetch, refreshFoods }) {
  const dailyCalories = userGoals?.daily_calories || 2500;
  const targetProtein = userGoals?.macros?.protein_g || 150;
  const targetCarbs = userGoals?.macros?.carbs_g || 250;
  const targetFats = userGoals?.macros?.fats_g || 70;

  const [activePlan, setActivePlan] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editWeights, setEditWeights] = useState({}); // { item_id: weight }

  useEffect(() => {
    const fetchPlan = async () => {
      setLoadingPlan(true);
      try {
        const res = await authFetch('/api/meal-plan/active');
        const data = await res.json();
        if (data.status === 'success' && data.plan) {
          setActivePlan(data.plan);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingPlan(false);
      }
    };
    if (authFetch) fetchPlan();
  }, [authFetch]);

  const openLogModal = (meal) => {
    setSelectedMeal(meal);
    const weights = {};
    meal.items.forEach(item => {
      weights[item.id] = item.weight_g;
    });
    setEditWeights(weights);
    setShowModal(true);
  };

  const handleLogMeal = async () => {
    if (!selectedMeal) return;
    
    const item_overrides = Object.keys(editWeights).map(id => ({
      id: parseInt(id),
      weight_g: editWeights[id]
    }));

    try {
      const res = await authFetch(`/api/meal-plan/log-meal/${selectedMeal.id}`, { 
        method: 'POST',
        body: JSON.stringify({ item_overrides })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setActivePlan(prev => ({
          ...prev,
          meals: prev.meals.map(m => m.id === selectedMeal.id ? { ...m, is_logged: 1 } : m)
        }));
        if (refreshFoods) refreshFoods();
        setShowModal(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Calculate actual intake from logged foods
  const currentCals = loggedFoods.reduce((sum, food) => sum + food.calories, 0);
  const currentProtein = loggedFoods.reduce((sum, food) => sum + (food.macros?.protein_g || 0), 0);
  const currentCarbs = loggedFoods.reduce((sum, food) => sum + (food.macros?.carbs_g || 0), 0);
  const currentFats = loggedFoods.reduce((sum, food) => sum + (food.macros?.fats_g || 0), 0);

  const getPercent = (current, target) => Math.min(100, Math.round((current / target) * 100));
  const formatNum = (num) => Math.round(num * 10) / 10;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>Good Morning, {userGoals?.name || 'Alex'}!</h2>
          <p className="text-sec">Let's crush today's goals.</p>
        </div>
        <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: '#333', overflow: 'hidden' }}>
          <img src={`https://ui-avatars.com/api/?name=${userGoals?.name || 'Alex'}&background=random`} alt="Profile" style={{ width: '100%', height: '100%' }} />
        </div>
      </div>

      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'center' }}>
        <div>
          <Moon className="text-cyan" style={{ marginBottom: '8px' }} />
          <h3>{readinessData?.sleep_score || 0}%</h3>
          <p className="text-sec">Sleep</p>
        </div>
        <div>
          <Heart className="text-green" style={{ marginBottom: '8px' }} />
          <h3>{readinessData?.hrv_ms || 0}ms</h3>
          <p className="text-sec">HRV</p>
        </div>
        <div>
          <Activity className="text-cyan" style={{ marginBottom: '8px' }} />
          <h3>{readinessData?.hrv_ms > 50 ? 'High' : 'Low'}</h3>
          <p className="text-sec">Recovery</p>
        </div>
      </div>

      <div className="glass-card">
        <h3>Daily Nutrition</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px' }}>
          <div style={{ textAlign: 'center', flex: 1 }}>
            <div style={{ position: 'relative', width: '80px', height: '80px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: '6px solid var(--surface-border)', borderTopColor: 'var(--accent-green)' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>{formatNum(currentCals)}</h3>
                <p style={{ fontSize: '0.6rem', color: 'var(--text-secondary)' }}>/ {dailyCalories} kcal</p>
              </div>
            </div>
            <p className="text-sec" style={{ marginTop: '8px', fontSize: '0.8rem' }}>Calories</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, paddingLeft: '16px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Protein</span> <span>{formatNum(currentProtein)}/{targetProtein}g</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'var(--surface-border)', borderRadius: '3px' }}>
                <div style={{ width: `${getPercent(currentProtein, targetProtein)}%`, height: '100%', background: 'var(--accent-green)', borderRadius: '3px' }}></div>
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Carbs</span> <span>{formatNum(currentCarbs)}/{targetCarbs}g</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'var(--surface-border)', borderRadius: '3px' }}>
                <div style={{ width: `${getPercent(currentCarbs, targetCarbs)}%`, height: '100%', background: 'var(--accent-cyan)', borderRadius: '3px' }}></div>
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Fats</span> <span>{formatNum(currentFats)}/{targetFats}g</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'var(--surface-border)', borderRadius: '3px' }}>
                <div style={{ width: `${getPercent(currentFats, targetFats)}%`, height: '100%', background: '#FF9F0A', borderRadius: '3px' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setActiveTab('diet')}>
          <Camera size={18} />
          Log Meal
        </button>
        <button className="btn-primary" style={{ flex: 1 }} onClick={() => setActiveTab('train')}>
          <Play size={18} />
          Workout
        </button>
      </div>

      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3>Today's Plan</h3>
          {activePlan && <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)', background: 'rgba(0, 255, 255, 0.1)', padding: '2px 8px', borderRadius: '10px' }}>{activePlan.title}</span>}
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {!activePlan && !loadingPlan && (
            <div style={{ textAlign: 'center', padding: '10px' }}>
              <p className="text-sec" style={{ fontSize: '0.9rem' }}>No active meal plan. Ask the AI Coach to generate one!</p>
              <button className="btn-secondary" style={{ marginTop: '10px', width: '100%' }} onClick={() => setActiveTab('ai')}>
                Generate Plan
              </button>
            </div>
          )}

          {activePlan && activePlan.meals.filter(m => m.day_name.toLowerCase() === 'monday' || m.day_name.toLowerCase() === 'day 1').map((meal, idx) => (
            <div key={meal.id} style={{ display: 'flex', gap: '12px', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '12px', border: '1px solid var(--surface-border)' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: meal.is_logged ? 'rgba(57, 255, 20, 0.1)' : 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {meal.is_logged ? <CheckCircle2 className="text-green" size={20} /> : <Clock className="text-sec" size={20} />}
              </div>
              <div style={{ flex: 1 }}>
                <h4 style={{ margin: 0, fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {meal.meal_type}
                  {meal.is_logged && <span style={{ fontSize: '0.6rem', color: 'var(--accent-green)' }}>LOGGED</span>}
                </h4>
                <p className="text-sec" style={{ fontSize: '0.75rem' }}>
                  {meal.items.map(i => i.name).join(', ')}
                </p>
              </div>
              {!meal.is_logged && (
                <button 
                  className="btn-primary" 
                  style={{ padding: '6px 12px', fontSize: '0.75rem', height: 'auto', borderRadius: '8px' }}
                  onClick={() => openLogModal(meal)}
                >
                  Log
                </button>
              )}
            </div>
          ))}

          {loadingPlan && <div style={{ textAlign: 'center' }}>Loading your plan...</div>}
        </div>
      </div>

      {showModal && selectedMeal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'flex-end', zIndex: 1000 }}>
          <div style={{ background: 'var(--surface-color)', width: '100%', borderRadius: '24px 24px 0 0', padding: '24px', borderTop: '1px solid var(--surface-border)', animation: 'slideUp 0.3s ease-out' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3>Log {selectedMeal.meal_type}</h3>
              <button className="btn-secondary" style={{ width: 32, height: 32, padding: 0 }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            
            <p className="text-sec" style={{ marginBottom: '16px' }}>Adjust weights if needed before logging.</p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              {selectedMeal.items.map(item => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 500 }}>{item.name}</p>
                    <p className="text-sec" style={{ fontSize: '0.8rem' }}>{item.calories} kcal per {item.weight_g}g</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input 
                      type="number" 
                      value={editWeights[item.id] || item.weight_g}
                      onChange={(e) => setEditWeights({ ...editWeights, [item.id]: parseFloat(e.target.value) })}
                      style={{ width: '70px', padding: '8px', textAlign: 'center' }}
                    />
                    <span>g</span>
                  </div>
                </div>
              ))}
            </div>

            <button className="btn-primary" style={{ width: '100%', height: '50px' }} onClick={handleLogMeal}>
              Confirm & Log
            </button>
          </div>
          <style>{`
            @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
          `}</style>
        </div>
      )}
    </div>
  );
}
