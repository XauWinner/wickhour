// locks.js — the three locks up close: dial cabinet, desk drawer note, door keypad,
// plus the title, letter, painting, escape and darkness cards. Feedback has weight:
// wrong codes and wrong bells shake red and burn wax; right ones flash green.
import { tryDialCode, tryKeypadCode, punishWrongCode } from './puzzles.js';
import { formatWax } from './state.js';
import { featsEarned, dawnGrade, FEATS } from './nights.js';
import { sounds } from './audio.js';
import { KEEPSAKES } from './career.js';
import { dawnOptions, ENDINGS } from './dawn.js';

const panel = () => document.getElementById('panel');

export function closePanel() { panel().hidden = true; panel().innerHTML = ''; panel().classList.remove('side'); }

function showCard(html, side = false) {
  const p = panel();
  p.innerHTML = `<div class="card${side ? ' side' : ''}" role="dialog">${html}</div>`; p.classList.toggle('side', side);
  p.hidden = false;
  return p.querySelector('.card');
}

function shakeRed(card) {
  card.classList.remove('shake', 'flash-red');
  void card.offsetWidth;                       // restart the animation
  card.classList.add('shake', 'flash-red');
  setTimeout(() => card.classList.remove('flash-red'), 650);
}

export function showTitleCard(state, career, onStart) {
  const card = showCard(`
    <h1>WICKHOUR</h1>
    <p class="rule">Every wrong code burns an hour of her candle —<br>unless her memories steady the flame.<br>
    Escape before the last wick drowns in its own wax.</p>
    <p>One room. Three locks, two chains, ${state.night.minutes} minutes of light.<br>
    The cabinet's gear and the floor's counterweight meet in the grandfather clock —<br>
    wind it last: once it ticks, the house wakes and the wax burns faster.<br>
    At dawn the open door is a choice: <strong>run</strong> with your grade, <strong>gather</strong>
    her missing memories at 40s of wax apiece, or <strong>bank an hour</strong> for tomorrow night.</p>
    <p class="rule">Night ${state.night.index + 1} of 6,912 — ${state.night.rule.name}.<br>${state.night.rule.blurb}</p>
    <p>Click what catches your eye. Select an item below, then click where it belongs.
    Keyboard: Tab, Enter, H for a hint once you are truly stuck.</p>
    <p class="rule">Carry one keepsake in — choose for tonight's rule:</p>
    <div class="keepsake-row">${KEEPSAKES.map(k => {
      const open = k.unlocked(career);
      return `<button type="button" class="keepsake${state.keepsake === k.id ? ' chosen' : ''}" data-keepsake="${k.id}" ${open ? '' : 'disabled'} title="${open ? k.blurb : 'Escape once to unlock'}">${k.icon} ${k.name}<small>${open ? k.blurb : 'Escape once to unlock'}</small></button>`;
    }).join('')}</div>
    ${career.escapes ? `<p>Career: ${career.escapes} escape${career.escapes === 1 ? '' : 's'} · endings ${(career.endings || []).length} of 3 · feats ${career.feats.length} of ${FEATS.length} · memories ${career.memories.length} of 6 · best dawn ${career.bestGrade}${career.bankedWax ? ` · +${career.bankedWax}s banked wax tonight` : ''}</p>` : ''}
    <button class="big-button" id="start-button" type="button">Light the candle</button>`);
  card.classList.add('title');
  let chosen = state.keepsake;
  card.querySelectorAll('[data-keepsake]').forEach(btn => btn.addEventListener('click', () => {
    chosen = btn.dataset.keepsake; sounds.click();
    card.querySelectorAll('[data-keepsake]').forEach(b => b.classList.toggle('chosen', b === btn));
  }));
  card.querySelector('#start-button').addEventListener('click', () => { sounds.matchStrike(); onStart(chosen); });
}

export function showPaintingCard(state, onClose) {
  const card = showCard(`
    <h2>The Harbour Clock</h2>
    <p>Painted at dusk: a clock tower over black water, three bells beneath it,
    and hands stopped at <strong>${state.night.hour}</strong> — the hour she left, says the brass plaque.</p>
    <p>The bells are painted in three sizes. Ring them <strong>largest to smallest</strong> —
    a hollow book on the shelf is listening. A wrong bell burns an hour, like a wrong code.</p>
    <p class="rule">Hidden in plain sight, the way she liked her secrets.</p>
    <button class="big-button" type="button">Step back</button>`);
  card.querySelector('button').addEventListener('click', onClose);
}

