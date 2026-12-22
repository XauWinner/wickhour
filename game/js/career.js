// career.js — the meta-loop across nights: escapes, feats and memories are kept
// in localStorage, and each night you choose one keepsake to carry in. The choice
// is a build, not a bonus: her scarf shields one extra hour-mark of wax, the teacup
// halves the wait for a whisper and makes whispers free, the brass marble pays
// wax for memories (and only unlocks once you have escaped once). Which keepsake
// is right depends on tonight's house rule — that is the interlock. The
// dawn choice (dawn.js) folds in here too: which of the three endings you
// have lived, and the hour of wax a banked dawn leaves burning for the
// next night, which the next candle starts richer by.
import { featsEarned, dawnGrade } from './nights.js';
import { BANK_COST } from './dawn.js';

export const KEEPSAKES = [
  { id: 'scarf', name: 'Her Scarf', icon: '🧣',
    blurb: 'One extra hour-mark of wax: her scarf keeps the draft off the flame.',
    unlocked: () => true },
  { id: 'teacup', name: 'The Teacup', icon: '🍵',
    blurb: 'Whispers come at half the stall, and cost no wax.',
    unlocked: () => true },
  { id: 'marble', name: 'Brass Marble', icon: '🔮',
    blurb: 'Every memory found gives back fifteen seconds of wax.',
    unlocked: career => career.escapes >= 1 },
];
export function keepsakeById(id) { return KEEPSAKES.find(k => k.id === id) || KEEPSAKES[0]; }

const KEY = 'wickhour-career';
export function emptyCareer() {
  return { escapes: 0, feats: [], memories: [], endings: [], bankedWax: 0,
    bestGrade: null, lastKeepsake: 'scarf' };
}
const GRADE_RANK = ['Out by a Wick', 'Grey Morning', 'Clear Dawn', 'First Light'];

export function loadCareer(storage) {
  try {
    const raw = (storage || globalThis.localStorage)?.getItem(KEY);
    if (!raw) return emptyCareer();
    return { ...emptyCareer(), ...JSON.parse(raw) };
  } catch { return emptyCareer(); }
}
export function saveCareer(career, storage) {
  try { (storage || globalThis.localStorage)?.setItem(KEY, JSON.stringify(career)); } catch { /* private mode: the night still plays */ }
}

// Fold a finished night into the career. Pure: returns the new career plus what
// was newly earned, so the escape card can name it and tests can verify it.
export function recordEscape(career, state) {
  const next = { ...career, escapes: career.escapes + 1,
    feats: [...career.feats], memories: [...career.memories],
    endings: [...(career.endings || [])], bankedWax: career.bankedWax || 0,
    lastKeepsake: state.keepsake || career.lastKeepsake };
  const newEnding = state.ending && !next.endings.includes(state.ending)
    ? state.ending : null;
  if (newEnding) next.endings.push(newEnding);
  if (state.ending === 'bank') next.bankedWax = BANK_COST;
  const newFeats = featsEarned(state).filter(f => !next.feats.includes(f.id));
  newFeats.forEach(f => next.feats.push(f.id));
  const newMemories = state.memories.filter(id => !next.memories.includes(id));
  newMemories.forEach(id => next.memories.push(id));
  const grade = dawnGrade(state);
  if (!next.bestGrade || GRADE_RANK.indexOf(grade) > GRADE_RANK.indexOf(next.bestGrade)) {
    next.bestGrade = grade;
  }
  return { career: next, newFeats, newMemories, grade, newEnding };
}
