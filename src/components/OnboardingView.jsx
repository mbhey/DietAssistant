import React, { useState } from 'react';
import { ArrowRight, Activity, Target, User } from 'lucide-react';

export default function OnboardingView({ onComplete, authFetch }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    weight_kg: '',
    height_cm: '',
    goal: 'maintenance'
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          weight_kg: parseFloat(formData.weight_kg),
          height_cm: parseFloat(formData.height_cm),
          goal: formData.goal
        }),
      });
      const data = await res.json();
      onComplete(data);
    } catch (error) {
      console.error('Failed to submit onboarding:', error);
      const fallback = {
        daily_calories: 2000,
        macros: { protein_g: 150, carbs_g: 200, fats_g: 60 }
      };
      onComplete(fallback);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', gap: '24px' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>Let's set up your plan!</h1>
        <p className="text-sec">Your personalized AI coach is ready.</p>
      </div>

      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <User size={16} className="text-cyan" />
            <span style={{ fontWeight: 500 }}>Weight (kg)</span>
          </label>
          <input
            type="number"
            name="weight_kg"
            placeholder="e.g. 75"
            value={formData.weight_kg}
            onChange={handleChange}
          />
        </div>

        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Activity size={16} className="text-green" />
            <span style={{ fontWeight: 500 }}>Height (cm)</span>
          </label>
          <input
            type="number"
            name="height_cm"
            placeholder="e.g. 180"
            value={formData.height_cm}
            onChange={handleChange}
          />
        </div>

        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Target size={16} className="text-cyan" />
            <span style={{ fontWeight: 500 }}>Main Goal</span>
          </label>
          <select
            name="goal"
            value={formData.goal}
            onChange={handleChange}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--surface-border)',
              color: 'white',
              padding: '12px 16px',
              borderRadius: '12px',
              width: '100%',
              fontSize: '1rem',
              outline: 'none',
              appearance: 'none'
            }}
          >
            <option value="weight_loss" style={{ color: '#000' }}>Weight Loss</option>
            <option value="maintenance" style={{ color: '#000' }}>Maintenance</option>
            <option value="muscle_gain" style={{ color: '#000' }}>Muscle Gain</option>
          </select>
        </div>
      </div>

      <button
        className="btn-primary"
        style={{ padding: '16px', fontSize: '1.1rem', opacity: loading ? 0.7 : 1 }}
        onClick={handleSubmit}
        disabled={loading}
      >
        {loading ? 'Generating plan...' : 'Generate My Plan'}
        {!loading && <ArrowRight size={20} />}
      </button>
    </div>
  );
}
