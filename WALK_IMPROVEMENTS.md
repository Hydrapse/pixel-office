# Walking System Improvements

## Fix 1: Path M1→W no longer cuts through Orion's desk

**Files changed:** `src/data/walkPaths.js`

Added intermediate node `WC` (Whiteboard Corner) at `{x:60, y:148}`. The edge `M1→W` is replaced by `M1→WC→W`, routing characters down the left corridor before turning up to the whiteboard — avoiding Orion's desk area.

## Fix 2: Characters no longer overlap at the same destination

**Files changed:** `src/hooks/useCharacterWalk.js`

Added `jitter()` function that applies a random ±8px offset on both X and Y axes when a character arrives at their destination. This prevents two characters walking to the same node from stacking on top of each other.

## Fix 3: Static desks only render when their character is walking

**Files changed:** `src/components/Office/Office.jsx`, `src/App.jsx`

- `Office` now receives a `walkStates` prop (passed from `App.jsx`).
- Static desk placeholders are **only** rendered for characters that are currently walking. When a character is at their desk, the desk rendered inside `Character.jsx` is the sole copy — no more duplicate desks.

## Fix 4: Low-energy auto-walk to coffee machine

**Files changed:** `src/hooks/useCharacterWalk.js`, `src/App.jsx`

- `useCharacterWalk` now accepts `energyStates` and monitors each character's energy level.
- When a character's energy drops below 20 for the first time (edge-triggered), they automatically walk to the coffee machine node (`C`), subject to the usual guards (not already walking, not executing a task, cooldown respected, max walkers limit).
- `App.jsx` passes `energyStates` from `useEnergySystem` into `useCharacterWalk`.
