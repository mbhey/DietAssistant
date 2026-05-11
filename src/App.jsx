import React, { useState, useEffect } from 'react';
import { Home, Utensils, Dumbbell, MessageSquare, User } from 'lucide-react';
import HomeView from './components/HomeView';
import DietView from './components/DietView';
import TrainView from './components/TrainView';
import AICoachView from './components/AICoachView';
import OnboardingView from './components/OnboardingView';
import ProfileView from './components/ProfileView';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [userGoals, setUserGoals] = useState(null);
  const [loggedFoods, setLoggedFoods] = useState([]);
  const [readinessData, setReadinessData] = useState({ hrv_ms: 60, sleep_score: 80 });

  useEffect(() => {
    const goals = localStorage.getItem('user_goals');
    if (goals) {
      setUserGoals(JSON.parse(goals));
    }
    const foods = localStorage.getItem('logged_foods');
    if (foods) {
      setLoggedFoods(JSON.parse(foods));
    }
    const readiness = localStorage.getItem('readiness_data');
    if (readiness) {
      setReadinessData(JSON.parse(readiness));
    }
  }, []);

  const handleSetLoggedFoods = (newFoods) => {
    setLoggedFoods(newFoods);
    localStorage.setItem('logged_foods', JSON.stringify(newFoods));
  };

  if (!userGoals) {
    return (
      <div className="app-container">
        <div className="content-area" style={{ paddingBottom: '20px' }}>
          <OnboardingView onComplete={(data) => setUserGoals(data)} />
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'home': return <HomeView userGoals={userGoals} loggedFoods={loggedFoods} />;
      case 'diet': return <DietView loggedFoods={loggedFoods} setLoggedFoods={handleSetLoggedFoods} />;
      case 'train': return <TrainView readinessData={readinessData} />;
      case 'ai': return <AICoachView />;
      case 'profile': return (
        <ProfileView 
          userGoals={userGoals} 
          setUserGoals={setUserGoals} 
          readinessData={readinessData} 
          setReadinessData={setReadinessData} 
        />
      );
      default: return <HomeView userGoals={userGoals} loggedFoods={loggedFoods} readinessData={readinessData} />;
    }
  };

  return (
    <div className="app-container">
      <div className="content-area">
        {renderContent()}
      </div>

      <div className="bottom-nav">
        <button className={`nav-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}>
          <Home />
          <span>Home</span>
        </button>
        <button className={`nav-item ${activeTab === 'diet' ? 'active' : ''}`} onClick={() => setActiveTab('diet')}>
          <Utensils />
          <span>Diet</span>
        </button>
        <button className={`nav-item ${activeTab === 'train' ? 'active' : ''}`} onClick={() => setActiveTab('train')}>
          <Dumbbell />
          <span>Train</span>
        </button>
        <button className={`nav-item ${activeTab === 'ai' ? 'active' : ''}`} onClick={() => setActiveTab('ai')}>
          <MessageSquare />
          <span>AI Coach</span>
        </button>
        <button className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
          <User />
          <span>Profile</span>
        </button>
      </div>
    </div>
  );
}

export default App;
