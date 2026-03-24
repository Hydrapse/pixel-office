import React from 'react';
import { CHARACTERS } from '../../data/characters';

/**
 * Task detail popup — shown when clicking a task card inside the board.
 */
export function TaskDetail({ task, onClose, onComplete }) {
  const character = CHARACTERS.find(c => c.id === task.assignee);
  const color = character?.color || '#888';

  return (
    <div className="task-detail-backdrop" onClick={onClose}>
      <div className="task-detail" onClick={(e) => e.stopPropagation()}>
        {/* Header with color bar */}
        <div className="task-detail-header" style={{ borderColor: color }}>
          <span className="task-detail-id">{task.id}</span>
          <span className="task-detail-title">{task.title}</span>
        </div>

        {/* Assignee */}
        <div className="task-detail-row">
          <span className="task-detail-label">负责人</span>
          <span className="task-detail-value" style={{ color }}>
            {character?.emoji} {character?.name} · {character?.role}
          </span>
        </div>

        {/* Detail */}
        <div className="task-detail-row">
          <span className="task-detail-label">详情</span>
          <span className="task-detail-value">{task.detail}</span>
        </div>

        {/* Estimate */}
        <div className="task-detail-row">
          <span className="task-detail-label">预估</span>
          <span className="task-detail-value">⏱ {task.estimate}</span>
        </div>

        {/* Status */}
        <div className="task-detail-row">
          <span className="task-detail-label">状态</span>
          <span className={`task-detail-status task-detail-status-${task.column}`}>
            {task.column === 'todo' ? '📥 待办' : task.column === 'doing' ? '🔨 进行中' : '✅ 完成'}
          </span>
        </div>

        {/* Actions */}
        <div className="task-detail-actions">
          {task.column !== 'done' && (
            <button className="task-detail-btn task-detail-btn-complete" onClick={() => onComplete(task.id)}>
              ✅ 标记完成
            </button>
          )}
          <button className="task-detail-btn task-detail-btn-close" onClick={onClose}>
            ✕ 关闭
          </button>
        </div>
      </div>
    </div>
  );
}
