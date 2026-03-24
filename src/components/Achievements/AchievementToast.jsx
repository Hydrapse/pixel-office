import React, { useEffect } from 'react';
import './Achievements.css';

export function AchievementToast({ achievement, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div className="achievement-toast">
      <div className="toast-icon">{achievement.icon}</div>
      <div>
        <div className="toast-text">🎉 成就解锁!</div>
        <div className="toast-subtext">{achievement.name}</div>
      </div>
    </div>
  );
}
