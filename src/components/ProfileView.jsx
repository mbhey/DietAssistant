import React, { useState } from 'react';
import { User, Activity, Moon, Heart, Save, LogOut } from 'lucide-react';

export default function ProfileView({ userGoals, setUserGoals, readinessData, setReadinessData, authFetch, onLogout }) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempGoals, setTempGoals] = useState(userGoals);
  const [tempReadiness, setTempReadiness] = useState(readinessData);
  const [saving, setSaving] = useState(false);

  const handleSaveGoals = async () => {
    setSaving(true);
    try {
      await authFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          weight_kg: parseFloat(tempGoals.weight_kg),
          height_cm: parseFloat(tempGoals.height_cm),
          goal: tempGoals.goal,
        }),
      });
      setUserGoals(tempGoals);
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      alert('Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReadiness = async () => {
    setSaving(true);
    try {
      await authFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          hrv_ms: parseFloat(tempReadiness.hrv_ms),
          sleep_score: parseFloat(tempReadiness.sleep_score),
        }),
      });
      setReadinessData(tempReadiness);
      alert('Daily readiness updated!');
    } catch (err) {
      console.error(err);
      alert('Failed to save readiness.');
    } finally {
      setSaving(false);
    }
  };

  const syncFromWearable = async () => {
    try {
      const res = await authFetch('/api/wearable/sync');
      const data = await res.json();
      if (data.status === 'success') {
        const newData = { hrv_ms: data.hrv_ms, sleep_score: data.sleep_score };
        setReadinessData(newData);
        setTempReadiness(newData);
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
        <p className="text-sec">Manage your stats and preferences.</p>
      </div>

      {/* User Info Banner */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent-green), var(--accent-cyan))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.4rem', fontWeight: 700, color: '#000',
        }}>
          {(userGoals?.name || 'U').charAt(0).toUpperCase()}
        </div>
        <div>
          <h3 style={{ margin: 0 }}>{userGoals?.name || 'User'}</h3>
          <p className="text-sec" style={{ fontSize: '0.85rem' }}>{userGoals?.goal?.replace('_', ' ') || 'maintenance'} goal</p>
        </div>
      </div>

      {/* Physical Stats */}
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
              <input type="number" style={{ width: '80px', padding: '4px' }} value={tempGoals.weight_kg} onChange={(e) => setTempGoals({ ...tempGoals, weight_kg: e.target.value })} />
            ) : (
              <span>{userGoals.weight_kg} kg</span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="text-sec">Height</span>
            {isEditing ? (
              <input type="number" style={{ width: '80px', padding: '4px' }} value={tempGoals.height_cm} onChange={(e) => setTempGoals({ ...tempGoals, height_cm: e.target.value })} />
            ) : (
              <span>{userGoals.height_cm} cm</span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="text-sec">Goal</span>
            <span>{userGoals.goal?.replace('_', ' ') || 'Maintenance'}</span>
          </div>

          {isEditing && (
            <button className="btn-primary" style={{ marginTop: '10px' }} onClick={handleSaveGoals} disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </div>
      </div>

      {/* Daily Readiness */}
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
              onChange={(e) => setTempReadiness({ ...tempReadiness, hrv_ms: parseFloat(e.target.value) })}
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
              onChange={(e) => setTempReadiness({ ...tempReadiness, sleep_score: parseFloat(e.target.value) })}
            />
          </div>

          <button className="btn-primary" onClick={handleSaveReadiness} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Readiness'}
          </button>
        </div>
      </div>

      {/* Logout */}
      <button
        className="btn-secondary"
        style={{ color: '#ff4d4d', borderColor: 'rgba(255, 77, 77, 0.2)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}
        onClick={onLogout}
      >
        <LogOut size={16} />
        Sign Out
      </button>
    </div>
  );
}
