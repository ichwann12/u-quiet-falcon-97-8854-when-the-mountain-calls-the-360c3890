// Screenshot scenes behind ?shot=start|play|return|end. Each one plays the real
// rules forward from a fresh world with a deterministic autopilot — breadth-first
// paths across the whole pass, gear fetched when a hazard blocks the way, beasts
// met and resolved by the real encounter rules — so every frame is what a short
// game really looks like, and the same seed always gives the same frame.

import { TILES } from './config.js';
import { GEAR_LIST } from './gear.js';
import { resolveEncounter } from './encounter.js';
import {
  canStandOn,
  findPath,
  gearTilePos,
  questTilePos,
  tileAt,
  tryMove,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_STEPS = 6000;

/** The autopilot's answer to a beast: torch when it has one, else sneak, else fight. */
function autoResolve(state) {
  if (state.phase !== 'encounter') return;
  if (state.gear.torch > 0) resolveEncounter(state, 'torch');
  else if (state.player.hp <= 4) resolveEncounter(state, 'sneak');
  else resolveEncounter(state, 'fight');
}

/** First uncollected gear tile, in pass order. */
function nextGear(state) {
  for (const gear of GEAR_LIST) {
    const pos = gearTilePos(state, gear.id);
    if (pos) return pos;
  }
  return null;
}

/** Step the player one tile toward `step` ([region, x, y]) through the real rules. */
function stepToward(state, step) {
  let tx = step[1];
  let ty = step[2];
  if (step[0] !== state.regionIndex) {
    // The next step is across an exit: aim at this region's exit tile.
    tx = step[0] > state.regionIndex ? 33 : 0;
    ty = 9;
  }
  const dx = Math.sign(tx - state.player.x);
  const dy = Math.sign(ty - state.player.y);
  if (dx === 0 && dy === 0) return;
  tryMove(state, dx, dy);
}

/**
 * Drive the real game to (region, x, y). Fetches gear when a hazard blocks the
 * way and bumps beasts when they are the only thing in the way. Returns
 * 'done', 'over' or 'stuck'.
 */
function drive(state, region, x, y, depth, stopAtEncounter) {
  for (let i = 0; i < MAX_STEPS; i += 1) {
    if (state.phase === 'over') return 'over';
    if (state.phase === 'encounter') {
      if (stopAtEncounter) return 'encounter';
      autoResolve(state);
      continue;
    }
    if (state.phase !== 'play') state.phase = 'play';
    if (state.regionIndex === region && state.player.x === x && state.player.y === y) return 'done';
    // A beast on the goal tile: stand beside it, then bump it.
    let goalX = x;
    let goalY = y;
    const goalTile = tileAt(state, region, x, y);
    if (goalTile === TILES.BEAST || goalTile === TILES.GREAT_BEAST) {
      const around = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      let stood = false;
      for (const [ax, ay] of around) {
        if (canStandOn(state, region, x + ax, y + ay)) {
          goalX = x + ax;
          goalY = y + ay;
          stood = true;
          break;
        }
      }
      if (!stood) return 'stuck';
      if (state.regionIndex === region && state.player.x === goalX && state.player.y === goalY) {
        tryMove(state, Math.sign(x - goalX), Math.sign(y - goalY));
        continue;
      }
    }
    const path = findPath(state, state.regionIndex, state.player.x, state.player.y, region, goalX, goalY);
    if (!path || path.length === 0) {
      if (depth > 6) return 'stuck';
      const gear = nextGear(state);
      if (!gear) return 'stuck';
      const got = drive(state, gear.region, gear.x, gear.y, depth + 1, stopAtEncounter);
      if (got !== 'done') return got;
      continue;
    }
    stepToward(state, path[0]);
  }
  return 'stuck';
}

/** Walk to the quest mark and settle it (stepping on it, or beating the beast). */
function driveToQuest(state) {
  const pos = questTilePos(state);
  if (!pos) return 'stuck';
  return drive(state, state.quest.targetIndex, pos.x, pos.y, 0, false);
}

/** Walk home to the start stone in region 1. */
function driveHome(state) {
  return drive(state, 0, 2, 9, 0, false);
}

/**
 * Set `state` to the named scene (start, play, return or end) and return the
 * screen to draw over it.
 */
export function stageShot(name, state) {
  state.phase = 'play';
  if (name === 'start') {
    state.phase = 'title';
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Walk to the first ordinary beast and bump it, leaving the choice open.
    for (let r = 1; r <= 7; r += 1) {
      const region = state.regions[r];
      const beast = region.beasts.find((b) => !b.great);
      if (!beast) continue;
      const res = drive(state, r, beast.x, beast.y, 0, true);
      if (res === 'encounter' && state.phase === 'encounter') return { screen: SCREEN_PLAY };
      if (state.phase === 'encounter') return { screen: SCREEN_PLAY };
      break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'return') {
    driveToQuest(state);
    if (state.phase === 'over') return { screen: SCREEN_OVER };
    // Walk back west until the pass changes behind you.
    drive(state, 4, 5, 9, 0, false);
    return { screen: SCREEN_PLAY };
  }
  // end: finish the quest, walk home, and show the run's outcome.
  driveToQuest(state);
  if (state.phase !== 'over') driveHome(state);
  return { screen: state.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY };
}
