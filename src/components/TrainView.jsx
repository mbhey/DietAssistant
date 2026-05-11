import React, { useState, useEffect } from 'react';
import { Play, CheckCircle, ChevronRight, Activity, Loader } from 'lucide-react';

export default function TrainView() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        // Send mock readiness data (e.g., low HRV simulation)
        const response = await fetch('http://localhost:8888/api/training/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hrv_ms: 45, sleep_score: 65 })
        });
        const data = await response.json();
        setPlan(data);
      } catch (err) {
        console.error("Failed to load training plan", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlan();
  }, []);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}><Loader className="spin" /></div>;
  }

  if (!plan) {
    return <div>Error loading training plan.</div>;
  }

  const { today_session, week_schedule } = plan;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>Training</h2>
          <p className="text-sec">Your dynamic plan for today.</p>
        </div>
        <div style={{ background: 'var(--surface-color)', padding: '8px 12px', borderRadius: '20px', border: '1px solid var(--surface-border)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Activity size={16} className={today_session.intensity === 'Low' ? "text-cyan" : "text-green"} />
          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{today_session.intensity === 'Low' ? 'Active Recovery' : 'Primed'}</span>
        </div>
      </div>

      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '24px', background: 'linear-gradient(135deg, rgba(57, 255, 20, 0.1) 0%, rgba(0, 0, 0, 0) 100%)' }}>
          <h3 style={{ margin: 0, fontSize: '1.4rem' }}>{today_session.title}</h3>
          <p className="text-sec" style={{ marginTop: '8px' }}>{today_session.reason}</p>
          
          <div style={{ display: 'flex', gap: '16px', marginTop: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="text-sec" style={{ fontSize: '0.8rem' }}>Duration</span>
              <span style={{ fontWeight: 600 }}>{today_session.duration}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="text-sec" style={{ fontSize: '0.8rem' }}>Intensity</span>
              <span style={{ fontWeight: 600, color: today_session.intensity === 'Low' ? 'var(--accent-cyan)' : 'var(--accent-green)' }}>{today_session.intensity}</span>
            </div>
          </div>
          
          <div style={{ marginTop: '20px' }}>
            <span className="text-sec" style={{ fontSize: '0.8rem' }}>Exercises</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
              {today_session.exercises.map((ex, i) => (
                <span key={i} style={{ background: 'rgba(255,255,255,0.1)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>{ex}</span>
              ))}
            </div>
          </div>
        </div>
        <div style={{ padding: '16px' }}>
          <button className="btn-primary" style={{ width: '100%', padding: '16px', fontSize: '1.1rem' }}>
            <Play fill="#000" size={20} />
            Start Session
          </button>
        </div>
      </div>

      <div>
        <h3 style={{ marginBottom: '16px' }}>This Week's Plan</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {week_schedule.map((day, i) => {
            const isToday = day.status === 'today';
            const isDone = day.status === 'done' || (i < week_schedule.findIndex(d => d.status === 'today'));
            
            return (
              <div key={i} className="glass-card" style={{ 
                padding: '16px', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                opacity: isDone ? 0.6 : 1,
                border: isToday ? '1px solid var(--accent-cyan)' : '1px solid var(--surface-border)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {isDone ? (
                    <CheckCircle className="text-green" size={24} />
                  ) : isToday ? (
                    <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent-cyan)' }}></div>
                    </div>
                  ) : (
                    <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--surface-border)' }}></div>
                  )}
                  <div>
                    <h4 style={{ margin: 0 }}>{day.title}</h4>
                    <p className={isToday ? "text-cyan" : "text-sec"} style={{ fontSize: '0.8rem' }}>{day.day}</p>
                  </div>
                </div>
                {!isDone && <ChevronRight size={20} className="text-sec" />}
              </div>
            );
          })}
        </div>
      </div>
      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
