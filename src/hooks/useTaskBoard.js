import { useState, useEffect, useCallback, useRef } from 'react';
import { TASKS } from '../data/tasks';

/**
 * Manages task board state with auto-movement based on character states.
 *
 * @param {Object} characterStates - { characterId: currentState }
 * @returns {Object} { tasks, moveTask, completeTask, stats }
 */
export function useTaskBoard(characterStates) {
  const [tasks, setTasks] = useState(() => TASKS.map(t => ({ ...t })));
  const prevStatesRef = useRef({});

  // Auto-move tasks based on character states
  useEffect(() => {
    if (!characterStates || Object.keys(characterStates).length === 0) return;

    const prev = prevStatesRef.current;
    let changed = false;

    setTasks(currentTasks => {
      const updated = currentTasks.map(task => {
        // Only auto-move from todo → doing
        if (task.column !== 'todo' || !task.triggerState) return task;

        const charState = characterStates[task.assignee];
        const prevState = prev[task.assignee];

        // When assignee enters the trigger state, move to doing
        if (charState === task.triggerState && prevState !== task.triggerState) {
          changed = true;
          return { ...task, column: 'doing', _animating: true };
        }

        return task;
      });

      return changed ? updated : currentTasks;
    });

    prevStatesRef.current = { ...characterStates };
  }, [characterStates]);

  // Clear animation flags after transition
  useEffect(() => {
    const animating = tasks.some(t => t._animating);
    if (!animating) return;

    const timer = setTimeout(() => {
      setTasks(prev => prev.map(t => t._animating ? { ...t, _animating: false } : t));
    }, 600);

    return () => clearTimeout(timer);
  }, [tasks]);

  // Manually complete a task (move to done)
  const completeTask = useCallback((taskId) => {
    setTasks(prev => prev.map(t =>
      t.id === taskId ? { ...t, column: 'done', _animating: true } : t
    ));
  }, []);

  // Move task to a specific column
  const moveTask = useCallback((taskId, newColumn) => {
    setTasks(prev => prev.map(t =>
      t.id === taskId ? { ...t, column: newColumn, _animating: true } : t
    ));
  }, []);

  // Add a user-created task
  const addTask = useCallback(({ title, assignee, priority, detail }) => {
    const newTask = {
      id: `U-${Date.now()}`,
      title,
      assignee,
      column: 'todo',
      priority: priority || 'medium',
      detail: detail || '',
      estimate: '',
      _animating: true,
    };
    setTasks(prev => [...prev, newTask]);
  }, []);

  // Compute stats
  const total = tasks.length;
  const doneCount = tasks.filter(t => t.column === 'done').length;
  const doingCount = tasks.filter(t => t.column === 'doing').length;
  const todoCount = tasks.filter(t => t.column === 'todo').length;
  const percent = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  return {
    tasks,
    moveTask,
    completeTask,
    addTask,
    stats: { total, doneCount, doingCount, todoCount, percent },
  };
}
