// room.js — the one room: every named, clickable thing in the horologist's study.
// Coordinates live on the 1280x656 canvas; render.js paints exactly these rectangles.
// Chain A runs painting → cabinet → drawer → keypad → door. Chain B runs the
// three painted bells (small hotspots inside the painting) → bookshelf → rug
// floorboard → grandfather clock, where the two chains meet.
export const ROOM = { width: 1280, height: 656 };

export const HOTSPOTS = [
  { id: 'window',     label: 'Moonlit window',        x: 56,   y: 64,  w: 196, h: 268 },
  { id: 'painting',   label: 'Painting: the harbour clock', x: 318, y: 66, w: 252, h: 228 },
  { id: 'bell0',      label: 'Painted bell — ring largest first', x: 346, y: 222, w: 52, h: 54 },
  { id: 'bell1',      label: 'Painted bell — ring largest first', x: 415, y: 222, w: 52, h: 54 },
  { id: 'bell2',      label: 'Painted bell — ring largest first', x: 484, y: 222, w: 52, h: 54 },
  { id: 'bookshelf',  label: 'Bookshelf of stopped hours',  x: 606, y: 84, w: 138, h: 336 },
  { id: 'clock',      label: 'Grandfather clock — gear + counterweight', x: 772, y: 58, w: 104, h: 424 },
  { id: 'cabinet',    label: 'Dial cabinet — lock 1', x: 72,   y: 386, w: 236, h: 218 },
  { id: 'letter',     label: 'Letter on the desk',    x: 452,  y: 442, w: 118, h: 62 },
  { id: 'drawer',     label: 'Desk drawer — lock 2',  x: 372,  y: 512, w: 210, h: 78 },
  { id: 'globe',      label: 'Brass globe',           x: 596,  y: 408, w: 88,  h: 104 },
  { id: 'candle',     label: 'The candle — your clock', x: 700, y: 428, w: 54, h: 92 },
  { id: 'plant',      label: 'Fern in a copper pot',  x: 262,  y: 496, w: 84,  h: 118 },
  { id: 'rug',        label: 'Burgundy rug — a floorboard ring', x: 430, y: 596, w: 420, h: 52 },
  { id: 'coatstand',  label: 'Coat stand, one scarf', x: 906,  y: 300, w: 70,  h: 284 },
  { id: 'keypad',     label: 'Door keypad — lock 3',  x: 1172, y: 252, w: 72,  h: 118 },
  { id: 'door',       label: 'The door out',          x: 990,  y: 84,  w: 168, h: 500 },
];

export function hotspotAt(x, y) {
  // Small, important things win over big ones: bells before painting, keypad before door.
  const byArea = [...HOTSPOTS].sort((a, b) => a.w * a.h - b.w * b.h);
  return byArea.find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;
}

export const ITEMS = {
  brassKey: { name: 'Brass Key', icon: '🗝️', blurb: 'Warm from the cabinet. It wants a drawer.' },
  gear:     { name: 'Clock Gear', icon: '⚙️', blurb: 'One tooth chipped. The grandfather clock is missing it.' },
  matches:  { name: 'Matches', icon: '🔥', blurb: 'Strike one at the candle: two more minutes of wax.' },
  ironKey:  { name: 'Iron Key', icon: '🔑', blurb: 'Heavy as a verdict. The door keyhole is its shape.' },
  tornNote: { name: 'Torn Note', icon: '📜', blurb: '“the year I stopped winding clocks”' },
  crank:    { name: 'Brass Crank', icon: '🔧', blurb: 'From the hollow book. It fits the floorboard ring under the rug.' },
  counterweight: { name: 'Counterweight', icon: '⚖️', blurb: 'Heavy iron from under the floor. The grandfather clock is missing its weight.' },
};
