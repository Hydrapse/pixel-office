import React from 'react';
import './SprintBar.css';

export function SprintBar({ phases, phaseIndex, progress, sprintCount, currentPhase }) {
  return (
    <div className="sprint-bar">
      <div className="sprint-phases">
        {phases.map((phase, i) => (
          <div
            key={phase.id}
            className={`sprint-phase-segment ${i === phaseIndex ? 'active' : ''} ${i < phaseIndex ? 'completed' : ''}`}
            style={i === phaseIndex ? { background: phase.color } : undefined}
          >
            {i === phaseIndex && (
              <>
                <div className="sprint-phase-progress" style={{ width: `${progress}%`, background: phase.color, opacity: 0.6 }} />
                <span className="sprint-phase-label">{phase.emoji} {phase.name}</span>
              </>
            )}
          </div>
        ))}
      </div>
      <span className="sprint-counter">Sprint #{sprintCount + 1}</span>
    </div>
  );
}
