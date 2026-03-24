import React, { useEffect, useRef } from 'react';
import { STATUS_ICONS } from '../../data/characters';
import './InfoPanel.css';

const PX = 4;

export function InfoPanel({ character, currentState, onClose, position }) {
  const panelRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKey);
    // Delay to avoid the click that opened it from immediately closing
    const timer = setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
    }, 100);

    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('click', handleClickOutside);
      clearTimeout(timer);
    };
  }, [onClose]);

  if (!character) return null;

  const stateInfo = STATUS_ICONS[currentState] || { icon: '❓', color: '#999' };
  const task = character.tasks[currentState] || 'Just vibing...';

  // Position panel to the right of character, or left if near edge
  const left = position.x + 56 * PX;
  const panelLeft = left > 400 ? position.x - 240 : left;
  const panelTop = Math.max(8, position.y - 10);

  return (
    <div
      ref={panelRef}
      className="info-panel"
      style={{
        left: panelLeft,
        top: panelTop,
      }}
    >
      {/* Header */}
      <div className="info-header">
        <div className="info-avatar" style={{ borderColor: character.color }}>
          <div className="info-avatar-inner" style={{ background: character.color }}>
            <span style={{ fontSize: '16px' }}>{character.emoji}</span>
          </div>
        </div>
        <div className="info-name-section">
          <div className="info-name">{character.name}</div>
          <div className="info-role" style={{ color: character.color }}>
            {character.emoji} {character.role}
          </div>
        </div>
        <button className="info-close" onClick={onClose}>✕</button>
      </div>

      {/* Divider */}
      <div className="info-divider" />

      {/* Status */}
      <div className="info-row">
        <span className="info-label">Status:</span>
        <span style={{ color: stateInfo.color }}>
          {stateInfo.icon} {currentState}
        </span>
      </div>

      {/* Task */}
      <div className="info-row">
        <span className="info-label">Current Task:</span>
      </div>
      <div className="info-task">"{task}"</div>

      {/* Mood & Efficiency */}
      <div className="info-divider" />
      <div className="info-row">
        <span className="info-label">心情: </span>
        <span>{character.mood || '😊 在线'}</span>
        <span style={{ margin: '0 4px' }}>|</span>
        <span className="info-label">⚡ 效率 </span>
        <span style={{ color: 'var(--accent)' }}>{character.efficiency ?? 80}%</span>
      </div>

      {/* Footer */}
      <div className="info-divider" />
      <div className="info-footer">
        <span>{character.personality}</span>
      </div>
    </div>
  );
}
