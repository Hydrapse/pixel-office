import React, { useState, useEffect } from 'react';
import { STATUS_ICONS } from '../../data/characters';
import './StatusBubble.css';

const PX = 4;

export function StatusBubble({ state, taskInfo }) {
  const [visible, setVisible] = useState(false);
  const [displayState, setDisplayState] = useState(state);
  const [animClass, setAnimClass] = useState('bubble-enter');

  useEffect(() => {
    // Transition: fade out old → fade in new
    if (state !== displayState) {
      setAnimClass('bubble-exit');
      const timer = setTimeout(() => {
        setDisplayState(state);
        setAnimClass('bubble-enter');
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [state, displayState]);

  useEffect(() => {
    setVisible(true);
  }, []);

  const info = STATUS_ICONS[displayState] || { icon: '❓', color: '#999' };

  // Task-aware display
  const isTaskMode = !!taskInfo?.phase;
  let bubbleIcon = info.icon;
  let bubbleText = displayState;
  let bubbleColor = info.color;

  if (isTaskMode) {
    if (taskInfo.phase === 'receiving') {
      bubbleIcon = '📨';
      bubbleText = '收到！';
      bubbleColor = '#27AE60';
    } else if (taskInfo.phase === 'executing') {
      bubbleIcon = info.icon;
      const title = taskInfo.title || '';
      bubbleText = title.length > 6 ? title.slice(0, 6) + '…' : title;
      bubbleColor = '#27AE60';
    } else if (taskInfo.phase === 'completing') {
      bubbleIcon = '🎉';
      bubbleText = '搞定！';
      bubbleColor = '#F39C12';
    }
  }

  if (!visible) return null;

  return (
    <div className={`status-bubble ${animClass} ${isTaskMode ? 'status-bubble--task' : ''}`}>
      <div className="bubble-content" style={isTaskMode ? {
        background: taskInfo.phase === 'completing' ? '#FEF9E7' : '#E8F8F5',
      } : undefined}>
        <span className="bubble-icon">{bubbleIcon}</span>
        <span className="bubble-text" style={{ color: bubbleColor }}>
          {bubbleText}
        </span>
      </div>
      <div className="bubble-arrow" />
    </div>
  );
}
