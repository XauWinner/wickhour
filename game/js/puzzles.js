// puzzles.js — two interlocking chains in one room. Chain A: painting hour →
// dial cabinet → brass key + gear → drawer → torn note + dated letter → keypad
// year → iron key → door. Chain B: painted bells rung largest to smallest →
// hollow book on the bookshelf → brass crank → floorboard under the rug →
// counterweight. The chains meet at the grandfather clock: it ticks only with
// the gear from A AND the counterweight from B, the keypad stays dead until it
// ticks, and once it ticks the wax burns faster — so run the chains in any
// order, but wind the clock last. Each lock answers the last; each chain
// answers the other.
import { giveItem, hasItem, markProgress, say, burnWax } from './state.js';
import { sounds } from './audio.js';

// Codes and sequences come from the night (nights.js): painting hour, letter
// year and bell order are dealt per restart; the house rule prices mistakes.

export const HINTS = [
  'The painting is not decoration: a stopped hour for the dials, three bells for the book.',
  'Three dials, three digits: the hour she left, as the painting shows it.',
  'Ring the painted bells largest to smallest. A hollow book is listening.',
  'The crank fits the floorboard ring under the rug. Something heavy sleeps below.',
  'The clock needs both chains: the gear from the cabinet, the counterweight from the floor. Wind it last — ticking burns wax faster.',
  'A brass key wants a drawer. The torn note asks for a year; her letter is dated.',
  'Keypad first, then the iron key. At dawn: run, gather her memories at 40s apiece, or bank an hour for tomorrow.',
];

export function hintFor(state) {
  const f = state.flags;
  if (!f.cabinetOpen && !f.bellsRung) return f.paintingSeen ? HINTS[1] : HINTS[0];
  if (!f.bellsRung) return HINTS[2];
  if (!f.floorboardOpen && !f.weightHung) return HINTS[3];
  if (!f.clockWound) return HINTS[4];
  if (!f.drawerOpen || !f.keypadSolved) return HINTS[5];
  return HINTS[6];
}

// The junction: gear (chain A) + counterweight (chain B) seated in any order.
// Winding wakes the house — keypad alive, matches in the hidden drawer, and
// the candle taxed from here to the door (drainRate in state.js).
function windClock(state, nowMs) {
  const f = state.flags;
  f.clockWound = true;
  sounds.clockChime(); markProgress(state);
  if (!f.matchesTaken) {
    f.matchesTaken = true; giveItem(state, 'matches');
    say(state, 'Gear and counterweight meet — tick, tock. A hidden drawer clicks open: Matches! But the house is awake now, and the wax burns faster.', nowMs);
  } else {
    say(state, 'Gear and counterweight meet — tick, tock. The house is awake, and the wax burns faster.', nowMs);
  }
  return null;
}

function ringBell(state, bellIndex, nowMs) {
  const f = state.flags;
  if (f.bellsRung) {
    say(state, 'The painted bells are silent again. The hollow book already gave up its crank.', nowMs);
    sounds.click(); return null;
  }
  const expected = state.night.bellOrder[state.bellProgress.length];
  if (bellIndex !== expected) {
    state.bellProgress = [];
    punishWrongCode(state, nowMs, 'bell');
    return null;
  }
  state.bellProgress.push(bellIndex);
  sounds.bell(state.bellProgress.length - 1); markProgress(state);
  if (state.bellProgress.length === 3) {
    f.bellsRung = true;
    say(state, 'Largest to smallest — somewhere in the bookshelf, a hollow book clicks open.', nowMs);
  } else {
    say(state, `The painted bell tolls, impossibly. ${state.bellProgress.length} of 3 — largest to smallest.`, nowMs);
  }
  return null;
}

