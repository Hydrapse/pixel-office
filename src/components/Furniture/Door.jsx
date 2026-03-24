import React from 'react';

const PX = 4;

export function Door() {
  return (
    <div
      style={{
        position: 'absolute',
        left: 72 * PX,
        bottom: 0,
        width: 20 * PX,
        height: 36 * PX,
        background: '#6B4226',
        border: `${PX}px solid #4A2E15`,
        zIndex: 2,
      }}
    >
      {/* Door knob */}
      <div
        style={{
          position: 'absolute',
          right: 2 * PX,
          top: '50%',
          width: 2 * PX,
          height: 2 * PX,
          background: '#FFD700',
          borderRadius: 0,
        }}
      />
      {/* Slightly ajar effect */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: 2 * PX,
          height: '100%',
          background: 'rgba(0,0,0,0.2)',
        }}
      />
    </div>
  );
}
