import React, { useState } from 'react';
import { User, Activity, Moon, Heart, Save } from 'lucide-react';

export default function ProfileView({ userGoals, setUserGoals, readinessData, setReadinessData }) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempGoals, setTempGoals] = useState(userGoals);
  const [tempReadiness, setTempReadiness] = useState(readinessData);

  const handleSaveGoals = () => {
    setUserGoals(tempGoals);
    localStorage.setItem('user_goals', JSON.stringify(tempGoals));
    setIsEditing(false);
  };

  const handleSaveReadiness = () => {
    setReadinessData(tempReadiness);
    localStorage.setItem('readiness_data', JSON.stringify(tempReadiness));
    alert('Daily readiness updated!');
  };

  const syncFromWearable = async () => {
    try {
      const res = await fetch('http://localhost:8888/api/wearable/sync');
      const data = await res.json();
      if (data.status === 'success') {
        const newData = { hrv_ms: data.hrv_ms, sleep_score: data.sleep_score };
        setReadinessData(newData);
        setTempReadiness(newData);
        localStorage.setItem('readiness_data', JSON.stringify(newData));
        alert(`Synced from ${data.source}!`);
      }
    } catch (err) {
      console.error(err);
      alert('Wearable sync failed.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ margin: 0 }}>Profile & Settings</h2>
        <p className="text-sec">Manage your physical stats and wearable data.</p>
      </div>

      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={20} className="text-cyan" />
            Physical Stats
          </h3>
          <button className="btn-secondary" style={{ padding: '4px 12px', fontSize: '0.8rem' }} onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? 'Cancel' : 'Edit'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="text-sec">Weight</span>
            {isEditing ? (
              <input 
                type="number" 
                style={{ width: '80px', padding: '4px' }} 
                value={tempGoals.weight_kg} 
                onChange={(e) => setTempGoals({...tempGoals, weight_kg: e.target.value})}
              />
            ) : (
              <span>{userGoals.weight_kg} kg</span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="text-sec">Height</span>
             {isEditing ? (
              <input 
                type="number" 
                style={{ width: '80px', padding: '4px' }} 
                value={tempGoals.height_cm} 
                onChange={(e) => setTempGoals({...tempGoals, height_cm: e.target.value})}
              />
            ) : (
              <span>{userGoals.height_cm} cm</span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="text-sec">Goal</span>
            <span>{userGoals.goal?.replace('_', ' ') || 'Maintenance'}</span>
          </div>
          
          {isEditing && (
            <button className="btn-primary" style={{ marginTop: '10px' }} onClick={handleSaveGoals}>
              <Save size={16} /> Save Changes
            </button>
          )}
        </div>
      </div>

      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={20} className="text-green" />
            Daily Readiness
          </h3>
          <button className="btn-secondary" style={{ padding: '4px 12px', fontSize: '0.8rem' }} onClick={syncFromWearable}>
             Sync Wearable
          </button>
        </div>
        <p className="text-sec" style={{ fontSize: '0.8rem', marginBottom: '16px' }}>
          Connect your Oura, Whoop, or Apple Health data.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Heart className="text-cyan" size={20} />
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: '0.9rem' }}>HRV (ms)</span>
            </div>
            <input 
              type="number" 
              style={{ width: '80px' }} 
              value={tempReadiness.hrv_ms}
              onChange={(e) => setTempReadiness({...tempReadiness, hrv_ms: parseFloat(e.target.value)})}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Moon className="text-green" size={20} />
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: '0.9rem' }}>Sleep Score (0-100)</span>
            </div>
            <input 
              type="number" 
              style={{ width: '80px' }} 
              value={tempReadiness.sleep_score}
              onChange={(e) => setTempReadiness({...tempReadiness, sleep_score: parseFloat(e.target.value)})}
            />
          </div>
          
          <button className="btn-primary" onClick={handleSaveReadiness}>
            <Save size={16} /> Save Readiness
          </button>
        </div>
      </div>

      <button className="btn-secondary" style={{ color: '#ff4d4d', borderColor: 'rgba(255, 77, 77, 0.2)', marginTop: '20px' }} onClick={() => { localStorage.clear(); window.location.reload(); }}>
        Reset All Data
      </button>
    </div>
  );
}
