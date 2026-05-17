import React, { useState, useEffect } from 'react';
import { Play, CheckCircle, ChevronRight, Activity, Loader, Trophy } from 'lucide-react';

export default function TrainView({ readinessData, authFetch }) {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionLogged, setSessionLogged] = useState(false);
  const [history, setHistory] = useState([]);

  const fetchPlan = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/training/plan', {
        method: 'POST',
        body: JSON.stringify(readinessData),
      });
      const data = await res.json();
      setPlan(data);
    } catch (err) {
      console.error('Failed to load training plan', err);
      setPlan({ status: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await authFetch('/api/training/history?limit=3');
        const data = await res.json();
        if (data.status === 'success') setHistory(data.history);
      } catch (err) {
        console.error('Failed to load training history', err);
      }
    };

    fetchPlan();
    fetchHistory();
  }, []);

  const logSession = async () => {
    if (!plan?.today_session) return;
    try {
      await authFetch('/api/training/log', {
        method: 'POST',
        body: JSON.stringify({
          session_title: plan.today_session.title,
          duration_minutes: parseInt(plan.today_session.duration) || 45,
          intensity: plan.today_session.intensity || 'moderate',
          notes: plan.today_session.reason || '',
        }),
      });
      setSessionLogged(true);
    } catch (err) {
      console.error('Failed to log session', err);
    }
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}><Loader className="spin" /></div>;
  }

  if (!plan || plan.status === 'error') {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <p style={{ marginBottom: '16px', color: 'var(--text-secondary)' }}>Unable to load your training plan right now.</p>
        <button className="btn-secondary" onClick={fetchPlan}>Retry</button>
      </div>
    );
  }

  const today_session = plan.today_session || {};
  const week_schedule = plan.week_schedule || [];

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
          <h3 style={{ margin: 0, fontSize: '1.4rem' }}>{today_session.title || 'Rest Day'}</h3>
          <p className="text-sec" style={{ marginTop: '8px' }}>{today_session.reason || 'AI is taking a breather.'}</p>

          <div style={{ display: 'flex', gap: '16px', marginTop: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="text-sec" style={{ fontSize: '0.8rem' }}>Duration</span>
              <span style={{ fontWeight: 600 }}>{today_session.duration || '0'}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="text-sec" style={{ fontSize: '0.8rem' }}>Intensity</span>
              <span style={{ fontWeight: 600, color: today_session.intensity === 'Low' ? 'var(--accent-cyan)' : 'var(--accent-green)' }}>{today_session.intensity || 'None'}</span>
            </div>
          </div>

          <div style={{ marginTop: '20px' }}>
            <span className="text-sec" style={{ fontSize: '0.8rem' }}>Exercises</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
              {(today_session.exercises || []).map((ex, i) => {
                const isObject = typeof ex === 'object' && ex !== null;
                return (
                  <div key={i} style={{ 
                    background: 'rgba(255,255,255,0.05)', 
                    padding: '12px', 
                    borderRadius: '12px', 
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600 }}>{isObject ? ex.name : ex}</span>
                      {isObject && (
                        <span className="text-sec" style={{ fontSize: '0.75rem' }}>
                          {ex.sets} sets · {ex.reps} reps {ex.rest && `· ${ex.rest} rest`}
                        </span>
                      )}
                    </div>
                    {isObject && <Activity size={14} className="text-sec" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div style={{ padding: '16px' }}>
          {sessionLogged ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', color: 'var(--accent-green)', fontWeight: 600 }}>
              <Trophy size={20} /> Session Logged! Great work!
            </div>
          ) : (
            today_session.title && (
              <button className="btn-primary" style={{ width: '100%', padding: '16px', fontSize: '1.1rem' }} onClick={logSession}>
                <Play fill="#000" size={20} />
                Start & Log Session
              </button>
            )
          )}
        </div>
      </div>

      {week_schedule.length > 0 && (
        <div>
          <h3 style={{ marginBottom: '16px' }}>This Week's Plan</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {week_schedule.map((day, i) => {
              const isToday = day.status === 'today';
              const todayIdx = week_schedule.findIndex((d) => d.status === 'today');
              const isDone = day.status === 'done' || (todayIdx !== -1 && i < todayIdx);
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
      )}

      {history.length > 0 && (
        <div>
          <h3 style={{ marginBottom: '12px' }}>Recent Sessions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {history.map((h) => (
              <div key={h.id} className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{h.session_title}</h4>
                  <p className="text-sec" style={{ fontSize: '0.75rem' }}>{new Date(h.logged_at).toLocaleDateString()}</p>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--accent-green)', fontWeight: 600 }}>{h.duration_minutes} min</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
