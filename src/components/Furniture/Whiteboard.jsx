import React from 'react';
import './Furniture.css';
import { CHARACTERS } from '../../data/characters';

const PX = 4;

export function Whiteboard({ onClick, onMouseDown, onMouseUp, tasks }) {
  return (
    <div
      className="whiteboard"
      onClick={onClick}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onTouchStart={onMouseDown}
      onTouchEnd={onMouseUp}
      style={{
        position: 'absolute',
        left: 6 * PX,
        top: 5 * PX,
        width: 32 * PX,
        height: 24 * PX,
        background: 'var(--whiteboard)',
        border: `${PX}px solid #999`,
        zIndex: 5,
      }}
    >
      {tasks && tasks.length > 0 ? (
        <>
          <div className="mini-kanban">
            {['todo', 'doing', 'done'].map(col => {
              const colTasks = tasks.filter(t => t.column === col).slice(0, 4);
              return (
                <div key={col} className="mini-kanban-col" data-label={col === 'todo' ? 'T' : col === 'doing' ? 'D' : '✓'}>
                  {colTasks.map((task, i) => {
                    const char = CHARACTERS.find(c => c.id === task.assignee);
                    return (
                      <div
                        key={task.id}
                        className="mini-card"
                        style={{ background: char?.color || '#999' }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div className="mini-progress">
            <div
              className={`mini-progress-fill ${tasks.filter(t => t.column === 'done').length === tasks.length ? 'mini-progress-glow' : ''}`}
              style={{ width: `${tasks.length > 0 ? Math.round(tasks.filter(t => t.column === 'done').length / tasks.length * 100) : 0}%` }}
            />
          </div>
        </>
      ) : (
        <>
          {/* Original TODO content */}
          <div style={{
            fontFamily: "'Press Start 2P', monospace",
            fontSize: '6px',
            color: 'var(--whiteboard-text)',
            padding: '4px',
            lineHeight: '10px',
          }}>
            TODO
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 8,
                top: (6 + i * 4) * 4,
                width: (16 + (i % 2) * 8) * 4,
                height: 4,
                background: i < 2 ? '#2ECC71' : '#333',
                opacity: i < 2 ? 0.6 : 0.3,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}
