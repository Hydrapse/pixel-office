import React from 'react';

const PX = 4;

export function TrashCan() {
  return (
    <div
      style={{
        position: 'absolute',
        left: 48 * PX,
        top: 90 * PX,
        width: 8 * PX,
        height: 10 * PX,
        zIndex: 6,
      }}
    >
      {/* Can */}
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#777',
          border: `${PX}px solid #555`,
        }}
      />
      {/* Paper balls — pixel squares, no borderRadius */}
      <div
        style={{
          position: 'absolute',
          left: -2 * PX,
          bottom: -PX,
          width: 3 * PX,
          height: 3 * PX,
          background: '#EEE',
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: -PX,
          bottom: 0,
          width: 2 * PX,
          height: 2 * PX,
          background: '#DDD',
        }}
      />
    </div>
  );
}
