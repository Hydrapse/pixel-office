import React from 'react';
import { WHITEBOARD_TODO } from '../../data/office';
import './WhiteboardOverlay.css';

export function WhiteboardOverlay({ onClose }) {
  return (
    <div className="whiteboard-overlay" onClick={onClose}>
      <div className="whiteboard-popup" onClick={(e) => e.stopPropagation()}>
        <div className="wb-title">📋 TEAM TODO</div>
        <div className="wb-divider" />
        <ul className="wb-list">
          {WHITEBOARD_TODO.map((item, i) => (
            <li key={i} className={item.done ? 'wb-done' : 'wb-pending'}>
              <span className="wb-check">{item.done ? '☑' : '☐'}</span>
              <span className="wb-text">{item.text}</span>
            </li>
          ))}
        </ul>
        <div className="wb-divider" />
        <div className="wb-footer">— written by Parker 📝</div>
        <button className="wb-close" onClick={onClose}>✕ close</button>
      </div>
    </div>
  );
}
