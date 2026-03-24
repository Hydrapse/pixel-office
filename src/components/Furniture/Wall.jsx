import React from 'react';

const PX = 4;

export function Wall() {
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: 40 * PX,
        background: 'var(--wall)',
        borderBottom: `${PX}px solid var(--shadow)`,
      }}
    >
      {/* Baseboard */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: 2 * PX,
          background: '#C4A882',
        }}
      />
    </div>
  );
}