export function showLetterCard(state, onClose) {
  const card = showCard(`
    <h2>Her Letter</h2>
    <div class="paper"><p>My dearest —<br>
    If you are reading this, the house has locked you in with my clocks.
    Forgive it. It only knows the hour I taught it.<br><br>
    Everything you need is in this room, in plain sight.<br>
    — winter, <strong>${state.night.year}</strong></p></div>
    <button class="big-button" type="button">Fold it away</button>`);
  card.querySelector('button').addEventListener('click', onClose);
}

export function showNoteCard(onClose) {
  const card = showCard(`
    <h2>Torn Note</h2>
    <div class="paper"><p>…the door remembers<br><strong>the year I stopped winding clocks</strong>…</p></div>
    <button class="big-button" type="button">Pocket it</button>`);
  card.querySelector('button').addEventListener('click', onClose);
}

export function showDialLock(state, refresh, onClose) {
  let dialFocus = 0;
  const render = () => {
    const card = showCard(`
      <h2>Dial Cabinet — Lock 1</h2>
      <p>Three brass rings. Turn them to the hour she left.</p>
      <div class="dial-row">${state.dialDigits.map((d, i) => `
        <div class="dial">
          <button type="button" data-dial="${i}" data-step="1" aria-label="dial ${i + 1} up">▲</button>
          <div class="digit">${d}</div>
          <button type="button" data-dial="${i}" data-step="-1" aria-label="dial ${i + 1} down">▼</button>
        </div>`).join('')}
      </div>
      <button class="big-button" id="dial-try" type="button">Try the dials</button>
      <button class="big-button" id="dial-back" type="button">Step back</button>`);
    card.querySelectorAll('[data-dial]').forEach(btn => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.dial), step = Number(btn.dataset.step);
      state.dialDigits[i] = (state.dialDigits[i] + step + 10) % 10;
      sounds.dialTick(); refresh(); render();
    }));
    card.querySelector('#dial-back').addEventListener('click', onClose);
    card._pressKey = (key) => {
      if (state.phase !== 'playing' || state.flags.cabinetOpen) return;
      if (/^[0-9]$/.test(key)) {
        state.dialDigits[dialFocus] = Number(key);
        dialFocus = (dialFocus + 1) % 3;
        sounds.dialTick(); refresh(); render();
      } else if (key === 'enter') card.querySelector('#dial-try').click();
    };
    card.querySelector('#dial-try').addEventListener('click', () => {
      if (state.phase !== 'playing' || state.flags.cabinetOpen) return;
      if (tryDialCode(state, performance.now())) {
        card.classList.add('flash-green');
        refresh(); setTimeout(onClose, 650);
      } else { punishWrongCode(state, performance.now()); shakeRed(card); refresh(); }
    });
  };
  render();
}