// Clicking a named thing in the room. Returns a panel request ('dial' | 'keypad' |
// 'letter' | 'note' | 'painting') or null; the locks module owns the panels.
export function examineHotspot(state, hotspotId, nowMs) {
  const f = state.flags, held = state.selectedItem;
  let memoryNote = '';
  const tell = (text) => { say(state, memoryNote + text, nowMs); sounds.click(); return null; };
  const MEMORY = { window:'rooftops she counted', bookshelf:'the missing book', globe:'the dark harbour',
    plant:'watered, recently', rug:'the pacing shape', coatstand:'her scarf, left behind' };
  if (MEMORY[hotspotId] && !state.memories.includes(hotspotId)) {
    // Collecting a memory never swallows the click: the same touch still works
    // the bookshelf, the rug, the coat stand — memory first, puzzle with it.
    state.memories.push(hotspotId); markProgress(state);
    const gift = state.night.rule.memoryWax + (state.keepsake === 'marble' ? 15 : 0);
    if (gift) state.waxSeconds += gift;
    memoryNote = `Memory ${state.memories.length} of 6 — ${MEMORY[hotspotId]}.${gift ? ` The house gives back ${gift}s of wax.` : ''} `;
    sounds.pickup();
  }

  switch (hotspotId) {
    case 'window':
      return tell('Moonlight, rooftops, and no way down. The door, then.');
    case 'painting':
      f.paintingSeen = true; markProgress(state); sounds.click();
      return 'painting';
    case 'bell0': return ringBell(state, 0, nowMs);
    case 'bell1': return ringBell(state, 1, nowMs);
    case 'bell2': return ringBell(state, 2, nowMs);
    case 'bookshelf':
      if (f.bellsRung && !f.crankTaken) {
        f.crankTaken = true; giveItem(state, 'crank'); sounds.pickup();
        return tell('The hollow book holds a Brass Crank, oiled and ready. It wants a floorboard ring.');
      }
      return tell(f.crankTaken
        ? 'The hollow book gapes, empty. Every other spine is a year.'
        : 'Every spine is a year. One book is hollow — it listens for the painted bells, largest to smallest.');
    case 'globe':
      return tell('The globe spins and settles, always, on the same dark harbour.');
    case 'plant':
      return tell('A fern, watered recently. Someone meant to come back.');
    case 'rug':
      if (f.floorboardOpen)
        return tell('The floorboard stands open, empty. The counterweight is already out.');
      if (held === 'crank') {
        f.floorboardOpen = true;
        state.inventory = state.inventory.filter(id => id !== 'crank');
        state.selectedItem = null;
        giveItem(state, 'counterweight'); sounds.lockOpen(); markProgress(state);
        return tell('The crank turns, the floorboard sighs up: an iron Counterweight, heavy as a held breath.');
      }
      return tell(hasItem(state, 'crank')
        ? 'An iron ring in the floorboard, under the rug — select the Brass Crank, then click.'
        : 'Under the rug: a floorboard with an iron ring, and a shape worn by pacing. It wants a crank.');
    case 'coatstand':
      return tell('Her scarf still hangs here. She left without it — or never left.');
    case 'candle':
      if (held === 'matches' && !f.candleRelit) {
        f.candleRelit = true;
        state.inventory = state.inventory.filter(id => id !== 'matches');
        state.selectedItem = null;
        state.waxSeconds += state.night.rule.matchesBonus;
        markProgress(state); sounds.matchStrike();
        return tell(`The match flares. ${state.night.rule.matchesBonus / 60} more minutes of wax — spend them well.`);
      }
      return tell(`${state.night.minutes} minutes of candle, marked in hours. Wrong codes burn it faster${f.clockWound ? ', and the ticking house faster still' : ''}.`);
    case 'clock': {
      if (held === 'gear' && !f.gearSeated) {
        f.gearSeated = true;
        state.inventory = state.inventory.filter(id => id !== 'gear');
        state.selectedItem = null; markProgress(state);
        if (f.weightHung) return windClock(state, nowMs);
        sounds.click();
        return tell('The gear seats — but the pendulum hangs dead. The clock is missing its counterweight. The other chain holds it.');
      }
      if (held === 'counterweight' && !f.weightHung) {
        f.weightHung = true;
        state.inventory = state.inventory.filter(id => id !== 'counterweight');
        state.selectedItem = null; markProgress(state);
        if (f.gearSeated) return windClock(state, nowMs);
        sounds.click();
        return tell('The counterweight hangs — but the works are still. The clock is missing its gear. The dial cabinet holds it.');
      }
      if (f.clockWound) return tell('Tick, tock — counting you out, and burning the wax faster for it. Hurry kindly.');
      const missing = [!f.gearSeated && 'its gear (the dial cabinet)', !f.weightHung && 'its counterweight (under the floor)']
        .filter(Boolean).join(' and ');
      return tell(`The grandfather clock is silent. It needs ${missing} — both chains, then it ticks.`);
    }
    case 'cabinet':
      if (f.cabinetOpen) return tell('The dial cabinet stands open, empty but for dust.');
      sounds.click(); return 'dial';
    case 'drawer':
      if (f.drawerOpen) return tell('The drawer gapes, its secrets already in your pockets.');
      if (held === 'brassKey') {
        f.drawerOpen = true; state.selectedItem = null;
        state.inventory = state.inventory.filter(id => id !== 'brassKey');
        giveItem(state, 'ironKey'); giveItem(state, 'tornNote');
        sounds.lockOpen(); markProgress(state);
        return tell('The brass key turns and stays in the lock. Inside: an Iron Key and a Torn Note.');
      }
      return tell(hasItem(state, 'brassKey')
        ? 'Locked. The brass key in your inventory fits this drawer — select it, then click.'
        : 'Locked fast. A small brass keyhole, polished by use.');
    case 'letter':
      f.letterRead = true; markProgress(state); sounds.click();
      return 'letter';
    case 'keypad':
      if (f.keypadSolved) return tell('The keypad glows green. Only the iron key remains.');
      if (!f.clockWound)
        return tell('Dead brass. The house only wakes when its grandfather clock ticks — gear from the cabinet, counterweight from under the floor.');
      sounds.click(); return 'keypad';
    case 'door':
      if (f.doorOpen) {
        // Stepped back in after refusing dawn: the open door offers the
        // choice again, at whatever wax the return trip left you.
        state.phase = 'dawn'; state.selectedItem = null;
        say(state, 'Dawn again — run, gather, or bank an hour. The candle is still lit.', nowMs);
        sounds.doorCreak();
        return 'dawn';
      }
      if (!f.keypadSolved)
        return tell('Bolted, and the keypad beside it glows red. A red keypad and an empty keyhole guard this door — the iron bolt is the last of the three locks.');
      if (held === 'ironKey') {
        // The door opens on dawn, but dawn is a choice, not an ending:
        // run with the grade, gather her missing memories at 40s apiece,
        // or bank an hour of wax into tomorrow night (dawn.js).
        f.doorOpen = true; state.phase = 'dawn'; state.selectedItem = null;
        say(state, 'Morning, at last — but the candle is still lit. Dawn asks how you leave.', nowMs);
        sounds.doorCreak(); setTimeout(() => sounds.lockOpen(), 350);
        return 'dawn';
      }
      return tell(hasItem(state, 'ironKey')
        ? 'The keypad is green. Select the Iron Key, then click the door.'
        : 'The keypad is green, but the keyhole is empty. You need the iron key.');
    default:
      return null;
  }
}

