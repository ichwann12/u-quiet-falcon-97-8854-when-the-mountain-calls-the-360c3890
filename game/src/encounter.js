// Ordinary encounters: the tactical heart of the game. A beast blocks a narrow
// path and the player must choose — and every choice has a real, stated cost:
// Fight risks health for a clear road, Sneak risks being caught, a Torch is
// spent to be safe, Retreat costs the ground already gained. No choice is free,
// and no choice is always right.

import { checkDeath, log } from './world.js';

/** The four choices, with their honest odds and costs, shown on screen. */
export function encounterChoices(state) {
  const enc = state.encounter;
  const torchOk = state.gear.torch > 0;
  return [
    {
      key: '1',
      id: 'fight',
      label: 'FIGHT',
      detail: enc.great
        ? '65% win, lose 1 HP — 35% lose 3 HP, beast stays'
        : '65% win, lose 1 HP — 35% lose 3 HP, beast stays',
      enabled: true,
    },
    {
      key: '2',
      id: 'sneak',
      label: 'SNEAK PAST',
      detail: '55% slip by unseen — 45% spotted, lose 2 HP, beast stays',
      enabled: true,
    },
    {
      key: '3',
      id: 'torch',
      label: 'USE TORCH',
      detail: torchOk
        ? 'Beast flees, no harm — costs 1 torch'
        : `No torch left — find one (T) or pick another choice`,
      enabled: torchOk,
    },
    {
      key: '4',
      id: 'retreat',
      label: 'RETREAT',
      detail: 'Step back, no harm — the beast still blocks the path',
      enabled: true,
    },
  ];
}

/** Resolve one choice. The roll comes from the run's seeded RNG. */
export function resolveEncounter(state, choiceId) {
  const enc = state.encounter;
  if (!enc) return;
  const rng = state.rollRng;
  const beast = enc.beast;
  const removeBeast = () => {
    if (beast) {
      const region = state.regions[state.regionIndex];
      const i = region.beasts.indexOf(beast);
      if (i !== -1) region.beasts.splice(i, 1);
      region.grid[enc.y][enc.x] = '.';
    }
  };
  const stepBack = () => {
    // Step one tile away from the beast, if the tile is free.
    const dx = Math.sign(state.player.x - enc.x);
    const dy = Math.sign(state.player.y - enc.y);
    const nx = state.player.x + (dx !== 0 ? dx : 0);
    const ny = state.player.y + (dy !== 0 ? dy : 1);
    if (nx > 0 && nx < 33 && ny > 0 && ny < 17 && state.regions[state.regionIndex].grid[ny][nx] === '.') {
      state.player.x = nx;
      state.player.y = ny;
    }
  };

  if (choiceId === 'fight') {
    state.turns += 1;
    if (rng.chance(0.65)) {
      state.player.hp = Math.max(0, state.player.hp - 1);
      state.kills += 1;
      removeBeast();
      log(state, enc.great ? 'You drive the Great Beast off — it falls! (-1 HP)' : 'You drive the beast off! The path is clear. (-1 HP)');
      if (enc.great && state.quest.kind === 'beast' && !state.quest.done) {
        state.quest.done = true;
        state.banner = `QUEST COMPLETE — ${state.quest.doneText}`;
        log(state, state.quest.doneText);
      }
      state.encounter = null;
      state.phase = 'play';
      state.player.x = enc.x;
      state.player.y = enc.y;
      checkDeath(state);
    } else {
      state.player.hp = Math.max(0, state.player.hp - 3);
      log(state, 'The beast savages you! (-3 HP) It still blocks the path.');
      stepBack();
      state.encounter = null;
      state.phase = 'play';
      checkDeath(state);
    }
    return;
  }

  if (choiceId === 'sneak') {
    state.turns += 1;
    if (rng.chance(0.55)) {
      removeBeast();
      state.player.x = enc.x;
      state.player.y = enc.y;
      log(state, 'You slip past in the shadows. The beast never sees you.');
      state.encounter = null;
      state.phase = 'play';
    } else {
      state.player.hp = Math.max(0, state.player.hp - 2);
      log(state, 'Spotted! The beast snaps at you as you fall back. (-2 HP)');
      stepBack();
      state.encounter = null;
      state.phase = 'play';
      checkDeath(state);
    }
    return;
  }

  if (choiceId === 'torch') {
    if (state.gear.torch <= 0) {
      log(state, 'No torch left! Choose another way past the beast.');
      return;
    }
    state.turns += 1;
    state.gear.torch -= 1;
    removeBeast();
    state.player.x = enc.x;
    state.player.y = enc.y;
    log(state, 'You thrust the torch forward — the beast yelps and flees! (-1 torch)');
    if (enc.great && state.quest.kind === 'beast' && !state.quest.done) {
      state.quest.done = true;
      state.banner = `QUEST COMPLETE — ${state.quest.doneText}`;
      log(state, state.quest.doneText);
    }
    state.encounter = null;
    state.phase = 'play';
    return;
  }

  if (choiceId === 'retreat') {
    state.turns += 1;
    stepBack();
    log(state, 'You give ground. The beast stays where it is, watching.');
    state.encounter = null;
    state.phase = 'play';
    return;
  }
}
