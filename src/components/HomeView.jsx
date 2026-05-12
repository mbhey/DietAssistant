import React from 'react';
import { Camera, Play, Activity, Heart, Moon } from 'lucide-react';

export default function HomeView({ userGoals, loggedFoods = [], readinessData, setActiveTab }) {
  const dailyCalories = userGoals?.daily_calories || 2500;
  const targetProtein = userGoals?.macros?.protein_g || 150;
  const targetCarbs = userGoals?.macros?.carbs_g || 250;
  const targetFats = userGoals?.macros?.fats_g || 70;

  // Calculate actual intake from logged foods
  const currentCals = loggedFoods.reduce((sum, food) => sum + food.calories, 0);
  const currentProtein = loggedFoods.reduce((sum, food) => sum + food.macros.protein_g, 0);
  const currentCarbs = loggedFoods.reduce((sum, food) => sum + food.macros.carbs_g, 0);
  const currentFats = loggedFoods.reduce((sum, food) => sum + food.macros.fats_g, 0);

  const getPercent = (current, target) => Math.min(100, Math.round((current / target) * 100));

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
                <h3 style={{ margin: 0, fontSize: '1rem' }}>{currentCals}</h3>
                <p style={{ fontSize: '0.6rem', color: 'var(--text-secondary)' }}>/ {dailyCalories} kcal</p>
              </div>
            </div>
            <p className="text-sec" style={{ marginTop: '8px', fontSize: '0.8rem' }}>Calories</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, paddingLeft: '16px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Protein</span> <span>{currentProtein}/{targetProtein}g</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'var(--surface-border)', borderRadius: '3px' }}>
                <div style={{ width: `${getPercent(currentProtein, targetProtein)}%`, height: '100%', background: 'var(--accent-green)', borderRadius: '3px' }}></div>
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Carbs</span> <span>{currentCarbs}/{targetCarbs}g</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'var(--surface-border)', borderRadius: '3px' }}>
                <div style={{ width: `${getPercent(currentCarbs, targetCarbs)}%`, height: '100%', background: 'var(--accent-cyan)', borderRadius: '3px' }}></div>
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Fats</span> <span>{currentFats}/{targetFats}g</span>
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
        <h3>Upcoming Today</h3>
        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-cyan)' }}></div>
            <div>
              <h4 style={{ margin: 0, fontWeight: 500 }}>Lunch</h4>
              <p className="text-sec" style={{ fontSize: '0.8rem' }}>Suggested: 600 kcal, High Pro</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-green)' }}></div>
            <div>
              <h4 style={{ margin: 0, fontWeight: 500 }}>Evening Run</h4>
              <p className="text-sec" style={{ fontSize: '0.8rem' }}>45 mins active recovery</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
