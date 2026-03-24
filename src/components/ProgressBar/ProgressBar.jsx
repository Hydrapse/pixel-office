import React from 'react';
import './ProgressBar.css';

const PX = 4;

/**
 * Pixel-style progress bar that sits below the StatusBubble.
 * Width: 48px (12*PX), Height: 6px.
 */
export function ProgressBar({ progress = 0, visible = false }) {
  if (!visible) return null;

  const isFull = progress >= 100;

  return (
    <div className={`progress-bar ${isFull ? 'progress-bar--full' : ''}`}>
      <div
        className="progress-bar__fill"
        style={{ width: `${Math.min(100, progress)}%` }}
      />
    </div>
  );
}
