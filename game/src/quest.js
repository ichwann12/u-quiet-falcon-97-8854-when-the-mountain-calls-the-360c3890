// The seed's one quest. Exactly one of three kinds per seed, always with a true
// clue that names the real region where the quest is settled. The clue is the
// contract: a player who follows it finds the quest, every seed, no exceptions.

export const QUEST_KINDS = ['relic', 'curse', 'beast'];

/** Quest text per kind, keyed by the target region number (1-based). */
function questText(kind, regionNo) {
  if (kind === 'relic') {
    return {
      title: 'Recover the Sun Relic',
      goal: `Find the Sun Relic ($) in region ${regionNo} and carry it home.`,
      clue: `CLUE (true): the relic glints past the frozen bridge, in region ${regionNo} — east side, beyond the ice.`,
      doneText: 'The Sun Relic is yours! Now walk home to region 1.',
    };
  }
  if (kind === 'curse') {
    return {
      title: 'Break the Grey Curse',
      goal: `Reach the old shrine (&) in region ${regionNo} and break the curse.`,
      clue: `CLUE (true): the shrine stands in region ${regionNo} — east side, past the dark hollow. Follow the cold wind.`,
      doneText: 'The curse breaks like thin ice! Now walk home to region 1.',
    };
  }
  return {
    title: 'Drive Out the Great Beast',
    goal: `Slay the Great Beast (W) in region ${regionNo} and free the pass.`,
    clue: `CLUE (true): the Great Beast dens in region ${regionNo} — east side, where the bones lie. Bring a torch.`,
    doneText: 'The Great Beast is driven out! Now walk home to region 1.',
  };
}

/**
 * The quest for a seed. The kind cycles with the seed and the target region is
 * fixed per kind so the clue can name it plainly: relic in region 7 or 8,
 * curse in region 5 or 6, beast in region 8 or 9.
 */
export function questForSeed(seed) {
  const kind = QUEST_KINDS[seed % QUEST_KINDS.length];
  let targetIndex;
  if (kind === 'relic') targetIndex = 6 + (seed % 2); // regions 7-8
  else if (kind === 'curse') targetIndex = 4 + (seed % 2); // regions 5-6
  else targetIndex = 7 + (seed % 2); // regions 8-9
  const text = questText(kind, targetIndex + 1);
  return { kind, targetIndex, ...text, done: false };
}
