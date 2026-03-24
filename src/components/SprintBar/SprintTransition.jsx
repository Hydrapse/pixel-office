import React from 'react';
import './SprintBar.css';

export function SprintTransition({ phase }) {
  return (
    <div className="sprint-transition">
      <div className="sprint-transition-text">{phase.emoji} {phase.name}</div>
    </div>
  );
}
