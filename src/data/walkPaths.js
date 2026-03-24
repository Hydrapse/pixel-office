/**
 * Walk path system — nodes, edges, and BFS pathfinding.
 * Characters move along predefined path nodes to avoid walking through furniture.
 */

const PX = 4;

/** Path nodes — key positions in the office */
export const PATH_NODES = {
  O:  { x: 24 + 52 * PX, y: 88 + 15 * PX },     // Orion desk edge   (232, 148)
  P:  { x: 344 - 20,     y: 88 + 15 * PX },      // Parker desk edge  (324, 148)
  D:  { x: 24 + 52 * PX, y: 248 + 15 * PX },     // Devon desk edge   (232, 308)
  Q:  { x: 344 - 20,     y: 248 + 15 * PX },      // Quinn desk edge   (324, 308)
  M1: { x: 280,          y: 148 },                 // Upper corridor
  M2: { x: 280,          y: 308 },                 // Lower corridor
  C:  { x: 240,          y: 200 },                 // Coffee machine
  WC: { x: 60,           y: 148 },                 // Corridor corner toward whiteboard
  W:  { x: 60,           y: 60 },                  // Whiteboard
};

/** Bidirectional edges */
export const PATH_EDGES = [
  ['O', 'M1'], ['M1', 'P'],    // Upper corridor
  ['D', 'M2'], ['M2', 'Q'],    // Lower corridor
  ['M1', 'C'], ['C', 'M2'],    // Vertical corridor
  ['M1', 'WC'],                 // Upper corridor to whiteboard corner
  ['WC', 'W'],                  // Whiteboard corner to whiteboard
];

/** Character → home node mapping */
export const CHAR_HOME = {
  orion: 'O',
  parker: 'P',
  devon: 'D',
  quinn: 'Q',
};

/** Idle destinations per character (weighted random) */
export const IDLE_TARGETS = {
  orion:  ['W', 'C'],
  parker: ['W', 'M1'],
  devon:  ['C', 'M2'],
  quinn:  ['M2', 'C'],
};

/** BFS shortest path between two nodes */
export function findPath(fromNode, toNode) {
  if (fromNode === toNode) return [PATH_NODES[fromNode]];

  // Build adjacency list
  const adj = {};
  for (const key of Object.keys(PATH_NODES)) adj[key] = [];
  for (const [a, b] of PATH_EDGES) {
    adj[a].push(b);
    adj[b].push(a);
  }

  // BFS
  const visited = new Set([fromNode]);
  const queue = [[fromNode]];

  while (queue.length > 0) {
    const path = queue.shift();
    const current = path[path.length - 1];

    if (current === toNode) {
      return path.map(key => PATH_NODES[key]);
    }

    for (const neighbor of (adj[current] || [])) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }

  // No path found — just return direct
  return [PATH_NODES[fromNode], PATH_NODES[toNode]];
}
