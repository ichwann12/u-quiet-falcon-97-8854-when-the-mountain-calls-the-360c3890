// Gear: what it is, where it is found, and which danger it opens. Every piece of
// gear is a key with a cost: finding it is easy, but the danger it gates is the
// only way onward, so the gear shapes every route decision in the pass.

export const GEAR_LIST = [
  {
    id: 'torch',
    tile: 'T',
    name: 'Torch',
    foundIn: 1, // region 2 (0-based index)
    foundText: 'Torch found — beasts fear its flame.',
    useText: 'Use torch: the beast flees. Costs 1 torch.',
  },
  {
    id: 'rope',
    tile: 'R',
    name: 'Rope',
    foundIn: 2, // region 3
    foundText: 'Rope found — cliffs can now be climbed down.',
    useText: 'Rope lets you descend cliffs (^).',
  },
  {
    id: 'lantern',
    tile: 'L',
    name: 'Lantern',
    foundIn: 3, // region 4
    foundText: 'Lantern found — the dark hollow can now be entered.',
    useText: 'Lantern lets you enter dark caves (*).',
  },
  {
    id: 'crampons',
    tile: 'C',
    name: 'Crampons',
    foundIn: 5, // region 6
    foundText: 'Crampons found — ice bridges can now be crossed.',
    useText: 'Crampons let you cross ice bridges (=).',
  },
];

export const GEAR_BY_ID = Object.fromEntries(GEAR_LIST.map((g) => [g.id, g]));
export const GEAR_BY_TILE = Object.fromEntries(GEAR_LIST.map((g) => [g.tile, g]));

/** Which gear a hazard tile demands, or null when the tile is free to cross. */
export function gearForHazard(tile) {
  if (tile === '^') return 'rope';
  if (tile === '*') return 'lantern';
  if (tile === '=') return 'crampons';
  return null;
}

/** Plain-language reason a tile cannot be crossed without its gear. */
export function hazardBlockText(tile) {
  if (tile === '^') return 'The cliff is too steep — you need Rope (found in region 3).';
  if (tile === '*') return 'Too dark to enter — you need a Lantern (found in region 4).';
  if (tile === '=') return 'The ice is too slick — you need Crampons (found in region 6).';
  return 'Blocked.';
}

/** A fresh gear pouch: one torch to start, the rest found in the pass. */
export function freshGear() {
  return { torch: 1, rope: false, lantern: false, crampons: false };
}

/** Names of the gear currently carried, for the HUD. */
export function gearNames(gear) {
  const names = [];
  if (gear.torch > 0) names.push(`Torch x${gear.torch}`);
  if (gear.rope) names.push('Rope');
  if (gear.lantern) names.push('Lantern');
  if (gear.crampons) names.push('Crampons');
  return names.length > 0 ? names : ['(none yet)'];
}
