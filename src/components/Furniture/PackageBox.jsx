import React from 'react';

const PX = 4;

export function PackageBox() {
  return (
    <div
      style={{
        position: 'absolute',
        right: 6 * PX,
        bottom: 16 * PX,
        width: 12 * PX,
        height: 10 * PX,
        background: '#C4A265',
        border: `${PX}px solid #A0896C`,
        zIndex: 6,
      }}
    >
      {/* Tape */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          transform: 'translateX(-50%)',
          width: 3 * PX,
          height: '100%',
          background: '#D4B880',
        }}
      />
    </div>
  );
}
