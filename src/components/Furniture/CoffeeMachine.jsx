import React from 'react';
import './Furniture.css';

const PX = 4;

export function CoffeeMachine({ onClick, active }) {
  return (
    <div
      className={`coffee-machine ${active ? 'coffee-active' : ''}`}
      onClick={onClick}
      style={{
        position: 'absolute',
        left: 60 * PX,
        top: 42 * PX,
        width: 12 * PX,
        height: 16 * PX,
        zIndex: 10,
      }}
    >
      {/* Body */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: PX,
          width: 10 * PX,
          height: 12 * PX,
          background: '#666',
          border: `${PX}px solid #444`,
        }}
      >
        {/* Dispenser */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: PX,
            transform: 'translateX(-50%)',
            width: 4 * PX,
            height: 3 * PX,
            background: '#333',
          }}
        />
        {/* Light */}
        <div
          style={{
            position: 'absolute',
            right: PX,
            top: PX,
            width: 2 * PX,
            height: 2 * PX,
            background: active ? '#FF0000' : '#2ECC71',
            boxShadow: active ? '0 0 4px #FF0000' : '0 0 4px #2ECC71',
          }}
        />
      </div>
      {/* Steam */}
      <div style={{ position: 'absolute', top: -4 * PX, left: 2 * PX }}>
        <div className="steam-particle" />
        <div className="steam-particle" />
        <div className="steam-particle" />
        {active && (
          <>
            <div className="steam-particle" style={{ left: '7px', animationDelay: '0.3s' }} />
            <div className="steam-particle" style={{ left: '13px', animationDelay: '0.9s' }} />
          </>
        )}
      </div>
    </div>
  );
}
