// Keyboard input: arrows/WASD move one turn, E looks, 1-4 answer an encounter,
// Enter starts, R restarts the run, N rolls a new seed. Keys are queued and
// handed to the game loop one at a time, so a held key never skips a turn.

export const ACTION = {
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
  CONFIRM: 'confirm',
  LOOK: 'look',
  RESTART: 'restart',
  NEW_SEED: 'new-seed',
};

const MOVE_KEYS = {
  ArrowUp: ACTION.UP,
  KeyW: ACTION.UP,
  ArrowDown: ACTION.DOWN,
  KeyS: ACTION.DOWN,
  ArrowLeft: ACTION.LEFT,
  KeyA: ACTION.LEFT,
  ArrowRight: ACTION.RIGHT,
  KeyD: ACTION.RIGHT,
};

/** Attach the key handler; `onAction` receives one action per keypress. */
export function createInput(onAction) {
  function onKeyDown(event) {
    if (event.repeat) return;
    if (MOVE_KEYS[event.code]) {
      event.preventDefault();
      onAction(MOVE_KEYS[event.code]);
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      onAction(ACTION.CONFIRM);
      return;
    }
    if (event.code === 'KeyE') {
      onAction(ACTION.LOOK);
      return;
    }
    if (event.code === 'KeyR') {
      onAction(ACTION.RESTART);
      return;
    }
    if (event.code === 'KeyN') {
      onAction(ACTION.NEW_SEED);
      return;
    }
    if (event.code.startsWith('Digit')) {
      const digit = event.code.slice(5);
      if (digit >= '1' && digit <= '4') onAction(`choice-${digit}`);
    }
  }
  window.addEventListener('keydown', onKeyDown);
  return { destroy() { window.removeEventListener('keydown', onKeyDown); } };
}
