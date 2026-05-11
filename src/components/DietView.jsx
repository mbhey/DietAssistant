import React, { useState } from 'react';
import { Camera, ScanBarcode, Search } from 'lucide-react';

export default function DietView({ loggedFoods, setLoggedFoods }) {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const logFood = async (payload) => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8888/api/food/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (data.status === 'success') {
        setLoggedFoods([...loggedFoods, data.food]);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to log food via API');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoLog = () => {
    logFood({ image_base64: "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=" });
  };

  const handleBarcodeLog = () => {
    logFood({ barcode: "123456789" });
  };

  const handleSearchLog = (e) => {
    if (e.key === 'Enter' && searchQuery.trim() !== '') {
      logFood({ manual_query: searchQuery });
      setSearchQuery('');
    }
  };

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
          onClick={handlePhotoLog}
          disabled={loading}
        >
          <Camera size={32} />
          <span>AI Photo Log</span>
        </button>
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
          onKeyDown={handleSearchLog}
          disabled={loading}
        />
      </div>

      <div className="glass-card">
        <h3 style={{ marginBottom: '16px' }}>Today's Log</h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {loggedFoods.length === 0 ? (
            <p className="text-sec" style={{ textAlign: 'center', padding: '20px 0' }}>No meals logged yet today.</p>
          ) : (
            loggedFoods.map((food, index) => (
              <React.Fragment key={index}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ width: 48, height: 48, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                      {food.icon || "🍽️"}
                    </div>
                    <div>
                      <h4 style={{ margin: 0 }}>{food.name}</h4>
                      <p className="text-sec" style={{ fontSize: '0.8rem' }}>Logged</p>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <h4 style={{ margin: 0 }}>{food.calories} kcal</h4>
                    <p className="text-green" style={{ fontSize: '0.8rem' }}>{food.macros.protein_g}g Protein</p>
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
    </div>
  );
}