export function showKeypadLock(state, refresh, onClose) {
  const render = () => {
    const dots = state.keypadEntry.padEnd(4, '·');
    const card = showCard(`
      <h2>Door Keypad — Lock 3</h2>
      <p>The door remembers a year. Four digits.</p>
      <div class="code-display">${dots}</div>
      <div class="keypad-grid">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-key="${n}">${n}</button>`).join('')}
        <button type="button" data-key="clear">C</button>
        <button type="button" data-key="0">0</button>
        <button type="button" data-key="enter">⏎</button>
      </div>
      <button class="big-button" id="keypad-back" type="button">Step back</button>`, true);
    const press = (key) => {
      if (state.phase !== 'playing' || state.flags.keypadSolved) return;
      if (key === 'clear') { state.keypadEntry = ''; sounds.click(); }
      else if (key === 'enter') {
        if (state.keypadEntry.length < 4) { shakeRed(card); return; }
        if (tryKeypadCode(state, performance.now())) {
          card.classList.add('flash-green'); refresh(); setTimeout(onClose, 650); return;
        }
        punishWrongCode(state, performance.now());
        state.keypadEntry = ''; shakeRed(card); refresh();
        setTimeout(render, 450); return;
      } else if (state.keypadEntry.length < 4) {
        state.keypadEntry += key; sounds.keyBeep();
      }
      refresh(); render();
    };
    card.querySelectorAll('[data-key]').forEach(btn =>
      btn.addEventListener('click', () => press(btn.dataset.key)));
    card.querySelector('#keypad-back').addEventListener('click', onClose);
    card._pressKey = press;                    // keyboard digits reach the same handler
  };
  render();
}

export function pressPanelKey(key) {
  const card = panel().querySelector('.card');
  if (card && card._pressKey) { card._pressKey(key); return true; }
  return false;
}

// Dawn: the door stands open and the candle still burns. Three endings,
// priced in the wax you have left — or step back in and fetch her memories
// yourself under the ticking drain. Nothing is recorded until you choose.
export function showDawnCard(state, onChoose, onStepBack) {
  const options = dawnOptions(state);
  const card = showCard(`
    <h2>Dawn — How Do You Leave?</h2>
    <p class="rule">The door is open and the candle still holds
    <strong>${formatWax(state.waxSeconds)}</strong> of wax.
    Spend it, keep it, or leave it burning — dawn grades what remains.</p>
    <div class="dawn-row">${options.map(o => `
      <button type="button" class="dawn-choice" data-dawn="${o.id}" ${o.available ? '' : 'disabled'}>
        <span class="dawn-icon">${o.icon}</span>
        <strong>${o.name}</strong>
        <small>${o.blurb}</small>
        <small class="dawn-cost">${o.available ? o.detail : `${o.detail} — not enough wax`}</small>
      </button>`).join('')}
    </div>
    <button class="big-button" id="dawn-back" type="button" ${state.waxSeconds > 0 ? '' : 'disabled'}>Step back in — fetch them myself</button>
    <p><small>Back inside, the ticking house burns wax faster. The open door will offer dawn again.</small></p>`);
  card.classList.add('dawn');
  card.querySelectorAll('[data-dawn]').forEach(btn =>
    btn.addEventListener('click', () => onChoose(btn.dataset.dawn)));
  card.querySelector('#dawn-back').addEventListener('click', onStepBack);
}

export function showEscapeCard(state, career, recorded, onRestart) {
  const ending = ENDINGS[state.ending] || ENDINGS.run;
  const consequence = state.ending === 'gather'
    ? 'You stayed for every last one of her — she comes home whole.'
    : state.ending === 'bank'
      ? 'An hour of wax stays burning behind you: tomorrow night starts sixty seconds richer.'
      : 'You ran with the candle unspent, and the morning graded what you kept.';
  const card = showCard(`
    <h2>Morning — ${ending.name}</h2>
    <p class="rule">${consequence}</p>
    <p>Dawn grade: <strong>${dawnGrade(state)}</strong> · night ${state.night.index + 1} of 6,912 — ${state.night.rule.name}.<br>
    You escaped with <strong>${formatWax(state.waxSeconds)}</strong> of wax to spare,
    ${state.wrongCodes} wrong code${state.wrongCodes === 1 ? '' : 's'} burned,
    ${state.hintsUsed} hint${state.hintsUsed === 1 ? '' : 's'} whispered.</p>
    <p>Her memories found: <strong>${state.memories.length} of 6</strong> — bring her home with you.</p>
    <p class="rule">Feats: ${featsEarned(state).map(f => f.name).join(' · ') || 'none'} (${FEATS.length} to earn across nights)</p>
    <p>Career kept across nights: <strong>${career.escapes} escape${career.escapes === 1 ? '' : 's'}</strong> · endings ${(career.endings || []).length} of 3 · feats ${career.feats.length} of ${FEATS.length} · memories ${career.memories.length} of 6 · best dawn ${career.bestGrade}${recorded.newEnding ? `<br>New ending lived: ${ending.name} (${(career.endings || []).length} of 3)` : ''}${recorded.newFeats.length ? `<br>New feat${recorded.newFeats.length === 1 ? '' : 's'}: ${recorded.newFeats.map(f => f.name).join(' · ')}` : ''}</p>
    <button class="big-button" type="button">Play again</button>`, true);
  card.querySelector('button').addEventListener('click', onRestart);
}

export function showDarkCard(onRestart) {
  const card = showCard(`
    <h2>The Wick Drowned</h2>
    <p class="rule">Darkness, then the soft click of the house resetting its locks.</p>
    <p>The painting still shows the hour and its bells. The letter still carries
    its year. A fresh candle, a fresh night, are yours.</p>
    <button class="big-button" type="button">Relight and retry</button>`);
  card.querySelector('button').addEventListener('click', onRestart);
}
