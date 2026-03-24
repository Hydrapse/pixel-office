const PX = 4;

const CODE_COLORS = ['#00FF41', '#3498DB', '#FFFFFF', '#F1C40F', '#E74C3C'];
const DEBUG_COLORS = ['#E74C3C', '#FF6B6B', '#F39C12', '#E74C3C'];
const TERMINAL_COLOR = '#00FF41';

export function generateCodeLine(mode = 'coding') {
  const colors = mode === 'debugging' ? DEBUG_COLORS : CODE_COLORS;
  const width = (Math.floor(Math.random() * 9) + 3) * PX; // 12-44px
  const color = colors[Math.floor(Math.random() * colors.length)];
  const indent = Math.floor(Math.random() * 3) * PX; // 0, 4, 8px
  return { width, color, indent };
}

export function generateTerminalLine() {
  const hasPrompt = Math.random() > 0.4;
  const width = (Math.floor(Math.random() * 7) + 2) * PX; // 8-32px
  return {
    width,
    color: TERMINAL_COLOR,
    indent: hasPrompt ? 2 * PX : 0,
    hasPrompt,
  };
}

export function generateScreenLines(mode, count = 8) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    lines.push(generateCodeLine(mode));
  }
  return lines;
}

export function generateTerminalLines(count = 8) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    lines.push(generateTerminalLine());
  }
  return lines;
}
