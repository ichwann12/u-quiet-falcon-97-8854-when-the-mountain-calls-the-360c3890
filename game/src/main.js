// Boot and the one loop: the game is turn-based, so the loop only paints — every
// real change comes from a keypress. ?seed=N fixes the pass. ?shot=start|play|
// return|end (with &seed=N) stages that scene instead of running the game,
// paints it twice and sets window.__shotReady for a screenshot.

import { createRng, seedFromUrl } from './rng.js';
import { createWorld, log, tryMove } from './world.js';
import { resolveEncounter } from './encounter.js';
import { ACTION, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = seedFromUrl(window.location.search);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let state = createWorld(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  const rng = createRng(seed);

  function startGame() {
    state = createWorld(seed);
    state.phase = 'play';
    screen = SCREEN_PLAY;
    announce(`Playing. Seed ${seed}. ${state.quest.title}. ${state.quest.clue}`);
  }

  function restart() {
    state = createWorld(seed);
    state.phase = 'play';
    screen = SCREEN_PLAY;
    announce('A new run begins on the same seed.');
  }

  function newSeed() {
    const next = Math.floor(rng.next() * 4294967296);
    window.location.search = `?seed=${next}`;
  }

  function handleAction(action) {
    if (action === ACTION.CONFIRM && screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (action === ACTION.RESTART) {
      if (screen === SCREEN_OVER || screen === SCREEN_PLAY) restart();
      return;
    }
    if (action === ACTION.NEW_SEED) {
      newSeed();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (state.phase === 'encounter') {
      if (typeof action === 'string' && action.startsWith('choice-')) {
        const choices = ['fight', 'sneak', 'torch', 'retreat'];
        const pick = choices[Number(action.slice(7)) - 1];
        if (pick) {
          resolveEncounter(state, pick);
          if (state.phase === 'over') screen = SCREEN_OVER;
          announce(`You chose ${pick}. HP ${state.player.hp}.`);
        }
      }
      return;
    }
    if (state.phase !== 'play') return;
    if (action === ACTION.UP) tryMove(state, 0, -1);
    else if (action === ACTION.DOWN) tryMove(state, 0, 1);
    else if (action === ACTION.LEFT) tryMove(state, -1, 0);
    else if (action === ACTION.RIGHT) tryMove(state, 1, 0);
    else if (action === ACTION.LOOK) log(state, state.quest.clue);
    if (state.phase === 'over') {
      screen = SCREEN_OVER;
      announce(state.outcome.win ? 'You came home. The run is complete.' : 'You have died. The mountain keeps you.');
    }
  }

  createInput(handleAction);

  function frame() {
    requestAnimationFrame(frame);
    renderer.draw(state, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) announce('The mountain waits. The game is turn-based — nothing moves while you are away.');
  });

  announce('When the Mountain Calls. Press Enter to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
