import React, { useState, useEffect, useCallback } from 'react';
import { COLUMNS } from '../../data/tasks';
import { CHARACTERS } from '../../data/characters';
import { TaskCard } from './TaskCard';
import { TaskDetail } from './TaskDetail';
import './TaskBoard.css';

/** Per-character specialty hints shown next to the assignee selector. */
const ROLE_HINTS = {
  orion:  '统筹协调',
  parker: '产品规划',
  devon:  '代码开发',
  quinn:  '测试把关',
};

/**
 * TaskBoard overlay — 3-column kanban with auto-moving task cards.
 */
export function TaskBoard({ tasks, stats, onComplete, onAddTask, onClose, origin, activeCount }) {
  const [selectedTask, setSelectedTask] = useState(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [showTip, setShowTip] = useState(true);

  // ESC to close (priority: detail → form → board)
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (selectedTask) {
          setSelectedTask(null);
        } else if (showNewForm) {
          setShowNewForm(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, selectedTask, showNewForm]);

  const handleCardClick = useCallback((task) => {
    setSelectedTask(task);
  }, []);

  const handleComplete = useCallback((taskId) => {
    onComplete(taskId);
    setSelectedTask(null);
  }, [onComplete]);

  const handleAddTask = useCallback((taskData) => {
    onAddTask(taskData);
    setShowNewForm(false);
  }, [onAddTask]);

  return (
    <div className="taskboard-overlay" onClick={onClose}>
      <div
        className="taskboard-popup"
        onClick={(e) => e.stopPropagation()}
        style={origin ? {
          '--wb-x': `${origin.x}px`,
          '--wb-y': `${origin.y}px`,
        } : undefined}
      >
        {/* Header */}
        <div className="taskboard-header">
          <span className="taskboard-title">📋 任务看板</span>
          <button className="taskboard-close" onClick={onClose}>✕</button>
        </div>

        {/* Tip banner */}
        {showTip && (
          <div className="taskboard-tip">
            <span className="taskboard-tip-text">
              💡 试试同时给不同角色分配任务，他们会一起工作！
            </span>
            <button className="taskboard-tip-close" onClick={() => setShowTip(false)}>✕</button>
          </div>
        )}

        {/* Columns */}
        <div className="taskboard-columns">
          {COLUMNS.map(col => {
            const colTasks = tasks.filter(t => t.column === col.id);
            const isTodo = col.id === 'todo';
            return (
              <div key={col.id} className={`taskboard-column taskboard-column-${col.id}`}>
                <div className="taskboard-column-header">
                  <span>{col.label}</span>
                  <span className="taskboard-column-count">({colTasks.length})</span>
                </div>
                <div className="taskboard-column-body">
                  {colTasks.map(task => (
                    <TaskCard key={task.id} task={task} onClick={handleCardClick} />
                  ))}
                  {colTasks.length === 0 && !isTodo && (
                    <div className="taskboard-empty">—</div>
                  )}
                  {isTodo && (
                    <button className="new-task-btn" onClick={() => setShowNewForm(true)}>+ 新任务</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Progress bar + parallel indicator */}
        <div className="taskboard-progress">
          <span className="taskboard-progress-label">
            完成率 {stats.percent}%
          </span>
          <div className="taskboard-progress-bar">
            <div
              className="taskboard-progress-fill"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
          {activeCount >= 2 && (
            <span className="taskboard-parallel-badge">
              🚀 {activeCount} 位成员正在并行工作！
            </span>
          )}
        </div>

        {/* New task modal form */}
        {showNewForm && (
          <NewTaskFormModal onSubmit={handleAddTask} onCancel={() => setShowNewForm(false)} />
        )}

        {/* Task detail popup */}
        {selectedTask && (
          <TaskDetail
            task={selectedTask}
            onClose={() => setSelectedTask(null)}
            onComplete={handleComplete}
          />
        )}
      </div>
    </div>
  );
}

/**
 * NewTaskFormModal — modal overlay inside TaskBoard for creating tasks.
 */
function NewTaskFormModal({ onSubmit, onCancel }) {
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState(CHARACTERS[0].id);
  const [priority, setPriority] = useState('medium');
  const [detail, setDetail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), assignee, priority, detail: detail.trim() });
  };

  const selectedChar = CHARACTERS.find(c => c.id === assignee);

  return (
    <div className="ntf-backdrop" onClick={onCancel}>
      <form className="ntf-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        {/* Header */}
        <div className="ntf-header">
          <span className="ntf-title">📋 分配新任务</span>
          <button type="button" className="ntf-close" onClick={onCancel}>✕</button>
        </div>

        {/* Title input */}
        <label className="ntf-label">任务标题 <span className="ntf-required">*</span></label>
        <input
          className="ntf-input"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="输入任务名称…"
          autoFocus
          maxLength={40}
        />

        {/* Assignee + role hint */}
        <label className="ntf-label">指派角色</label>
        <div className="ntf-assignee-row">
          <select className="ntf-select" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            {CHARACTERS.map(c => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name} — {ROLE_HINTS[c.id]}
              </option>
            ))}
          </select>
          {selectedChar && (
            <span className="ntf-role-hint" style={{ color: selectedChar.color }}>
              {selectedChar.emoji} {ROLE_HINTS[selectedChar.id]}
            </span>
          )}
        </div>

        {/* Role legend */}
        <div className="ntf-role-legend">
          {CHARACTERS.map(c => (
            <span key={c.id} className="ntf-role-chip" style={{ borderColor: c.color, color: c.color }}>
              {c.emoji} {ROLE_HINTS[c.id]}
            </span>
          ))}
        </div>

        {/* Priority */}
        <label className="ntf-label">优先级</label>
        <select className="ntf-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="high">🔴 高优先级</option>
          <option value="medium">🟡 中优先级</option>
          <option value="low">🟢 低优先级</option>
        </select>

        {/* Detail */}
        <label className="ntf-label">任务描述</label>
        <textarea
          className="ntf-textarea"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="详细说明（可选）…"
          rows={3}
          maxLength={200}
        />

        {/* Actions */}
        <div className="ntf-actions">
          <button type="submit" className="ntf-btn ntf-btn-submit" disabled={!title.trim()}>
            🚀 派发任务
          </button>
          <button type="button" className="ntf-btn ntf-btn-cancel" onClick={onCancel}>
            ✕ 取消
          </button>
        </div>
      </form>
    </div>
  );
}
