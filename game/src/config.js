// Every tuning number, name and colour in one place. The game draws on a fixed
// 1280x800 logical canvas; the renderer scales it to the window, so no rule below
// depends on the screen size. All art is ASCII drawn by the game itself.

export const VIEW = { width: 1280, height: 800 };

export const MAP = { cols: 34, rows: 18, cell: 20, x: 24, y: 88 };
export const PANEL = { x: 736, y: 88, width: 520, height: 648 };

export const FONT_MONO = '"DejaVu Sans Mono", "Courier New", monospace';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const PLAYER_START_HP = 12;
export const TORCH_START = 1;

export const REGION_NAMES = [
  '1  Greenfoot Vale',
  '2  Pinewood Rise',
  '3  The Cliff Stair',
  '4  Hollow Dark',
  '5  Windcut Ridge',
  '6  The Frozen Bridge',
  '7  Storm Shelf',
  '8  The Beast Hollow',
  '9  The Summit Cairn',
];

// Tiles. '#' wall/rock, '.' floor, '~' stream, '^' cliff, '*' dark cave,
// '=' ice bridge, '>' east exit, '<' west exit, 'S' start, '+' summit cairn.
export const TILES = {
  WALL: '#',
  FLOOR: '.',
  STREAM: '~',
  CLIFF: '^',
  DARK: '*',
  ICE: '=',
  EXIT_EAST: '>',
  EXIT_WEST: '<',
  START: 'S',
  SUMMIT: '+',
  RELIC: '$',
  SHRINE: '&',
  BEAST: 'B',
  GREAT_BEAST: 'W',
};

export const PALETTE = {
  bg: '#0d1320',
  panel: '#141d2e',
  panelEdge: '#2c3d5a',
  mapBg: '#101a29',
  floor: '#8fa3b8',
  wall: '#5a6b7d',
  stream: '#4aa3df',
  cliff: '#c47b2d',
  dark: '#7b5cd6',
  ice: '#7dd3fc',
  exit: '#e8b64c',
  start: '#7ee081',
  summit: '#ffd166',
  relic: '#ffd166',
  shrine: '#c084fc',
  beast: '#ff5d5d',
  greatBeast: '#ff2e63',
  player: '#ffd166',
  gear: '#7ee081',
  text: '#e8edf3',
  muted: '#93a1b5',
  dim: '#5f6d80',
  gold: '#ffd166',
  red: '#ff5d5d',
  green: '#7ee081',
  banner: '#ffb454',
};

export const HELP_LINES = [
  'Arrows / WASD move (1 turn)   E interact   1-4 encounter choice',
  'R restart run   N new seed   Goal: finish the quest, then walk home to region 1.',
];
