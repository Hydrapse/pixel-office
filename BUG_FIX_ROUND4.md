# Bug Fix Round 4

## Bug 1: `handleCoffeeClick` – drinkCoffee applied to all characters (App.jsx)

**Problem:** The coffee click handler looped over ALL characters calling `drinkCoffee(c.id)` for each one, giving every character an energy boost instead of just the most tired one. Additionally, the inner loop variable `const e` shadowed the outer event parameter `(e)`.

**Fix:**
- Renamed inner variable from `e` to `currentEnergy` to eliminate shadowing.
- Replaced the `for` loop that called `drinkCoffee(c.id)` for every character with a single `drinkCoffee(lowestId)` call targeting only the lowest-energy character.

## Bug 2: EnergyBar color off-by-one (EnergyBar.jsx)

**Problem:** Color thresholds used strict `>` comparisons, meaning exact boundary values (70, 40, 20) fell into the wrong color bucket.

**Fix:** Changed `>` to `>=` for all three thresholds:
- `energy >= 70` → green (`#27AE60`)
- `energy >= 40` → light green (`#8BC34A`)
- `energy >= 20` → orange (`#F39C12`)
- below 20 → red (`#E74C3C`)

## Verification

`npx vite build` completes successfully with no errors.
