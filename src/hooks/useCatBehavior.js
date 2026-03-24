import { useState, useEffect, useRef, useCallback } from 'react';
import { PATH_NODES, findPath } from '../data/walkPaths';
import { CHARACTERS } from '../data/characters';

const CAT_COLORS = {
  orange: { primary: '#E67E22', secondary: '#D35400', belly: '#FDEBD0' },
  black:  { primary: '#2C3E50', secondary: '#1A252F', belly: '#34495E' },
  calico: { primary: '#E67E22', secondary: '#FFFFFF', belly: '#FDEBD0' },
  gray:   { primary: '#95A5A6', secondary: '#7F8C8D', belly: '#BDC3C7' },
};
const COLOR_KEYS = Object.keys(CAT_COLORS);

const BEHAVIOR_TIMING = {
  sleeping: [15000, 30000],
  sitting:  [10000, 20000],
  grooming: [5000, 10000],
};

const BEHAVIOR_SEQUENCE = ['sleeping', 'walking', 'sitting', 'walking', 'grooming'];

const CAT_SPEED = 1.0; // px per frame (slower than characters at 1.5)

function isNearDesk(x, y) {
  for (const c of CHARACTERS) {
    const dx = Math.abs(x - c.position.x);
    const dy = Math.abs(y - c.position.y);
    if (dx < 40 && dy < 40) return c.id;
  }
  return null;
}

export function useCatBehavior({ charRefs }) {
  const [catState, setCatState] = useState(() => ({
    behavior: 'sleeping',
    x: 240,
    y: 220,
    facing: 'right',
    colorVariant: COLOR_KEYS[Math.floor(Math.random() * COLOR_KEYS.length)],
    isOnDesk: false,
    deskOwnerId: null,
  }));

  const [hearts, setHearts] = useState([]);
  const seqRef = useRef(0);
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const stateRef = useRef(catState);
  const purrTimerRef = useRef(null);
  const prevBehaviorRef = useRef('sleeping');

  useEffect(() => { stateRef.current = catState; }, [catState]);

  // Walk to a path node using requestAnimationFrame
  const walkTo = useCallback((targetNodeKey, onArrive) => {
    const current = stateRef.current;
    // Find closest source node
    let closestNode = 'C';
    let closestDist = Infinity;
    for (const [key, pos] of Object.entries(PATH_NODES)) {
      const d = Math.abs(current.x - pos.x) + Math.abs(current.y - pos.y);
      if (d < closestDist) { closestDist = d; closestNode = key; }
    }

    const pathPositions = findPath(closestNode, targetNodeKey);
    if (!pathPositions || pathPositions.length === 0) { onArrive?.(); return; }

    let waypointIdx = 0;
    let cx = current.x;
    let cy = current.y;

    setCatState(prev => ({ ...prev, behavior: 'walking' }));

    const step = () => {
      if (waypointIdx >= pathPositions.length) {
        rafRef.current = null;
        onArrive?.();
        return;
      }

      const target = pathPositions[waypointIdx];
      const dx = target.x - cx;
      const dy = target.y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < CAT_SPEED) {
        cx = target.x;
        cy = target.y;
        waypointIdx++;
      } else {
        cx += (dx / dist) * CAT_SPEED;
        cy += (dy / dist) * CAT_SPEED;
      }

      const facing = dx > 0 ? 'right' : dx < 0 ? 'left' : stateRef.current.facing;
      setCatState(prev => ({ ...prev, x: cx, y: cy, facing, behavior: 'walking' }));

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, []);

  // Desk jump logic
  const triggerDeskJump = useCallback((charId) => {
    setCatState(prev => ({
      ...prev,
      behavior: 'desk-jump',
      isOnDesk: true,
      deskOwnerId: charId,
    }));

    // Character reaction
    const charRef = charRefs?.current?.[charId]?.current;
    if (charRef?.setTemporaryOverride) {
      charRef.setTemporaryOverride('idle', 5000);
    }

    timerRef.current = setTimeout(() => {
      setCatState(prev => ({
        ...prev,
        behavior: 'sitting',
        isOnDesk: false,
        deskOwnerId: null,
        y: prev.y + 32,
      }));
      scheduleNext();
    }, 5000);
  }, [charRefs]);

  // Schedule next behavior
  const scheduleNext = useCallback(() => {
    const idx = seqRef.current % BEHAVIOR_SEQUENCE.length;
    seqRef.current++;
    const behavior = BEHAVIOR_SEQUENCE[idx];

    if (behavior === 'walking') {
      const nodeKeys = Object.keys(PATH_NODES);
      const targetKey = nodeKeys[Math.floor(Math.random() * nodeKeys.length)];
      walkTo(targetKey, () => {
        const cur = stateRef.current;
        const nearChar = isNearDesk(cur.x, cur.y);
        if (nearChar && Math.random() < 0.05) {
          triggerDeskJump(nearChar);
        } else {
          scheduleNext();
        }
      });
    } else {
      setCatState(prev => ({ ...prev, behavior }));
      const [min, max] = BEHAVIOR_TIMING[behavior];
      const dur = min + Math.random() * (max - min);
      timerRef.current = setTimeout(scheduleNext, dur);
    }
  }, [walkTo, triggerDeskJump]);

  // Start behavior loop
  useEffect(() => {
    const initialWait = 15000 + Math.random() * 15000;
    timerRef.current = setTimeout(scheduleNext, initialWait);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (purrTimerRef.current) clearTimeout(purrTimerRef.current);
    };
  }, [scheduleNext]);

  // Handle click → purring + hearts
  const handleCatClick = useCallback(() => {
    // Save current behavior to restore
    prevBehaviorRef.current = stateRef.current.behavior;

    // Pause walking if active
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setCatState(prev => ({ ...prev, behavior: 'purring' }));

    // Add hearts
    const id = Date.now();
    setHearts(prev => [...prev, { id, x: 0, y: 0 }]);
    setTimeout(() => setHearts(prev => prev.filter(h => h.id !== id)), 1000);

    // Restore after 2s
    if (purrTimerRef.current) clearTimeout(purrTimerRef.current);
    purrTimerRef.current = setTimeout(() => {
      scheduleNext();
    }, 2000);
  }, [scheduleNext]);

  return {
    catState,
    hearts,
    handleCatClick,
    colors: CAT_COLORS[catState.colorVariant] || CAT_COLORS.orange,
  };
}
