// main.js — WICKHOUR: wires state, room, locks, inventory and input into one candle.
// Start → escape → restart. The wax burns in real time — faster once the clock
// ticks — and a hint comes only after a stall.
import { createGameState, say, burnWax, drainRate } from './state.js';
import { drawRoom } from './render.js';
import { renderInventory, renderInventoryWaxOnly } from './inventory.js';
import { examineHotspot, hintFor } from './puzzles.js';
import { attachInput } from './input.js';
import { sounds } from './audio.js';
import { nightFor } from './nights.js';
import { loadCareer, saveCareer, recordEscape, keepsakeById } from './career.js';
import { applyDawnChoice, stepBackIn, dawnReclaims } from './dawn.js';
import {
  closePanel, showTitleCard, showPaintingCard, showLetterCard, showNoteCard,
  showDialLock, showKeypadLock, showDawnCard, showEscapeCard, showDarkCard, pressPanelKey,
} from './locks.js';

const canvas = document.getElementById('room');
const ctx = canvas.getContext('2d');
const toast = document.getElementById('toast');

const urlNight = Number(new URLSearchParams(location.search).get('night'));
let nightIndex = Number.isFinite(urlNight) && location.search.includes('night') ? urlNight : Number(localStorage.getItem('wickhour-night') || 0);
let career = loadCareer();
let state = createGameState(nightIndex);
state.keepsake = career.lastKeepsake || 'scarf';
let hovered = null;
let lastFrameMs = performance.now();

let inventorySignature = '';
function refresh() {
  const signature = state.inventory.join(',') + '|' + state.selectedItem;
  if (signature !== inventorySignature) {
    inventorySignature = signature;
    renderInventory(state, selectItem);
  } else {
    renderInventoryWaxOnly(state);
  }
  const k = keepsakeById(state.keepsake);
  document.getElementById('keepsake-readout').textContent = `${k.icon} ${k.name}`;
  const showToast = state.message && performance.now() < state.messageUntil;
  toast.textContent = showToast ? state.message : '';
  toast.classList.toggle('show', Boolean(showToast));
}

function selectItem(itemId) {
  if (itemId === 'tornNote') { showNoteCard(closePanel); return; }
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  sounds.click();
  if (state.selectedItem) {
    const names = { brassKey: 'Brass Key', gear: 'Clock Gear', matches: 'Matches', ironKey: 'Iron Key', crank: 'Brass Crank', counterweight: 'Counterweight' };
    say(state, `${names[itemId]} in hand — click where it belongs.`, performance.now());
  }
  refresh();
}

function openPanelFor(request) {
  if (request === 'painting') showPaintingCard(state, closePanel);
  else if (request === 'letter') showLetterCard(state, closePanel);
  else if (request === 'dial') showDialLock(state, refresh, closePanel);
  else if (request === 'keypad') showKeypadLock(state, refresh, closePanel);
  else if (request === 'dawn') {
    // Dawn is a choice, not an ending: nothing is recorded until the
    // player runs, gathers, or banks — or steps back in for the memories.
    setTimeout(() => showDawnCard(state, chooseDawn, stepBack), 900);
  }
}

function chooseDawn(choiceId) {
  if (state.phase !== 'dawn') return;
  const chosen = applyDawnChoice(state, choiceId);
  if (!chosen) return;
  sounds.lockOpen();
  const recorded = recordEscape(career, state);
  career = recorded.career; saveCareer(career);
  refresh();
  showEscapeCard(state, career, recorded, restart);
}

function stepBack() {
  if (state.phase !== 'dawn' || state.waxSeconds <= 0) return;
  stepBackIn(state);
  closePanel();
  say(state, 'Back into the ticking house. Her memories, fetched by hand — the open door keeps dawn waiting.', performance.now());
  refresh();
}

function touch(hotspotId) {
  if (state.phase !== 'playing') return;
  const request = examineHotspot(state, hotspotId, performance.now());
  refresh();
  if (request) openPanelFor(request);
}

function askHint() {
  if (state.phase !== 'playing' || !document.getElementById('panel').hidden) return;
  const stall = state.night.rule.hintStall * (state.keepsake === 'teacup' ? 0.5 : 1);
  if (state.secondsSinceProgress < stall) {
    say(state, 'The room is still answering you. A hint comes once it stalls.', performance.now());
  } else {
    state.hintsUsed += 1;
    state.secondsSinceProgress = 0;
    const cost = state.hintsUsed > 1 && state.keepsake !== 'teacup' ? state.night.rule.whisperCost : 0;
    if (cost) burnWax(state, cost);
    say(state, `Whisper ${state.hintsUsed}: ${hintFor(state)}${cost ? ` (−${cost}s wax)` : ''}`, performance.now());
    sounds.hoverTick();
  }
  refresh();
}

function applyKeepsake() {
  // Her scarf shields one extra hour-mark of wax for the whole night.
  if (state.keepsake === 'scarf') { state.waxSeconds += 60; state.waxStartSeconds += 60; }
  // An hour banked at a previous dawn is still burning: this candle
  // starts richer by it, once, and the bank empties.
  if (career.bankedWax) {
    state.waxSeconds += career.bankedWax;
    state.waxStartSeconds += career.bankedWax;
    career = { ...career, bankedWax: 0 };
    saveCareer(career);
  }
}
function restart() {
  darkCardShown = false;
  nightIndex += 1; localStorage.setItem('wickhour-night', String(nightIndex));
  const keepsake = state.keepsake;
  state = createGameState(nightIndex);
  state.keepsake = keepsake; applyKeepsake();
  state.phase = 'playing';
  state.startedAt = performance.now();
  closePanel();
  say(state, `Night ${state.night.index + 1} of 6,912 — ${state.night.rule.name}. ${state.night.rule.blurb}`, performance.now());
  refresh();
}

