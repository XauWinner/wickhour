// dawn.js — the door is not the end; it is a choice, priced in wax.
// Opening the door stops the clock at dawn and offers three endings, each
// spending the candle differently, so the whole night is played backwards
// from this moment: gather her memories early while they are free, or pay
// forty seconds apiece for the ones you skipped; sprint for a dawn grade
// with wax unspent, or bank an hour of it into tomorrow night. A fourth
// door stands open behind you — step back in and fetch the memories
// yourself, under the ticking drain, if your feet are cheaper than forty
// seconds a memory. The ending you pick is kept in the career (career.js),
// changes the grade the morning gives you (nights.js), and two of the
// three endings are feats no other route can earn.
export const MEMORY_IDS = ['window', 'bookshelf', 'globe', 'plant', 'rug', 'coatstand'];
export const GATHER_COST_PER_MEMORY = 40;   // seconds of wax per missing memory
export const BANK_COST = 60;                // one hour-mark, banked to next night

export const ENDINGS = {
  run: {
    id: 'run', name: 'Out the Door Running', icon: '🌅',
    blurb: 'Leave now, wax unspent. The morning grades the candle you kept.',
  },
  gather: {
    id: 'gather', name: 'She Comes Home Whole', icon: '🕯️',
    blurb: 'Stay and gather every memory you missed, at forty seconds of wax apiece.',
  },
  bank: {
    id: 'bank', name: 'An Hour Left Behind', icon: '⏳',
    blurb: 'Leave an hour of wax burning for tomorrow: next night starts sixty seconds richer.',
  },
};
export const ENDING_IDS = Object.keys(ENDINGS);

export function missingMemories(state) {
  return MEMORY_IDS.filter(id => !state.memories.includes(id));
}

// The three endings as tonight's candle prices them. An ending that would
// spend the last of the wax is not an ending at all — the wick must still
// be lit when you cross the threshold — so gather and bank need wax to
// spare beyond their cost. Running is always open.
export function dawnOptions(state) {
  const missing = missingMemories(state);
  const gatherCost = missing.length * GATHER_COST_PER_MEMORY;
  return [
    { ...ENDINGS.run, cost: 0, available: true,
      detail: `${state.memories.length} of 6 memories carried out · no wax spent` },
    { ...ENDINGS.gather, cost: gatherCost,
      available: missing.length > 0 && state.waxSeconds > gatherCost,
      detail: missing.length === 0
        ? 'All 6 memories already carried — nothing left to gather'
        : `${missing.length} missing × ${GATHER_COST_PER_MEMORY}s = ${gatherCost}s of wax · leave with all 6` },
    { ...ENDINGS.bank, cost: BANK_COST,
      available: state.waxSeconds > BANK_COST,
      detail: `${BANK_COST}s of wax left burning · tomorrow night starts +${BANK_COST}s` },
  ];
}

// Commit to an ending: pay its wax, take what it buys, and only then is
// the night escaped. Pure bookkeeping on state — the career fold (which
// endings you have lived, the banked hour) happens in career.js.
export function applyDawnChoice(state, choiceId) {
  const option = dawnOptions(state).find(o => o.id === choiceId);
  if (!option || !option.available) return null;
  state.waxSeconds = Math.max(0, state.waxSeconds - option.cost);
  if (choiceId === 'gather') state.memories = [...MEMORY_IDS];
  state.ending = choiceId;
  state.phase = 'escaped';
  state.selectedItem = null;
  return option;
}

// Refuse dawn for now: back into the room, door standing open, wax
// burning at the ticking rate. Clicking the open door returns here.
export function stepBackIn(state) {
  state.phase = 'playing';
  state.dawnVisits = (state.dawnVisits || 0) + 1;
  return state;
}

// The return trip is priced, never fatal: if the last wax burns away while
// the door stands open, dawn takes the choice back — running is still open,
// gather and bank are priced out — instead of the dark swallowing a player
// who had already escaped. Returns true when dawn reclaimed the night.
export function dawnReclaims(state) {
  if (state.phase !== 'dark' || !state.flags.doorOpen) return false;
  state.phase = 'dawn';
  state.selectedItem = null;
  return true;
}
