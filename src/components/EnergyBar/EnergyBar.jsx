import React from 'react';
import './EnergyBar.css';

/**
 * Mini energy bar + mood emoji displayed above StatusBubble.
 * Width: 40px, Height: 4px.
 */
export function EnergyBar({ energy = 80, mood = 'neutral', moodEmoji = '😐' }) {
  const color = energy >= 70 ? '#27AE60' : energy >= 40 ? '#8BC34A' : energy >= 20 ? '#F39C12' : '#E74C3C';
  const isLow = energy < 20;

  return (
    <div className={`energy-bar-wrapper ${isLow ? 'energy-bar--low' : ''}`}>
      <span className="energy-mood-emoji">{moodEmoji}</span>
      <div className="energy-bar">
        <div
          className="energy-bar__fill"
          style={{ width: `${Math.max(2, energy)}%`, background: color }}
        />
      </div>
    </div>
  );
}