function begin(keepsakeId) {
  if (keepsakeId) { state.keepsake = keepsakeId; career.lastKeepsake = keepsakeId; saveCareer(career); }
  applyKeepsake();
  state.phase = 'playing';
  state.startedAt = performance.now();
  closePanel();
  say(state, 'Locked in. The painting holds both chains: an hour for the dials, three bells for the book.', performance.now());
  refresh();
}

attachInput(canvas, {
  onHover: (hotspot) => { hovered = hotspot; },
  onTouch: touch,
  onDigit: (digit) => { if (pressPanelKey(digit)) refresh(); },
  onCycleItem: () => {
    const cyclable = state.inventory.filter(id => id !== 'tornNote');
    if (state.phase !== 'playing' || cyclable.length === 0) return;
    const i = cyclable.indexOf(state.selectedItem);
    selectItem(cyclable[(i + 1) % cyclable.length]);
  },
  onEscape: () => { if (state.phase === 'playing') closePanel(); },
  onHint: askHint,
  onRestart: () => { if (state.phase !== 'title') restart(); },
  panelOpen: () => !document.getElementById('panel').hidden,
});
document.getElementById('hint-button').addEventListener('click', askHint);
document.getElementById('restart-button').addEventListener('click', () => {
  if (state.phase !== 'title') restart();
});

let darkCardShown = false;
function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;
  if (state.phase === 'playing') {
    burnWax(state, dt * drainRate(state)); // draft and a ticking clock eat the candle faster
    state.secondsSinceProgress += dt;
    refresh();
  }
  if (dawnReclaims(state)) {
    // Last wax gone with the door open: dawn, not the dark — run is open.
    say(state, 'The candle dies, but the door stands open. Dawn takes what is left: run.', nowMs);
    showDawnCard(state, chooseDawn, stepBack);
    refresh();
  }
  if (state.phase === 'dark' && !darkCardShown) {
    darkCardShown = true;
    sounds.candleOut();
    showDarkCard(restart);
    refresh();
  }
  drawRoom(ctx, state, state.phase === 'playing' ? hovered : null, nowMs);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  state.phase = 'playing'; state.startedAt = performance.now();
  const give = (...ids) => ids.forEach(id => { if (!state.inventory.includes(id)) state.inventory.push(id); });
  if (shot === 'cover' || shot === 'progress' || shot === 'keypad' || shot === 'escape') {
    // both chains run to the junction: cabinet open, bells rung, crank spent,
    // floorboard open, gear seated, counterweight hung, clock ticking
    Object.assign(state.flags, { paintingSeen: true, cabinetOpen: true, bellsRung: true,
      crankTaken: true, floorboardOpen: true, gearSeated: true, weightHung: true,
      clockWound: true, matchesTaken: true });
    state.bellProgress = [...state.night.bellOrder];
    state.dialDigits = [...state.night.dialCode];
    give('brassKey', 'matches'); state.memories = ['window', 'globe', 'plant']; state.waxSeconds = state.waxStartSeconds - 80;
  }
  if (shot === 'progress' || shot === 'keypad' || shot === 'escape') {
    state.flags.drawerOpen = true; state.flags.letterRead = true;
    state.inventory = state.inventory.filter(id => id !== 'brassKey');
    give('ironKey', 'tornNote'); state.waxSeconds = state.waxStartSeconds - 150;
  }
  // progress: a later night proves the deal — Listening House, 3:05, 1877, bells right-to-left
  if (shot === 'progress') { state.night = nightFor(335); state.bellProgress = [...state.night.bellOrder]; state.dialDigits = [...state.night.dialCode]; state.memories = ['window', 'bookshelf', 'globe', 'plant', 'rug']; state.waxSeconds = state.waxStartSeconds - 330; say(state, 'The clock ticks, wax burns faster — memories give it back here.', performance.now() + 60000); }
  if (shot === 'keypad') { state.waxSeconds = state.waxStartSeconds - 210; state.keypadEntry = state.night.keypadCode.slice(0, 2); showKeypadLock(state, refresh, closePanel); }
  // escape: dawn itself — door open, 4 of 6 memories carried, wax still lit,
  // three endings priced on the card (gather the missing two for 80s, bank 60s)
  if (shot === 'escape') { state.flags.keypadSolved = true; state.flags.doorOpen = true; state.phase = 'dawn'; state.waxSeconds = state.waxStartSeconds - 240; state.memories = ['window', 'bookshelf', 'globe', 'plant']; setTimeout(() => showDawnCard(state, chooseDawn, stepBack), 300); }
  if (shot === 'cover') say(state, 'She left at the hour the clocks stopped — two chains, one candle, wrong codes burn an hour, and at dawn: run, gather, or bank an hour.', performance.now() + 60000);
  refresh();
} else showTitleCard(state, career, begin);
refresh();
requestAnimationFrame(frame);
