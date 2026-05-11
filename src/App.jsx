import React, { useState, useEffect } from 'react';
import { Home, Utensils, Dumbbell, MessageSquare, User } from 'lucide-react';
import HomeView from './components/HomeView';
import DietView from './components/DietView';
import TrainView from './components/TrainView';
import AICoachView from './components/AICoachView';
import OnboardingView from './components/OnboardingView';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [userGoals, setUserGoals] = useState(null);
  const [loggedFoods, setLoggedFoods] = useState([]);

  useEffect(() => {
    const goals = localStorage.getItem('user_goals');
    if (goals) {
      setUserGoals(JSON.parse(goals));
    }
    const foods = localStorage.getItem('logged_foods');
    if (foods) {
      setLoggedFoods(JSON.parse(foods));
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
      case 'train': return <TrainView />;
      case 'ai': return <AICoachView />;
      case 'profile': return <div className="p-4"><h2>Profile (Coming Soon)</h2><button className="btn-secondary" onClick={() => { localStorage.removeItem('user_goals'); localStorage.removeItem('logged_foods'); setUserGoals(null); setLoggedFoods([]); }}>Reset App</button></div>;
      default: return <HomeView userGoals={userGoals} loggedFoods={loggedFoods} />;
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