export function tryDialCode(state, nowMs) {
  const right = state.dialDigits.every((d, i) => d === state.night.dialCode[i]);
  if (right) {
    state.flags.cabinetOpen = true;
    giveItem(state, 'brassKey'); giveItem(state, 'gear');
    sounds.lockOpen(); markProgress(state);
    say(state, `${state.night.hour} — the cabinet sighs open: a Brass Key and a Clock Gear.`, nowMs);
  }
  return right;
}

export function tryKeypadCode(state, nowMs) {
  const right = state.keypadEntry === state.night.keypadCode;
  if (right) {
    state.flags.keypadSolved = true;
    sounds.lockOpen(); markProgress(state);
    say(state, `${state.night.year}. The bolt slides back with a sound like a held breath released.`, nowMs);
  }
  return right;
}

export function punishWrongCode(state, nowMs, what = 'code') {
  state.wrongCodes += 1;
  // The hour is always owed — every wrong code or bell burns a full hour-mark
  // of wax. The only mercy is her memories: each one carried steadies the
  // flame and shaves five seconds off the burn, so hunt memories before you
  // guess, on whichever chain you fear more.
  const penalty = Math.max(15, state.night.rule.wrongPenalty - 5 * state.memories.length);
  burnWax(state, penalty); // an hour-mark of wax — less, the more of her you carry
  sounds.wrongCode();
  say(state, `Wrong ${what}. The flame gutters — ${penalty} seconds of candle, gone.` +
    (state.memories.length ? ' Her memories steady it.' : ''), nowMs);
}
