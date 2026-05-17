import React, { useState, useEffect } from 'react';
import { Calendar, ShoppingCart, Check, List, Loader, Trash2 } from 'lucide-react';

export default function MealPlanView({ authFetch, refreshFoods }) {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('schedule'); // schedule or grocery

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        const res = await authFetch('/api/meal-plan/active');
        const data = await res.json();
        if (data.status === 'success' && data.plan) {
          setPlan(data.plan);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (authFetch) fetchPlan();
  }, [authFetch]);

  const generateGroceryList = (meals) => {
    if (!meals) return [];
    const items = [];
    meals.forEach(m => {
      m.items.forEach(i => {
        const existing = items.find(ex => ex.name.toLowerCase() === i.name.toLowerCase());
        if (existing) {
          existing.weight_g += i.weight_g;
        } else {
          items.push({ name: i.name, weight_g: i.weight_g });
        }
      });
    });
    return items;
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}><Loader className="spin" /></div>;

  if (!plan) return (
    <div style={{ textAlign: 'center', padding: '50px' }}>
      <Calendar size={48} className="text-sec" style={{ marginBottom: '20px' }} />
      <h3>No Active Meal Plan</h3>
      <p className="text-sec">Go to the AI Coach to generate a personalized nutrition plan.</p>
      <button className="btn-secondary" style={{ marginTop: '20px' }}>
          Ask AI Coach
      </button>
    </div>
  );

  const groceryList = generateGroceryList(plan.meals);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ margin: 0 }}>Meal Planning</h2>
        <p className="text-sec">{plan.title}</p>
      </div>

      <div style={{ display: 'flex', gap: '8px', background: 'var(--surface-color)', padding: '4px', borderRadius: '12px' }}>
        <button 
          className={activeTab === 'schedule' ? 'btn-primary' : 'btn-secondary'} 
          style={{ flex: 1, height: '40px' }}
          onClick={() => setActiveTab('schedule')}
        >
          <List size={18} /> Schedule
        </button>
        <button 
          className={activeTab === 'grocery' ? 'btn-primary' : 'btn-secondary'} 
          style={{ flex: 1, height: '40px' }}
          onClick={() => setActiveTab('grocery')}
        >
          <ShoppingCart size={18} /> Groceries
        </button>
      </div>

      {activeTab === 'schedule' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '80px' }}>
          {Array.from(new Set(plan.meals.map(m => m.day_name))).map(day => (
            <div key={day}>
              <h3 style={{ fontSize: '1rem', color: 'var(--accent-cyan)', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '4px' }}>{day}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {plan.meals.filter(m => m.day_name === day).map(meal => (
                  <div key={meal.id} className="glass-card" style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ margin: 0 }}>{meal.meal_type}</h4>
                      {meal.is_logged ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-green)', fontSize: '0.75rem' }}>
                          <Check size={14} /> Logged
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Planned</span>
                      )}
                    </div>
                    <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {meal.items.map(item => (
                        <span key={item.id} style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
                          {item.name} ({item.weight_g}g)
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3>Grocery List</h3>
            <button className="btn-secondary" style={{ height: '30px', fontSize: '0.7rem', padding: '0 10px' }}>
                Export
            </button>
          </div>
          <p className="text-sec" style={{ fontSize: '0.8rem', marginBottom: '16px' }}>Aggregated items for the week.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {groceryList.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '20px' }} className="text-sec">No items found.</p>
            ) : groceryList.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontWeight: 500 }}>{item.name}</span>
                <span className="text-sec" style={{ fontSize: '0.9rem' }}>{Math.round(item.weight_g)}g</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
