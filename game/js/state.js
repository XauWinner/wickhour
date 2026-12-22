// state.js — the whole game state: wax, two chains, inventory, stall clock.
// One room, one candle, two chains meeting at the grandfather clock.
export const WAX_START_SECONDS = 12 * 60;      // twelve minutes of candle
export const WRONG_CODE_WAX_PENALTY = 60;      // every wrong code burns one hour-mark of wax
export const MATCHES_WAX_BONUS = 120;          // relighting buys two minutes, once
export const HINT_STALL_SECONDS = 90;          // a hint only once the room has stalled
export const TICKING_DRAIN = 1.3;              // a wound clock wakes the house: wax burns faster

import { nightFor } from './nights.js';
export function createGameState(nightIndex = 0) {
  const night = nightFor(nightIndex);
  return {
    phase: 'title',              // title | playing | dawn | escaped | dark
    ending: null,                // run | gather | bank — chosen at dawn (dawn.js)
    dawnVisits: 0,               // times dawn was refused to step back in
    night, waxStartSeconds: night.minutes * 60,
    waxSeconds: night.minutes * 60,
    inventory: [],               // item ids, in the order found
    selectedItem: null,          // click-to-use: the item in hand
    flags: {
      paintingSeen: false, letterRead: false, cabinetOpen: false,
      drawerOpen: false, clockWound: false, matchesTaken: false,
      keypadSolved: false, doorOpen: false, candleRelit: false,
      // chain B: painted bells → hollow book → crank → floorboard → weight
      bellsRung: false, crankTaken: false, floorboardOpen: false,
      gearSeated: false, weightHung: false,
    },
    bellProgress: [],            // painted bells rung correctly so far, in order
    dialDigits: [0, 0, 0],
    keypadEntry: '',
    wrongCodes: 0, memories: [], keepsake: 'scarf',
    hintsUsed: 0,
    secondsSinceProgress: 0,
    startedAt: null,
    message: '',
    messageUntil: 0,
  };
}

// How fast the candle burns right now: tonight's house rule, multiplied once
// the clock ticks. Winding early buys the keypad and the matches but taxes
// every remaining second — so memories and the drawer come first, winding last.
export function drainRate(state) {
  return state.night.rule.drain * (state.flags.clockWound ? TICKING_DRAIN : 1);
}

export function hasItem(state, itemId) { return state.inventory.includes(itemId); }

export function giveItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
  markProgress(state);
}

export function markProgress(state) { state.secondsSinceProgress = 0; }

export function burnWax(state, seconds) {
  state.waxSeconds = Math.max(0, state.waxSeconds - seconds);
  if (state.waxSeconds <= 0 && state.phase === 'playing') state.phase = 'dark';
}

export function formatWax(seconds) {
  const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function say(state, text, nowMs) {
  state.message = text;
  state.messageUntil = nowMs + 4200;
}
