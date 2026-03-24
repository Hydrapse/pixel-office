import React from 'react';
import './Furniture.css';

const PX = 4;

const STICKY_COLORS = ['#FFE066', '#FF6B6B', '#4ECDC4', '#A8E6CF', '#FFB347'];

export function BulletinBoard() {
  return (
    <div
      className="bulletin-board"
      style={{
        left: 80 * PX,
        top: 5 * PX,
        width: 32 * PX,
        height: 20 * PX,
        background: '#8B6914',
        border: `${PX}px solid #6B4F10`,
        zIndex: 5,
      }}
    >
      {/* Sticky notes */}
      {STICKY_COLORS.map((color, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: (2 + (i % 3) * 9) * PX,
            top: (2 + Math.floor(i / 3) * 8) * PX,
            width: 7 * PX,
            height: 6 * PX,
            background: color,
            boxShadow: `${PX}px ${PX}px 0 rgba(0,0,0,0.15)`,
          }}
        >
          {i === 0 && (
            <div
              style={{
                fontFamily: "'Press Start 2P', monospace",
                fontSize: '4px',
                color: '#333',
                padding: '2px',
                lineHeight: '6px',
              }}
            >
              Ship it!
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
