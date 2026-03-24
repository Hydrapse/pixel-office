import React, { useEffect } from 'react';
import './Achievements.css';

export function AchievementPanel({ achievements, onClose }) {
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="achievement-panel" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="achievement-panel-title">🏆 成就列表</div>
      <button className="achievement-close" onClick={onClose}>✕</button>
      <div className="achievement-grid">
        {achievements.map(a => (
          <div key={a.id} className={`achievement-card ${a.unlocked ? 'unlocked' : 'locked'}`}>
            <div className="achievement-card-icon">{a.icon}</div>
            <div className="achievement-card-name">{a.name}</div>
            <div className="achievement-card-desc">{a.description}</div>
            <div className="achievement-card-progress">
              <div
                className="achievement-card-progress-fill"
                style={{ width: `${Math.min(100, (a.current / a.target) * 100)}%` }}
              />
            </div>
            <div className="achievement-card-count">{Math.min(a.current, a.target)}/{a.target}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
