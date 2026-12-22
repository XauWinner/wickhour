// nights.js — 6,912 nights in one room, dealt from dimensions that each change
// the solution, not just a code: 12 harbour hours (the dial code) × 8 letter
// years (the keypad code) × 6 painted-bell orders (the sequence that opens the
// hollow book) × 3 candle lengths (the wax budget) × 4 house rules (the wax
// economy). Two interlocking chains run through every night: chain A (painting
// hour → dial cabinet → brass key + gear → drawer → iron key) and chain B
// (painted bells, largest to smallest → hollow book → brass crank → floorboard
// counterweight). The chains meet at the grandfather clock, which only ticks
// with BOTH the gear from A and the counterweight from B — and once it ticks
// the house wakes and the wax burns faster, so the order you run the chains in
// is a strategy, not a script. Night 0 is the canonical 7:14 / 1893 / middle
// bell largest / twelve minutes / still air.
export const HARBOUR_HOURS = [
  '7:14', '3:05', '9:47', '5:29', '9:03', '1:56',
  '6:41', '8:18', '2:33', '8:52', '4:07', '6:24',
];
export const LETTER_YEARS = [
  '1893', '1877', '1901', '1864', '1912', '1888', '1859', '1920',
];
// The three painted harbour bells, in the order they must be rung: largest
// first. The painting draws the sizes, so the order is read, never memorised —
// and a wrong bell burns an hour-mark like any wrong code. Six orders exist;
// tonight's is dealt with the night.
export const BELL_ORDERS = [
  [1, 0, 2], [0, 1, 2], [0, 2, 1], [1, 2, 0], [2, 0, 1], [2, 1, 0],
];
export const CANDLE_MINUTES = [12, 10, 14];
// The house rule rewrites the wax economy every night, so the same two chains
// demand a different strategy — hoard matches under a draft, guess bravely in
// thick wax, hunt memories when the house is listening. It also decides when
// winding the clock is worth it: ticking multiplies the drain (state.js), so
// under a draft you wind last and sprint, while thick wax's slow burn forgives
// an early wind — never a wrong code: that hour is always owed, unless her
// memories steady the flame (puzzles.js).
export const HOUSE_RULES = [
  { id: 'still', name: 'Still Air', drain: 1, wrongPenalty: 60, matchesBonus: 120,
    hintStall: 90, whisperCost: 15, memoryWax: 0,
    blurb: 'The candle burns true. Wrong codes burn an hour-mark.' },
  { id: 'draft', name: 'The Draft', drain: 1.3, wrongPenalty: 60, matchesBonus: 180,
    hintStall: 90, whisperCost: 15, memoryWax: 0,
    blurb: 'A draft eats the wax a third faster — but a relight buys three minutes.' },
  { id: 'thick', name: 'Thick Wax', drain: 0.85, wrongPenalty: 60, matchesBonus: 120,
    hintStall: 90, whisperCost: 30, memoryWax: 0,
    blurb: 'Thick wax burns slower — but a wrong code still burns its hour. Whispers cost double.' },
  { id: 'listening', name: 'The Listening House', drain: 1, wrongPenalty: 60, matchesBonus: 120,
    hintStall: 45, whisperCost: 15, memoryWax: 20,
    blurb: 'The house listens: every memory found gives back twenty seconds of wax.' },
];
export const NIGHT_COUNT =
  HARBOUR_HOURS.length * LETTER_YEARS.length * BELL_ORDERS.length *
  CANDLE_MINUTES.length * HOUSE_RULES.length; // 12 × 8 × 6 × 3 × 4 = 6912

export function nightFor(index) {
  const i = ((index % NIGHT_COUNT) + NIGHT_COUNT) % NIGHT_COUNT;
  // Rule cycles fastest, so every restart visibly changes how the house plays;
  // bell order next, so chain B's sequence changes every four nights. The
  // decomposition is a bijection — all 6,912 combinations are dealt.
  const rule = HOUSE_RULES[i % HOUSE_RULES.length];
  const bellOrder = BELL_ORDERS[Math.floor(i / HOUSE_RULES.length) % BELL_ORDERS.length];
  const hour = HARBOUR_HOURS[Math.floor(i / (HOUSE_RULES.length * BELL_ORDERS.length)) % HARBOUR_HOURS.length];
  const year = LETTER_YEARS[Math.floor(i / (HOUSE_RULES.length * BELL_ORDERS.length * HARBOUR_HOURS.length)) % LETTER_YEARS.length];
  const minutes = CANDLE_MINUTES[Math.floor(i / (HOUSE_RULES.length * BELL_ORDERS.length * HARBOUR_HOURS.length * LETTER_YEARS.length)) % CANDLE_MINUTES.length];
  const dialCode = hour.replace(':', '').padStart(3, '0').split('').map(Number).slice(-3);
  return { index: i, hour, year, minutes, rule, bellOrder, dialCode, keypadCode: year };
}

// Eleven feats, earned in the room and at dawn, kept across nights (career).
export const FEATS = [
  { id: 'clean-hands', name: 'Clean Hands', test: s => s.wrongCodes === 0 },
  { id: 'unwhispered', name: 'Unwhispered', test: s => s.hintsUsed === 0 },
  { id: 'half-candle', name: 'Half a Candle', test: s => s.waxSeconds >= s.waxStartSeconds / 2 },
  { id: 'relit', name: 'Relit', test: s => s.flags.candleRelit },
  { id: 'clockwinder', name: 'Clockwinder', test: s => s.flags.clockWound },
  { id: 'bellringer', name: 'Bellringer', test: s => s.flags.bellsRung },
  { id: 'plain-sight', name: 'Plain Sight', test: s => s.flags.paintingSeen && s.flags.letterRead },
  { id: 'scarred', name: 'Scarred but Out', test: s => s.wrongCodes >= 3 },
  { id: 'last-minute', name: 'Last Minute', test: s => s.waxSeconds < 60 },
  { id: 'whole', name: 'She Comes Home Whole', test: s => s.ending === 'gather' },
  { id: 'hour-left', name: 'An Hour Left Behind', test: s => s.ending === 'bank' },
];
export function featsEarned(state) {
  return state.phase === 'escaped' ? FEATS.filter(f => f.test(state)) : [];
}
// Dawn grades: how the morning judges the night.
export function dawnGrade(state) {
  const score = state.waxSeconds / 60 - state.wrongCodes * 1.5 - state.hintsUsed;
  if (score >= 7) return 'First Light';
  if (score >= 4) return 'Clear Dawn';
  if (score >= 1.5) return 'Grey Morning';
  return 'Out by a Wick';
}
