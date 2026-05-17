import React, { useState } from 'react';
import { Camera, ScanBarcode, Search, Trash2, Plus, X } from 'lucide-react';
import CameraCapture from './CameraCapture';

export default function DietView({ loggedFoods, setLoggedFoods, authFetch }) {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);
  const [weight, setWeight] = useState(100);

  const [editingFood, setEditingFood] = useState(null);
  const [editWeight, setEditWeight] = useState(100);
  const [showCamera, setShowCamera] = useState(false);

  const logFood = async (payload) => {
    setLoading(true);
    try {
      const res = await authFetch('/api/food/log', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setLoggedFoods([data.food, ...loggedFoods]);
        setSearchResults([]);
        setSelectedFood(null);
        setSearchQuery('');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to log food. ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateLog = async () => {
    if (!editingFood) return;
    setLoading(true);
    try {
      const weightVal = parseFloat(editWeight);
      if (isNaN(weightVal) || weightVal <= 0) {
        alert('Please enter a valid weight.');
        return;
      }

      const res = await authFetch(`/api/food/logs/update/${editingFood.id}`, {
        method: 'POST',
        body: JSON.stringify({ weight_g: weightVal }),
      });
      const data = await res.json();
      
      if (data.status === 'success') {
        // Refresh full list to be 100% sure we have correct synced data
        const refreshRes = await authFetch('/api/food/logs');
        const refreshData = await refreshRes.json();
        if (refreshData.status === 'success') {
          setLoggedFoods(refreshData.logs);
        }
        setEditingFood(null);
      } else {
        alert('Update failed: ' + (data.detail || 'Error'));
      }
    } catch (err) {
      console.error('Update Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const deleteLog = async (id) => {
    try {
      await authFetch(`/api/food/logs/${id}`, { method: 'DELETE' });
      setLoggedFoods(loggedFoods.filter((f) => f.id !== id));
      if (editingFood?.id === id) setEditingFood(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearch = async (e) => {
    if (e.key === 'Enter' && searchQuery.trim() !== '') {
      setLoading(true);
      try {
        const res = await authFetch(`/api/food/search?query=${encodeURIComponent(searchQuery)}`, {
          method: 'POST'
        });
        const data = await res.json();
        setSearchResults(data.results || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBarcodeLog = () => {
    const code = prompt("Enter barcode number:", "5449000000996");
    if (code) logFood({ barcode: code });
  };

  const totalCals = loggedFoods.reduce((s, f) => s + (f.calories || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ margin: 0 }}>Diet & Nutrition</h2>
        <p className="text-sec">Track your meals effortlessly.</p>
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          className="btn-primary"
          style={{ flex: 1, flexDirection: 'column', gap: '8px', padding: '20px', opacity: loading ? 0.5 : 1 }}
          onClick={() => setShowCamera(true)}
          disabled={loading}
        >
          <Camera size={32} />
          <span>AI Photo Log</span>
        </button>
        
        {showCamera && (
          <CameraCapture 
            onClose={() => setShowCamera(false)}
            onCapture={(base64) => {
              logFood({ image_base64: base64 });
              setShowCamera(false);
            }}
          />
        )}
        <button
          className="btn-secondary"
          style={{ flex: 1, flexDirection: 'column', gap: '8px', padding: '20px', opacity: loading ? 0.5 : 1 }}
          onClick={handleBarcodeLog}
          disabled={loading}
        >
          <ScanBarcode size={32} />
          <span>Scan Barcode</span>
        </button>
      </div>

      <div style={{ position: 'relative' }}>
        <Search style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={20} />
        <input
          type="text"
          placeholder="Search food database... (Press Enter)"
          style={{ paddingLeft: '48px', opacity: loading ? 0.5 : 1 }}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={handleSearch}
          disabled={loading}
        />
        
        {searchResults.length > 0 && !selectedFood && (
          <div className="glass-card" style={{ 
            position: 'absolute', 
            top: '110%', 
            left: 0, 
            right: 0, 
            zIndex: 100, 
            maxHeight: '300px', 
            overflowY: 'auto',
            padding: '8px'
          }}>
            {searchResults.map((res, i) => (
              <div 
                key={i} 
                className="search-result-item" 
                style={{ padding: '12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', borderRadius: '8px' }}
                onClick={() => {
                  setSelectedFood(res);
                  setWeight(res.typical_portion_g || 100);
                }}
              >
                <span>{res.icon} {res.name}</span>
                <span className="text-sec" style={{ fontSize: '0.8rem' }}>{res.calories} kcal/100g</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedFood && (
        <div className="glass-card" style={{ border: '1px solid var(--accent-green)', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{selectedFood.icon} {selectedFood.name}</h4>
              <p className="text-sec" style={{ fontSize: '0.85rem' }}>Logging portion size</p>
            </div>
            <button onClick={() => setSelectedFood(null)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'var(--text-secondary)', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={18} /></button>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input 
                type="number" 
                value={weight} 
                onChange={(e) => setWeight(e.target.value)}
                style={{ paddingRight: '45px', textAlign: 'left' }}
                placeholder="0"
                min="1"
              />
              <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', fontSize: '0.9rem', pointerEvents: 'none' }}>g</span>
            </div>
            <button 
              className="btn-primary" 
              style={{ padding: '12px 24px', opacity: loading ? 0.7 : 1 }}
              onClick={() => logFood({ selected_food: selectedFood, weight_g: parseFloat(weight) || 100 })}
              disabled={loading}
            >
              <Plus size={18} /> Log Meal
            </button>
          </div>
        </div>
      )}

      {editingFood && (
        <div className="glass-card" style={{ border: '2px solid var(--accent-cyan)', padding: '24px', animation: 'slideDown 0.3s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h4 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--accent-cyan)' }}>{editingFood.icon} Edit: {editingFood.name}</h4>
              <p className="text-sec">Modify your portion size</p>
            </div>
            <button onClick={() => setEditingFood(null)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'var(--text-secondary)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer' }}><X size={20} /></button>
          </div>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input 
                type="number" 
                value={editWeight} 
                onChange={(e) => setEditWeight(e.target.value)}
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  paddingRight: '48px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(0, 255, 255, 0.3)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '1.1rem'
                }}
                placeholder="0"
              />
              <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-cyan)', fontWeight: '600' }}>g</span>
            </div>
            <button 
              className="btn-primary" 
              style={{ padding: '14px 28px', background: 'var(--accent-cyan)', color: '#000', fontSize: '1rem', fontWeight: '600' }}
              onClick={updateLog}
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0 }}>Today's Log</h3>
          {totalCals > 0 && (
            <span style={{ color: 'var(--accent-green)', fontWeight: 600, fontSize: '0.9rem' }}>
              {totalCals} kcal total
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {loggedFoods.length === 0 ? (
            <p className="text-sec" style={{ textAlign: 'center', padding: '20px 0' }}>No meals logged yet today.</p>
          ) : (
            loggedFoods.map((food, index) => (
              <React.Fragment key={food.id || index}>
                <div 
                  className="meal-log-card"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', padding: '4px', borderRadius: '8px' }}
                  onClick={() => {
                    setEditingFood(food);
                    setEditWeight(food.weight_g || 100);
                  }}
                >
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ width: 48, height: 48, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                      {food.icon || "🍽️"}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '600' }}>{food.name}</h4>
                      <p style={{ fontSize: '0.85rem', color: '#fff', opacity: 0.9, marginTop: '2px' }}>
                        <strong style={{ color: 'var(--accent-cyan)' }}>{food.weight_g || 100}g</strong> · P: {Math.round(food.macros?.protein_g || 0)}g · C: {Math.round(food.macros?.carbs_g || 0)}g · F: {Math.round(food.macros?.fats_g || 0)}g
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <h4 style={{ margin: 0 }}>{Math.round(food.calories)} kcal</h4>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteLog(food.id);
                      }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,77,77,0.6)', padding: '4px', display: 'flex' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {index < loggedFoods.length - 1 && (
                  <div style={{ height: '1px', background: 'var(--surface-border)' }}></div>
                )}
              </React.Fragment>
            ))
          )}
        </div>
      </div>
      <style>{`
        .search-result-item:hover, .meal-log-card:hover {
          background: rgba(255,255,255,0.05);
        }
      `}</style>
    </div>
  );
}
