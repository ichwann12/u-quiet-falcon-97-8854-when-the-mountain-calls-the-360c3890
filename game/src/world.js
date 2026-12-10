// The mountain pass: nine connected regions, generated from the seed. Each region
// is one ASCII map; a full-height rock wall with a single gap splits every region
// in two, and in three regions that gap is a hazard only its gear opens — so the
// gear found in the pass is the key to the way onward, not a collectible.

import { MAP, PLAYER_START_HP, REGION_NAMES, TILES, TORCH_START } from './config.js';
import { createRng } from './rng.js';
import { questForSeed } from './quest.js';
import { GEAR_LIST, freshGear, gearForHazard, hazardBlockText } from './gear.js';

const CHOKE_X = 24;
const CORRIDOR_Y = 9;

/** Which hazard guards the gap of each region (null = open floor). */
const GAP_HAZARD = { 2: '^', 3: '*', 5: '=' };

function emptyGrid() {
  const grid = [];
  for (let y = 0; y < MAP.rows; y += 1) grid.push(new Array(MAP.cols).fill(TILES.FLOOR));
  return grid;
}

function buildRegion(seed, index, quest) {
  const rng = createRng((seed ^ Math.imul(index + 1, 2654435761)) >>> 0);
  const grid = emptyGrid();
  // Border walls, with the west/east exits on the corridor row.
  for (let x = 0; x < MAP.cols; x += 1) {
    grid[0][x] = TILES.WALL;
    grid[MAP.rows - 1][x] = TILES.WALL;
  }
  for (let y = 0; y < MAP.rows; y += 1) {
    grid[y][0] = TILES.WALL;
    grid[y][MAP.cols - 1] = TILES.WALL;
  }
  if (index > 0) grid[CORRIDOR_Y][0] = TILES.EXIT_WEST;
  if (index < 8) grid[CORRIDOR_Y][MAP.cols - 1] = TILES.EXIT_EAST;
  // The choke wall: one gap, on the corridor row.
  for (let y = 1; y < MAP.rows - 1; y += 1) grid[y][CHOKE_X] = TILES.WALL;
  grid[CORRIDOR_Y][CHOKE_X] = GAP_HAZARD[index] ?? TILES.FLOOR;
  // A stream for flavour in some regions: walkable, just cold water.
  if (index === 1 || index === 4 || index === 7) {
    for (let y = 1; y < MAP.rows - 1; y += 1) {
      if (y !== CORRIDOR_Y && grid[y][12] === TILES.FLOOR) grid[y][12] = TILES.STREAM;
    }
  }
  // Scattered boulders, kept off the corridor, the choke wall and the exits.
  let placed = 0;
  let guard = 0;
  while (placed < 24 && guard < 600) {
    guard += 1;
    const x = 2 + rng.int(MAP.cols - 4);
    const y = 2 + rng.int(MAP.rows - 4);
    if (y === CORRIDOR_Y || x === CHOKE_X || x === 12) continue;
    if (grid[y][x] !== TILES.FLOOR) continue;
    grid[y][x] = TILES.WALL;
    placed += 1;
  }
  // Gear, in the west half so it is found before the gap it opens.
  for (const gear of GEAR_LIST) {
    if (gear.foundIn !== index) continue;
    const gx = 5 + rng.int(3);
    const gy = gear.id === 'rope' || gear.id === 'crampons' ? 13 : 5;
    grid[gy][gx] = gear.tile;
  }
  // Ordinary beasts in the east half of regions 2-8.
  const beasts = [];
  if (index >= 1 && index <= 7) {
    let n = 0;
    guard = 0;
    while (n < 2 && guard < 400) {
      guard += 1;
      const x = 26 + rng.int(6);
      const y = 3 + rng.int(12);
      if (grid[y][x] !== TILES.FLOOR) continue;
      grid[y][x] = TILES.BEAST;
      beasts.push({ x, y, great: false });
      n += 1;
    }
  }
  // The quest's mark, east of the choke wall.
  if (index === quest.targetIndex) {
    const qx = 29;
    const qy = quest.kind === 'curse' ? 5 : 13;
    const tile = quest.kind === 'relic' ? TILES.RELIC : quest.kind === 'curse' ? TILES.SHRINE : TILES.GREAT_BEAST;
    grid[qy][qx] = tile;
    if (quest.kind === 'beast') beasts.push({ x: qx, y: qy, great: true });
  }
  if (index === 0) grid[CORRIDOR_Y][2] = TILES.START;
  if (index === 8) grid[CORRIDOR_Y][31] = TILES.SUMMIT;
  return { name: REGION_NAMES[index], grid, beasts, visited: index === 0, changed: false };
}

