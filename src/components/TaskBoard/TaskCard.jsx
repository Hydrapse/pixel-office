import React from 'react';
import { CHARACTERS } from '../../data/characters';

/**
 * Single task card with assignee color bar.
 */
export function TaskCard({ task, onClick }) {
  const character = CHARACTERS.find(c => c.id === task.assignee);
  const color = character?.color || '#888';

  return (
    <div
      className={`task-card ${task._animating ? 'task-card-animating' : ''}`}
      onClick={() => onClick(task)}
      title={task.detail}
    >
      <div className="task-card-color-bar" style={{ background: color }} />
      <div className="task-card-content">
        <span className="task-card-title">{task.title}</span>
        <span className="task-card-assignee" style={{ color }}>
          {character?.emoji} {character?.name}
        </span>
      </div>
      {task.priority === 'high' && <span className="task-card-priority">!</span>}
    </div>
  );
}
