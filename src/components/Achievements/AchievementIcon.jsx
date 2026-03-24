import React from 'react';
import './Achievements.css';

export function AchievementIcon({ unlockedCount, totalCount, onClick }) {
  return (
    <div className="achievement-icon" onClick={onClick} title="成就">
      🏆
      {unlockedCount > 0 && (
        <span className="achievement-badge">{unlockedCount}</span>
      )}
    </div>
  );
}