/** A fresh run: nine regions, one quest, one adventurer at the start. */
export function createWorld(seed) {
  const quest = questForSeed(seed);
  const regions = [];
  for (let i = 0; i < 9; i += 1) regions.push(buildRegion(seed, i, quest));
  return {
    seed,
    rollRng: createRng((seed ^ 0x51ab3f) >>> 0),
    regionIndex: 0,
    regions,
    player: { x: 2, y: CORRIDOR_Y, hp: PLAYER_START_HP, maxHp: PLAYER_START_HP },
    quest,
    gear: freshGear(),
    turns: 0,
    kills: 0,
    encountersMet: 0,
    log: [
      'You stand at Greenfoot Vale. The mountain calls.',
      'Follow the clue. Find gear. Finish the quest, then walk home.',
    ],
    phase: 'title',
    encounter: null,
    outcome: null,
    passChanged: false,
    banner: '',
  };
}

export function tileAt(state, regionIndex, x, y) {
  if (regionIndex < 0 || regionIndex > 8 || x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return TILES.WALL;
  return state.regions[regionIndex].grid[y][x];
}

function setTile(state, regionIndex, x, y, tile) {
  state.regions[regionIndex].grid[y][x] = tile;
}

export function log(state, message) {
  state.log.push(message);
  if (state.log.length > 6) state.log.shift();
}

/** Can the player stand on this tile right now (gear-gated, beasts excluded)? */
export function canStandOn(state, regionIndex, x, y) {
  const tile = tileAt(state, regionIndex, x, y);
  if (tile === TILES.WALL) return false;
  if (tile === TILES.BEAST || tile === TILES.GREAT_BEAST) return false;
  const need = gearForHazard(tile);
  if (need === 'rope') return !!state.gear.rope;
  if (need === 'lantern') return !!state.gear.lantern;
  if (need === 'crampons') return !!state.gear.crampons;
  return true;
}

/**
 * The pass changes behind you: the first time you re-enter a region after the
 * quest is done, rockfall seals the old road and a new gap opens above it.
 */
export function applyPassChange(state, regionIndex) {
  const region = state.regions[regionIndex];
  if (state.passChanged || region.changed) return false;
  region.changed = true;
  state.passChanged = true;
  // Rockfall seals the old corridor road and the choke gap.
  setTile(state, regionIndex, 21, CORRIDOR_Y, TILES.WALL);
  setTile(state, regionIndex, 22, CORRIDOR_Y, TILES.WALL);
  setTile(state, regionIndex, CHOKE_X, CORRIDOR_Y, TILES.WALL);
  setTile(state, regionIndex, 20, CORRIDOR_Y - 1, TILES.WALL);
  // A new gap opens in the choke wall, three rows up.
  setTile(state, regionIndex, CHOKE_X, CORRIDOR_Y - 6, TILES.FLOOR);
  setTile(state, regionIndex, CHOKE_X, CORRIDOR_Y - 5, TILES.FLOOR);
  state.banner = 'THE PASS HAS CHANGED — rockfall seals the old road; a new gap opens above!';
  log(state, 'Thunder below: rockfall seals the old road! A new gap opens higher up.');
  return true;
}

function finishQuest(state) {
  state.quest.done = true;
  state.banner = `QUEST COMPLETE — ${state.quest.doneText}`;
  log(state, state.quest.doneText);
}

function endRun(state, win, title, lines) {
  state.phase = 'over';
  state.outcome = { win, title, lines };
}

/** Check for death after damage. Returns true when the run ended. */
export function checkDeath(state) {
  if (state.player.hp > 0) return false;
  state.player.hp = 0;
  endRun(state, false, 'THE MOUNTAIN KEEPS YOU', [
    'Your strength fails on the cold stone.',
    `The quest was ${state.quest.done ? 'finished, but you never made it home' : 'left unfinished'}.`,
    'Death ends the run. Press R to try another seed.',
  ]);
  log(state, 'You have died. The mountain keeps you.');
  return true;
}

/**
 * One keyboard turn: try to step (dx, dy). Handles walls, hazards, gear, beasts,
 * exits, the quest mark, the changed pass and the walk home. Returns nothing;
 * the state carries the result.
 */
export function tryMove(state, dx, dy) {
  if (state.phase !== 'play') return;
  const px = state.player.x + dx;
  const py = state.player.y + dy;
  const region = state.regions[state.regionIndex];
  const tile = tileAt(state, state.regionIndex, px, py);

  if (tile === TILES.WALL) {
    log(state, 'Solid rock. No way through there.');
    return;
  }
  const need = gearForHazard(tile);
  if (need && !state.gear[need]) {
    log(state, hazardBlockText(tile));
    return;
  }
  if (tile === TILES.BEAST || tile === TILES.GREAT_BEAST) {
    const beast = region.beasts.find((b) => b.x === px && b.y === py);
    state.encounter = { x: px, y: py, great: tile === TILES.GREAT_BEAST, beast: beast ?? null };
    state.phase = 'encounter';
    state.encountersMet += 1;
    log(state, tile === TILES.GREAT_BEAST ? 'The GREAT BEAST rears up, blocking the path!' : 'A beast blocks the narrow path! Choose how to face it.');
    return;
  }

  // Gear on the ground.
  const gearTile = GEAR_LIST.find((g) => g.tile === tile);
  if (gearTile) {
    if (gearTile.id === 'torch') state.gear.torch += 1;
    else state.gear[gearTile.id] = true;
    setTile(state, state.regionIndex, px, py, TILES.FLOOR);
    log(state, gearTile.foundText);
  }

  // The quest's mark.
  if (tile === TILES.RELIC) {
    setTile(state, state.regionIndex, px, py, TILES.FLOOR);
    finishQuest(state);
  } else if (tile === TILES.SHRINE) {
    setTile(state, state.regionIndex, px, py, TILES.FLOOR);
    finishQuest(state);
  }

  state.player.x = px;
  state.player.y = py;
  state.turns += 1;
  // The banner is not cleared by walking: a quest-complete or pass-changed
  // message stays up until the next big event replaces it.

  // Region exits.
  if (tile === TILES.EXIT_EAST && state.regionIndex < 8) {
    state.regionIndex += 1;
    state.player.x = 1;
    state.player.y = CORRIDOR_Y;
    enterRegion(state);
  } else if (tile === TILES.EXIT_WEST && state.regionIndex > 0) {
    state.regionIndex -= 1;
    state.player.x = MAP.cols - 2;
    state.player.y = CORRIDOR_Y;
    enterRegion(state);
  }

  // Home: quest done and back on the start stone.
  if (state.quest.done && state.regionIndex === 0 && state.player.x === 2 && state.player.y === CORRIDOR_Y) {
    endRun(state, true, 'YOU CAME HOME', [
      `The quest is done: ${state.quest.title}.`,
      'You walk out of Greenfoot Vale as the sun breaks over the ridge.',
      'The mountain called — and you answered.',
    ]);
    log(state, 'Home! The run is complete.');
  }
}

function enterRegion(state) {
  const region = state.regions[state.regionIndex];
  const wasVisited = region.visited;
  region.visited = true;
  if (state.quest.done && wasVisited && !state.passChanged) {
    applyPassChange(state, state.regionIndex);
  } else {
    log(state, `Region ${state.regionIndex + 1}/9 — ${region.name.replace(/^\d+\s+/, '')}.`);
  }
}

/**
 * Breadth-first path across the whole pass, from (fromRegion, fx, fy) to a tile
 * in toRegion, honouring the gear the player currently carries. Beasts block
 * the path; the caller bumps and clears them. Returns steps or null.
 */
export function findPath(state, fromRegion, fx, fy, toRegion, tx, ty) {
  const key = (r, x, y) => `${r},${x},${y}`;
  const prev = new Map();
  const seen = new Set([key(fromRegion, fx, fy)]);
  const queue = [[fromRegion, fx, fy]];
  while (queue.length > 0) {
    const [r, x, y] = queue.shift();
    if (r === toRegion && x === tx && y === ty) {
      const steps = [];
      let k = key(r, x, y);
      let cur = [r, x, y];
      while (prev.has(k)) {
        steps.unshift(cur);
        cur = prev.get(k);
        k = key(cur[0], cur[1], cur[2]);
      }
      return steps;
    }
    const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of moves) {
      let nr = r;
      let nx = x + dx;
      let ny = y + dy;
      const tile = tileAt(state, r, nx, ny);
      if (tile === TILES.EXIT_EAST && r < 8) {
        nr = r + 1;
        nx = 1;
        ny = CORRIDOR_Y;
      } else if (tile === TILES.EXIT_WEST && r > 0) {
        nr = r - 1;
        nx = MAP.cols - 2;
        ny = CORRIDOR_Y;
      } else if (!canStandOn(state, r, nx, ny)) {
        continue;
      }
      const k2 = key(nr, nx, ny);
      if (seen.has(k2)) continue;
      seen.add(k2);
      prev.set(k2, [r, x, y]);
      queue.push([nr, nx, ny]);
    }
  }
  return null;
}

/** Where the quest mark sits (relic/shrine/great beast) in its region. */
export function questTilePos(state) {
  const region = state.regions[state.quest.targetIndex];
  const want = state.quest.kind === 'relic' ? TILES.RELIC : state.quest.kind === 'curse' ? TILES.SHRINE : TILES.GREAT_BEAST;
  for (let y = 0; y < MAP.rows; y += 1) {
    for (let x = 0; x < MAP.cols; x += 1) {
      if (region.grid[y][x] === want) return { x, y };
    }
  }
  return null;
}

/** Where a gear tile sits, or null when already taken. */
export function gearTilePos(state, gearId) {
  const gear = GEAR_LIST.find((g) => g.id === gearId);
  if (!gear) return null;
  const region = state.regions[gear.foundIn];
  for (let y = 0; y < MAP.rows; y += 1) {
    for (let x = 0; x < MAP.cols; x += 1) {
      if (region.grid[y][x] === gear.tile) return { region: gear.foundIn, x, y };
    }
  }
  return null;
}

export { CHOKE_X, CORRIDOR_Y, TORCH_START };
