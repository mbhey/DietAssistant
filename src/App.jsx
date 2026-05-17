import React, { useState, useEffect } from 'react';
import { Home, Utensils, Dumbbell, MessageSquare, User, LogOut, Calendar } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import AuthView from './components/AuthView';
import HomeView from './components/HomeView';
import DietView from './components/DietView';
import TrainView from './components/TrainView';
import AICoachView from './components/AICoachView';
import OnboardingView from './components/OnboardingView';
import ProfileView from './components/ProfileView';
import MealPlanView from './components/MealPlanView';

function App() {
  const { user, loading, error, register, login, logout, authFetch, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('home');
  const [userGoals, setUserGoals] = useState(null);
  const [loggedFoods, setLoggedFoods] = useState([]);
  const [readinessData, setReadinessData] = useState({ hrv_ms: 60, sleep_score: 80 });

  const refreshFoods = () => {
    authFetch('/api/food/logs')
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 'success') setLoggedFoods(data.logs || []);
      })
      .catch(console.error);
  };

  // After auth, load user profile from backend
  useEffect(() => {
    if (!isAuthenticated) {
      setUserGoals(null);
      setLoggedFoods([]);
      return;
    }
    authFetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) {
          const { daily_calories, macros, hrv_ms, sleep_score, ...rest } = data.profile;
          setUserGoals({ ...rest, daily_calories, macros, name: data.name });
          setReadinessData({ hrv_ms, sleep_score });
        }
      })
      .catch(console.error);

    // Load today's food logs from backend
    refreshFoods();
  }, [isAuthenticated]);

  // ── Auth screen ────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <AuthView
        onLogin={login}
        onRegister={register}
        loading={loading}
        error={error}
      />
    );
  }

  // ── Onboarding (new user with empty profile) ───────────────────────────────
  if (!userGoals) {
    return (
      <div className="app-container">
        <div className="content-area" style={{ paddingBottom: '20px' }}>
          <OnboardingView
            authFetch={authFetch}
            onComplete={(data) => {
              setUserGoals({ ...data, name: user?.name });
            }}
          />
        </div>
      </div>
    );
  }

  const handleSetLoggedFoods = (newFoods) => {
    setLoggedFoods(newFoods);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView userGoals={userGoals} loggedFoods={loggedFoods} readinessData={readinessData} setActiveTab={setActiveTab} authFetch={authFetch} refreshFoods={refreshFoods} />;
      case 'diet':
        return (
          <DietView
            loggedFoods={loggedFoods}
            setLoggedFoods={handleSetLoggedFoods}
            authFetch={authFetch}
          />
        );
      case 'train':
        return <TrainView readinessData={readinessData} authFetch={authFetch} />;
      case 'ai':
        return <AICoachView authFetch={authFetch} userGoals={userGoals} />;
      case 'plan':
        return <MealPlanView authFetch={authFetch} refreshFoods={refreshFoods} />;
      case 'profile':
        return (
          <ProfileView
            userGoals={userGoals}
            setUserGoals={setUserGoals}
            readinessData={readinessData}
            setReadinessData={setReadinessData}
            authFetch={authFetch}
            onLogout={logout}
          />
        );
      default:
        return <HomeView userGoals={userGoals} loggedFoods={loggedFoods} readinessData={readinessData} setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="app-container">
      <div className="content-area">
        {renderContent()}
      </div>

      <div className="bottom-nav">
        {[
          { id: 'home', icon: <Home />, label: 'Home' },
          { id: 'diet', icon: <Utensils />, label: 'Diet' },
          { id: 'plan', icon: <Calendar />, label: 'Plan' },
          { id: 'train', icon: <Dumbbell />, label: 'Train' },
          { id: 'ai', icon: <MessageSquare />, label: 'AI Coach' },
          { id: 'profile', icon: <User />, label: 'Profile' },
        ].map(({ id, icon, label }) => (
          <button
            key={id}
            className={`nav-item ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default App;
