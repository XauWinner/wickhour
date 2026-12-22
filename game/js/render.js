// render.js — paints the study: candlelight, moonlight, three locks, two chains,
// one clue in plain sight. Chain B is drawn, not claimed: bells sized by tonight's
// order, a hollow book, a floorboard ring, gear and counterweight in the clock.
// Everything is drawn with canvas paths; there are no image assets to load.
import { HOTSPOTS } from './room.js';
import { WAX_START_SECONDS } from './state.js';
import { drawCinematicDepth, drawDustAndVignette } from './lighting.js';

const INK = '#0d1b24', TEAL = '#1b3947', WALL = '#22434f', WOOD = '#4a3220',
  WOOD_DARK = '#33220f', BRASS = '#c9973f', AMBER = '#ffb454', BONE = '#f2e3c2',
  BURGUNDY = '#6e2434';

function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function line(ctx, x1, y1, x2, y2, stroke, width = 2) {
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', alpha)); g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawWallsAndFloor(ctx, state) {
  const wall = ctx.createLinearGradient(0, 0, 0, 560);
  wall.addColorStop(0, '#2a4a57'); wall.addColorStop(0.7, WALL); wall.addColorStop(1, '#162e39');
  rect(ctx, 0, 0, 1280, 566, wall);
  for (let x = 24; x < 1280; x += 118) {           // wall panels
    ctx.strokeStyle = 'rgba(242,227,194,.09)'; ctx.lineWidth = 2;
    ctx.strokeRect(x, 26, 96, 512);
  }
  rect(ctx, 0, 540, 1280, 8, WOOD_DARK);            // skirting
  const floor = ctx.createLinearGradient(0, 548, 0, 656);
  floor.addColorStop(0, '#3d2a16'); floor.addColorStop(1, '#1d1207');
  rect(ctx, 0, 548, 1280, 108, floor);
  for (let i = 0; i < 9; i++) line(ctx, i * 160 - 60, 656, i * 160 + 90, 548, 'rgba(0,0,0,.4)', 3);
  // burgundy rug with a brass border and a worn medallion
  ctx.fillStyle = BURGUNDY; ctx.beginPath();
  ctx.moveTo(430, 650); ctx.lineTo(505, 598); ctx.lineTo(775, 598); ctx.lineTo(850, 650); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,180,84,.5)'; ctx.beginPath();
  ctx.ellipse(640, 626, 120, 17, 0, 0, Math.PI * 2); ctx.stroke();
  // chain B, step three: the floorboard ring under the rug — and the open board
  if (state?.flags.floorboardOpen) {
    ctx.fillStyle = '#120b04'; ctx.beginPath();
    ctx.moveTo(560, 644); ctx.lineTo(590, 606); ctx.lineTo(700, 606); ctx.lineTo(726, 644);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(716, 640); ctx.rotate(-0.5);          // board swung up
    rect(ctx, 0, -9, 92, 18, WOOD); ctx.strokeStyle = WOOD_DARK; ctx.strokeRect(0, -9, 92, 18);
    ctx.restore();
    ctx.fillStyle = BONE; ctx.font = 'italic 12px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('the counterweight slept here', 640, 632);
  } else {
    ctx.strokeStyle = 'rgba(232,180,90,.85)'; ctx.lineWidth = 3;    // iron ring, plain sight
    ctx.beginPath(); ctx.ellipse(640, 628, 17, 7, 0, 0, Math.PI * 2); ctx.stroke();
    circle(ctx, 640, 622, 4, BRASS);
  }
}

function drawWindow(ctx, t) {
  rect(ctx, 48, 56, 212, 284, WOOD_DARK); rect(ctx, 60, 68, 188, 260, '#0a1c30');
  const sky = ctx.createLinearGradient(0, 68, 0, 328);
  sky.addColorStop(0, '#0d2a47'); sky.addColorStop(1, '#1d4a63');
  rect(ctx, 60, 68, 188, 260, sky);
  for (let i = 0; i < 46; i++) {                    // fixed stars, no randomness per frame
    const sx = 68 + ((i * 137 + 53) % 172), sy = 76 + ((i * 89 + 31) % 210);
    circle(ctx, sx, sy, i % 5 === 0 ? 2 : 1.2, `rgba(242,227,194,${0.35 + (i % 4) * 0.16})`);
  }
  glow(ctx, 196, 128, 92, 'rgba(210,230,255,A)', '0.35');
  circle(ctx, 196, 128, 30, '#e9f1f7'); circle(ctx, 184, 118, 26, '#12314d'); // crescent moon
  ctx.fillStyle = '#08182a';                        // rooftops
  ctx.beginPath(); ctx.moveTo(60, 328); ctx.lineTo(60, 292); ctx.lineTo(104, 268);
  ctx.lineTo(150, 292); ctx.lineTo(196, 264); ctx.lineTo(248, 294); ctx.lineTo(248, 328);
  ctx.closePath(); ctx.fill();
  rect(ctx, 148, 68, 8, 260, WOOD_DARK); rect(ctx, 60, 192, 188, 8, WOOD_DARK);
  glow(ctx, 154, 200, 190, 'rgba(140,190,235,A)', '0.13'); // moonlight spill
}

function drawPainting(ctx, state) {
  // THE CLUE, hidden in plain sight: the harbour clock stopped at 7:14, three bells below.
  rect(ctx, 310, 58, 268, 244, '#6b4a1e'); rect(ctx, 320, 68, 248, 224, BRASS);
  const dusk = ctx.createLinearGradient(0, 76, 0, 284);
  dusk.addColorStop(0, '#7a4a63'); dusk.addColorStop(0.55, '#c97a4a'); dusk.addColorStop(1, '#2c4a63');
  rect(ctx, 328, 76, 232, 208, dusk);
  circle(ctx, 520, 120, 20, '#ffd9a0');                              // low sun
  rect(ctx, 328, 232, 232, 52, '#1d3a4d');                           // harbour water
  for (let i = 0; i < 7; i++) line(ctx, 340 + i * 30, 244 + (i % 3) * 12, 362 + i * 30, 244 + (i % 3) * 12, 'rgba(255,217,160,.55)', 2);
  rect(ctx, 404, 128, 74, 116, '#2e2a33');                           // clock tower
  ctx.fillStyle = '#1c1a22'; ctx.beginPath();
  ctx.moveTo(396, 130); ctx.lineTo(441, 92); ctx.lineTo(486, 130); ctx.closePath(); ctx.fill();
  circle(ctx, 441, 162, 27, BONE); circle(ctx, 441, 162, 27, 'rgba(0,0,0,0)');
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(441, 162, 27, 0, Math.PI * 2); ctx.stroke();
  const [hh, mm] = (state?.night?.hour || '7:14').split(':').map(Number);
  const ha = ((hh % 12) + mm / 60) * Math.PI / 6, ma = mm * Math.PI / 30;
  line(ctx, 441, 162, 441 + Math.sin(ha) * 13, 162 - Math.cos(ha) * 13, INK, 5);
  line(ctx, 441, 162, 441 + Math.sin(ma) * 20, 162 - Math.cos(ma) * 20, INK, 3.5);
  circle(ctx, 441, 162, 3.5, INK);
  for (let i = 0; i < 12; i++) {                                    // hour ticks
    const a = i * Math.PI / 6;
    line(ctx, 441 + Math.sin(a) * 21, 162 - Math.cos(a) * 21, 441 + Math.sin(a) * 25, 162 - Math.cos(a) * 25, INK, 2);
  }
  // Chain B, step one: three painted bells, SIZED by tonight's ringing order —
  // largest first. The size is the clue, drawn in plain sight every night.
  const bellOrder = state?.night?.bellOrder || [1, 0, 2];
  [372, 441, 510].forEach((bx, i) => {
    const rank = bellOrder.indexOf(i);                              // 0 = largest, rung first
    const s = [1.3, 1.02, 0.76][rank];
    const rung = state?.flags.bellsRung || state?.bellProgress?.includes(i);
    if (rung) glow(ctx, bx, 250, 42, 'rgba(255,205,130,A)', '0.45');
    line(ctx, bx, 228, bx, 262 - 24 * s, '#2e2a33', 3);
    ctx.fillStyle = rank === 0 ? '#e8b45a' : BRASS; ctx.beginPath();
    ctx.moveTo(bx - 6 * s, 262 - 24 * s);
    ctx.quadraticCurveTo(bx - 13 * s, 262 - 10 * s, bx - 15 * s, 262);
    ctx.lineTo(bx + 15 * s, 262);
    ctx.quadraticCurveTo(bx + 13 * s, 262 - 10 * s, bx + 6 * s, 262 - 24 * s);
    ctx.closePath(); ctx.fill();
    rect(ctx, bx - 15 * s, 262, 30 * s, 4, '#8a6428');
    circle(ctx, bx, 270, 4, '#5a4322');
    if (rung) {                                                     // tolled: a green tick of light
      ctx.strokeStyle = '#8fe3a8'; ctx.lineWidth = 2.5; ctx.beginPath();
      ctx.arc(bx, 250, 24 * s, 0, Math.PI * 2); ctx.stroke();
    }
  });
  rect(ctx, 396, 296, 92, 17, '#6b4a1e');
  ctx.fillStyle = BONE; ctx.font = 'italic 12px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('the hour she left', 442, 308);
}

function drawBookshelf(ctx, state) {
  rect(ctx, 600, 78, 150, 348, WOOD_DARK); rect(ctx, 608, 86, 134, 332, '#241708');
  const spineColors = ['#6e2434', '#1f4d4a', '#7a5a22', '#31456e', '#5a2d4d', '#8a4a2a', '#24403a'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const baseY = 160 + shelf * 82;
    let x = 614;
    for (let i = 0; x < 726; i++) {
      const w = 11 + ((i * 7 + shelf * 3) % 9), h = 52 + ((i * 11 + shelf) % 16);
      rect(ctx, x, baseY - h, w, h, spineColors[(i + shelf * 2) % spineColors.length]);
      rect(ctx, x + 2, baseY - h + 7, w - 4, 3, 'rgba(242,227,194,.55)');
      x += w + 2;
      if (shelf === 1 && i === 5) x += 20;                          // one gap where a book was taken
    }
    rect(ctx, 608, baseY, 134, 7, WOOD);
  }
  circle(ctx, 700, 118, 15, BRASS);                                 // small stopped clock on top shelf
  line(ctx, 700, 118, 695, 124, INK, 3); line(ctx, 700, 118, 711, 117, INK, 2);
  // chain B, step two: the hollow book — shut and listening, then open with the crank
  const f = state?.flags || {};
  rect(ctx, 656, 186, 22, 56, f.bellsRung ? '#120b04' : '#5a2d4d');
  ctx.strokeStyle = f.bellsRung ? '#8fe3a8' : 'rgba(242,227,194,.55)';
  ctx.lineWidth = 2; ctx.strokeRect(656, 186, 22, 56);
  if (f.bellsRung && !f.crankTaken) {
    glow(ctx, 667, 214, 44, 'rgba(255,205,130,A)', '0.5');
    line(ctx, 660, 228, 674, 204, '#e8b45a', 5);                    // the brass crank, waiting
    line(ctx, 674, 204, 682, 210, '#e8b45a', 5); circle(ctx, 658, 230, 5, '#e8b45a');
  } else if (!f.bellsRung) {
    ctx.fillStyle = BONE; ctx.font = '13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('♪', 667, 218);                                    // it listens for bells
  }
}

function drawGrandfatherClock(ctx, state, t) {
  rect(ctx, 766, 52, 116, 436, WOOD_DARK); rect(ctx, 774, 60, 100, 420, WOOD);
  circle(ctx, 824, 122, 40, BONE);
  ctx.strokeStyle = BRASS; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(824, 122, 40, 0, Math.PI * 2); ctx.stroke();
  const [gh, gm] = (state.night?.hour || '7:14').split(':').map(Number);
  const gha = ((gh % 12) + gm / 60) * Math.PI / 6, gma = gm * Math.PI / 30;
  line(ctx, 824, 122, 824 + Math.sin(gha) * 20, 122 - Math.cos(gha) * 20, INK, 6); // stopped with the painting
  line(ctx, 824, 122, 824 + Math.sin(gma) * 31, 122 - Math.cos(gma) * 31, INK, 4); circle(ctx, 824, 122, 4, INK);
  rect(ctx, 792, 186, 64, 236, 'rgba(10,24,34,.75)');               // glass door
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.strokeRect(792, 186, 64, 236);
  const swing = state.flags.clockWound ? Math.sin(t / 480) * 0.42 : 0.3;
  const px = 824 + Math.sin(swing) * 150, py = 196 + Math.cos(swing) * 150;
  line(ctx, 824, 196, px, py, BRASS, 3); circle(ctx, px, py + 16, 19, '#e8b45a');
  circle(ctx, px, py + 16, 19, 'rgba(0,0,0,0)');
  // the junction, drawn: gear seated (chain A) and counterweight hung (chain B)
  if (state.flags.gearSeated) {
    ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.arc(806, 214, 13, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + (state.flags.clockWound ? t / 900 : 0);
      line(ctx, 806 + Math.sin(a) * 13, 214 - Math.cos(a) * 13,
        806 + Math.sin(a) * 18, 214 - Math.cos(a) * 18, '#e8b45a', 4);
    }
    circle(ctx, 806, 214, 4, '#e8b45a');
  }
  if (state.flags.weightHung) {
    line(ctx, 846, 196, 846, 300, 'rgba(242,227,194,.6)', 2);       // its chain
    rect(ctx, 836, 300, 20, 52, '#3a3f45');                         // the iron weight itself
    ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.strokeRect(836, 300, 20, 52);
    ctx.fillStyle = BONE; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('⚖', 846, 332);
  }
  if (state.flags.clockWound) glow(ctx, 824, 300, 90, 'rgba(255,180,84,A)', '0.16');
  rect(ctx, 788, 440, 72, 26, WOOD_DARK);
  ctx.fillStyle = BONE; ctx.font = '11px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(state.flags.clockWound ? 'tick · tock' : 'silent', 824, 457);
}

function drawCabinet(ctx, state) {
  rect(ctx, 64, 378, 252, 226, WOOD_DARK); rect(ctx, 74, 388, 232, 206, WOOD);
  rect(ctx, 88, 402, 204, 120, '#241708');
  if (state.flags.cabinetOpen) {
    ctx.fillStyle = '#120b04'; ctx.fillRect(88, 402, 204, 120);
    glow(ctx, 190, 462, 110, 'rgba(255,180,84,A)', '0.22');
    ctx.fillStyle = BONE; ctx.font = 'italic 15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('dust, shaped like keys', 190, 448);
    [128, 190, 252].forEach((cx, i) => {                            // solved dials, still readable
      circle(ctx, cx, 492, 17, '#17110a');
      ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, 492, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = AMBER; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(String(state.dialDigits[i]), cx, 498);
    });
    rect(ctx, 292, 402, 14, 120, WOOD_DARK);                        // swung door edge
  } else {
    [128, 190, 252].forEach((cx, i) => {                            // three brass dial rings
      circle(ctx, cx, 462, 34, '#17110a');
      ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, 462, 31, 0, Math.PI * 2); ctx.stroke();
      for (let n = 0; n < 10; n++) {
        const a = n * Math.PI / 5;
        line(ctx, cx + Math.sin(a) * 24, 462 - Math.cos(a) * 24, cx + Math.sin(a) * 29, 462 - Math.cos(a) * 29, 'rgba(242,227,194,.6)', 2);
      }
      ctx.fillStyle = AMBER; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(String(state.dialDigits[i]), cx, 473);
    });
    ctx.fillStyle = BONE; ctx.font = '13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('DIAL CABINET · LOCK 1', 190, 545);
  }
  rect(ctx, 88, 534, 204, 46, WOOD_DARK);
  circle(ctx, 190, 557, 6, BRASS);
}

function drawDesk(ctx, state, t) {
  rect(ctx, 356, 500, 410, 18, WOOD);                               // desktop
  rect(ctx, 368, 518, 30, 86, WOOD_DARK); rect(ctx, 724, 518, 30, 86, WOOD_DARK);
  rect(ctx, 366, 506, 222, 84, WOOD_DARK);                          // drawer bank
  const open = state.flags.drawerOpen;
  rect(ctx, 374, 514 + (open ? 16 : 0), 202, 66, open ? '#170f06' : WOOD);
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.strokeRect(374, 514 + (open ? 16 : 0), 202, 66);
  circle(ctx, 475, 547 + (open ? 16 : 0), 8, open ? '#5a4322' : BRASS);
  if (!open) { circle(ctx, 475, 532, 5, '#17110a'); rect(ctx, 472, 532, 6, 10, '#17110a'); }
  ctx.fillStyle = BONE; ctx.font = '12px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(open ? 'DRAWER · OPEN' : 'DRAWER · LOCK 2', 475, 606);
  // the letter, dated 1893 — clue two, lying where anyone can read it
  ctx.save(); ctx.translate(508, 474); ctx.rotate(-0.06);
  rect(ctx, -56, -30, 112, 58, BONE);
  ctx.fillStyle = '#5a4322'; ctx.font = 'italic 13px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('My dearest —', -46, -12); ctx.fillText(`winter, ${state.night?.year || '1893'}`, -46, 6);
  line(ctx, -46, 16, 34, 16, 'rgba(90,67,34,.5)', 2); line(ctx, -46, 24, 18, 24, 'rgba(90,67,34,.4)', 2);
  ctx.restore();
  // brass globe
  circle(ctx, 640, 452, 40, '#2c5a63');
  ctx.strokeStyle = 'rgba(242,227,194,.5)'; ctx.lineWidth = 1.5;
  [0, 1, 2].forEach(i => { ctx.beginPath(); ctx.ellipse(640, 452, 40 - i * 14, 40, 0, 0, Math.PI * 2); ctx.stroke(); });
  ctx.beginPath(); ctx.ellipse(640, 452, 40, 14, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(640, 452, 44, 0.4, 2.6); ctx.stroke();
  line(ctx, 640, 492, 640, 506, WOOD_DARK, 7);
  // stacked books + teacup, the horologist's habits
  rect(ctx, 396, 478, 62, 12, BURGUNDY); rect(ctx, 402, 466, 52, 12, '#1f4d4a');
  circle(ctx, 686, 492, 11, BONE); rect(ctx, 672, 496, 28, 4, BRASS);
}

function drawCandle(ctx, state, t) {
  const frac = Math.max(0, state.waxSeconds / (state.waxStartSeconds || WAX_START_SECONDS));
  const h = 12 + frac * 98, x = 727, baseY = 520;
  const halfW = state.night.rule.id === 'thick' ? 18 : 14;          // thick wax looks thick
  rect(ctx, x - 22, baseY, 44, 8, BRASS);                           // brass dish
  rect(ctx, x - halfW, baseY - h, halfW * 2, h, '#f5e7c8');         // wax column shrinks
  if (state.night.rule.id === 'thick') rect(ctx, x + halfW - 4, baseY - h, 4, h * 0.55, '#e8d5ae');
  for (let i = 1; i <= 3; i++) {                                    // hour marks on the wax
    const my = baseY - (h * i) / 4;
    line(ctx, x - halfW, my, x - halfW + 7, my, 'rgba(140,90,40,.7)', 2);
  }
  if (state.phase !== 'dark') {
    const flicker = Math.sin(t / 90) * 2 + Math.sin(t / 37) * 1.4;
    // The room's light IS the timer: as wax dies, candlelight shrinks with it.
    glow(ctx, x, baseY - h - 16, 190 + frac * 300, 'rgba(255,170,70,A)', String(0.22 + frac * 0.34));
    const lean = state.night.rule.id === 'draft' ? 7 + Math.sin(t / 160) * 3 : 0; // draft bends the flame
    ctx.fillStyle = '#ffdf9e'; ctx.beginPath();
    ctx.ellipse(x + lean + flicker * 0.4, baseY - h - 19, 9, 20 + flicker, lean * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6dd'; ctx.beginPath();
    ctx.ellipse(x + lean * 0.7 + flicker * 0.4, baseY - h - 12, 4.4, 11, lean * 0.03, 0, Math.PI * 2); ctx.fill();
    if (state.night.rule.id === 'draft') {                          // visible draft streaks
      ctx.strokeStyle = 'rgba(190,220,240,.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const sx = ((i * 211 + t / 3) % 1400) - 60, sy = 120 + (i * 67) % 380;
        line(ctx, sx, sy, sx + 46, sy + 9, 'rgba(190,220,240,.30)', 2);
      }
    }
    if (state.night.rule.id === 'listening') {                      // the house, listening: rings
      ctx.strokeStyle = 'rgba(255,205,130,.28)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const r = 40 + ((t / 14 + i * 46) % 138);
        ctx.beginPath(); ctx.arc(x, baseY - h - 14, r, 0, Math.PI * 2); ctx.stroke();
      }
    }
  } else {
    line(ctx, x, baseY - h, x + 3, baseY - h - 12, '#333', 2);      // dead wick, a thread of smoke
    ctx.strokeStyle = 'rgba(200,200,200,.4)'; ctx.beginPath();
    ctx.moveTo(x + 3, baseY - h - 12); ctx.quadraticCurveTo(x - 8, baseY - h - 44, x + 6, baseY - h - 74); ctx.stroke();
  }
}

function drawPlantAndCoat(ctx) {
  ctx.fillStyle = '#8a4a2a'; ctx.beginPath();
  ctx.moveTo(282, 560); ctx.lineTo(326, 560); ctx.lineTo(318, 612); ctx.lineTo(290, 612); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.34;
    line(ctx, 304, 562, 304 + Math.cos(a) * 62, 562 + Math.sin(a) * 66, i % 2 ? '#2e6b4f' : '#3d8563', 5);
  }
  line(ctx, 940, 308, 940, 584, WOOD_DARK, 8);                       // coat stand
  line(ctx, 940, 330, 912, 306, WOOD_DARK, 6); line(ctx, 940, 330, 968, 306, WOOD_DARK, 6);
  ctx.fillStyle = BURGUNDY; ctx.beginPath();                        // her scarf, still waiting
  ctx.moveTo(958, 312); ctx.quadraticCurveTo(986, 400, 962, 486);
  ctx.quadraticCurveTo(946, 400, 950, 318); ctx.closePath(); ctx.fill();
  line(ctx, 916, 584, 964, 584, WOOD_DARK, 7);
}

function drawDoorAndKeypad(ctx, state, t) {
  const open = state.flags.doorOpen;
  rect(ctx, 982, 76, 184, 512, WOOD_DARK);
  if (open) {
    const dawn = ctx.createLinearGradient(0, 84, 0, 584);
    dawn.addColorStop(0, '#ffd9a0'); dawn.addColorStop(1, '#c97a4a');
    rect(ctx, 994, 88, 160, 496, dawn);
    glow(ctx, 1074, 330, 260, 'rgba(255,205,130,A)', '0.5');
    ctx.fillStyle = '#5a3220'; ctx.font = 'italic 19px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('morning', 1074, 320);
    rect(ctx, 1140, 88, 14, 496, WOOD);                             // swung door edge
  } else {
    rect(ctx, 994, 88, 160, 496, '#3a2812');
    [112, 262, 412].forEach(y => {
      ctx.strokeStyle = 'rgba(201,151,63,.5)'; ctx.lineWidth = 3; ctx.strokeRect(1014, y, 120, 128);
    });
    circle(ctx, 1128, 348, 11, BRASS);                              // knob
    circle(ctx, 1128, 392, 9, '#17110a'); rect(ctx, 1124, 392, 8, 16, '#17110a'); // keyhole
    ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(1128, 392, 13, 0, Math.PI * 2); ctx.stroke();
  }
  // keypad beside the door — lock 3, its lamp tells the story
  rect(ctx, 1170, 246, 76, 130, '#10161c');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.strokeRect(1170, 246, 76, 130);
  rect(ctx, 1180, 258, 56, 26, state.flags.keypadSolved ? '#1d4d2e' : '#2c1414');
  ctx.fillStyle = state.flags.keypadSolved ? '#8fe3a8' : '#ff8a76';
  ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(state.flags.keypadSolved ? 'OPEN' : 'LOCK 3', 1208, 276);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    circle(ctx, 1190 + c * 18, 302 + r * 17, 6, 'rgba(242,227,194,.75)');
  if (!state.flags.keypadSolved && Math.sin(t / 400) > 0.6) circle(ctx, 1234, 258, 4, '#ff6b57');
}

function drawHover(ctx, hotspot) {
  if (!hotspot) return;
  ctx.strokeStyle = 'rgba(255,180,84,.95)'; ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(255,180,84,.8)'; ctx.shadowBlur = 16;
  ctx.strokeRect(hotspot.x, hotspot.y, hotspot.w, hotspot.h);
  ctx.shadowBlur = 0;
  ctx.font = '17px Georgia';
  const label = hotspot.label, w = ctx.measureText(label).width + 26;
  const lx = Math.min(Math.max(hotspot.x + hotspot.w / 2 - w / 2, 8), 1280 - w - 8);
  const ly = hotspot.y > 60 ? hotspot.y - 40 : hotspot.y + hotspot.h + 8;
  rect(ctx, lx, ly, w, 30, 'rgba(9,20,28,.92)');
  ctx.strokeStyle = 'rgba(255,180,84,.7)'; ctx.lineWidth = 1; ctx.strokeRect(lx, ly, w, 30);
  ctx.fillStyle = BONE; ctx.textAlign = 'center'; ctx.fillText(label, lx + w / 2, ly + 20);
}

export function drawRoom(ctx, state, hovered, timeMs) {
  drawWallsAndFloor(ctx, state);
  drawWindow(ctx, timeMs);
  drawPainting(ctx, state);
  drawBookshelf(ctx, state);
  drawGrandfatherClock(ctx, state, timeMs);
  drawCabinet(ctx, state);
  drawDesk(ctx, state, timeMs);
  drawPlantAndCoat(ctx);
  drawDoorAndKeypad(ctx, state, timeMs);
  drawCandle(ctx, state, timeMs);
  drawCinematicDepth(ctx, state, timeMs);
  drawDustAndVignette(ctx, state, timeMs);
  // consistent brass lock badges, readable at contact-sheet size
  [[190, 372, state.flags.cabinetOpen ? 'LOCK 1 · OPEN ✓' : 'LOCK 1 · DIAL', state.flags.cabinetOpen],
   [475, 498, state.flags.drawerOpen ? 'LOCK 2 · OPEN ✓' : 'LOCK 2 · DRAWER', state.flags.drawerOpen]
  ].forEach(([bx, by, label, open]) => {
    ctx.font = 'bold 13px Georgia';
    const w = ctx.measureText(label).width + 20;
    rect(ctx, bx - w / 2, by - 11, w, 22, open ? 'rgba(24,52,34,.94)' : 'rgba(42,28,12,.92)');
    ctx.strokeStyle = open ? '#8fe3a8' : BRASS; ctx.lineWidth = 1.5; ctx.strokeRect(bx - w / 2, by - 11, w, 22);
    ctx.fillStyle = open ? '#8fe3a8' : AMBER; ctx.textAlign = 'center'; ctx.fillText(label, bx, by + 5);
  });
  // memory pips under the night plaque: her six memories, found or still waiting
  ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'left'; ctx.fillStyle = BONE;
  ctx.fillText('MEMORIES', 24, 66);
  for (let i = 0; i < 6; i++) {
    circle(ctx, 108 + i * 20, 62, 6, i < state.memories.length ? AMBER : 'rgba(242,227,194,.18)');
    ctx.strokeStyle = BRASS; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(108 + i * 20, 62, 6, 0, Math.PI * 2); ctx.stroke();
  }
  // dawn plaque under the memories: the endgame choice, priced all night —
  // memories are free now, forty seconds apiece at dawn; an hour banks forward
  ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'left';
  const dawnPlaque = 'DAWN: RUN · GATHER 40s/MEMORY · BANK 60s';
  const dpw = ctx.measureText(dawnPlaque).width + 20;
  rect(ctx, 24, 78, dpw, 24, 'rgba(42,28,12,.92)');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 1.5; ctx.strokeRect(24, 78, dpw, 24);
  ctx.fillStyle = AMBER; ctx.fillText(dawnPlaque, 34, 94);
  // first-thirty-seconds beacon: the painting breathes until first examined
  if (state.phase === 'playing' && !state.flags.paintingSeen) {
    const pulse = 0.35 + Math.sin(timeMs / 420) * 0.25;
    ctx.strokeStyle = `rgba(255,180,84,${pulse})`; ctx.lineWidth = 3;
    ctx.strokeRect(314, 62, 260, 236);
  }
  // winding badge over the clock: both chains, and the ticking tax, in every frame
  const f = state.flags;
  const winding = f.clockWound ? 'GEAR ✓ · WEIGHT ✓ · TICKING — WAX BURNS FASTER'
    : `GEAR ${f.gearSeated ? '✓' : '—'} · WEIGHT ${f.weightHung ? '✓' : '—'} · BELLS ${f.bellsRung ? '✓' : `${state.bellProgress.length}/3`}`;
  ctx.font = 'bold 12px Georgia';
  const ww = ctx.measureText(winding).width + 20;
  rect(ctx, 650 - ww / 2, 14, ww, 26, f.clockWound ? 'rgba(66,32,12,.94)' : 'rgba(42,28,12,.92)');
  ctx.strokeStyle = f.clockWound ? '#ff8a76' : BRASS; ctx.lineWidth = 1.5;
  ctx.strokeRect(650 - ww / 2, 14, ww, 26);
  ctx.fillStyle = f.clockWound ? '#ffb59d' : AMBER; ctx.textAlign = 'center';
  ctx.fillText(winding, 650, 31);
  // night + house-rule plaque: the second system, readable in the hero frame
  ctx.font = 'bold 14px Georgia';
  const plaque = `NIGHT ${state.night.index + 1} / 6,912 · ${state.night.rule.name.toUpperCase()}`;
  const pw = ctx.measureText(plaque).width + 24;
  rect(ctx, 24, 14, pw, 30, 'rgba(42,28,12,.92)');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 1.5; ctx.strokeRect(24, 14, pw, 30);
  ctx.fillStyle = AMBER; ctx.textAlign = 'center'; ctx.fillText(plaque, 24 + pw / 2, 34);
  rect(ctx, 876, 24, 182, 38, '#2a1c0c');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.strokeRect(876, 24, 182, 38);
  ctx.fillStyle = AMBER; ctx.font = 'bold 21px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('W I C K H O U R', 967, 50);
  drawHover(ctx, hovered);
  if (state.phase === 'dark') rect(ctx, 0, 0, 1280, 656, 'rgba(2,6,10,.72)');
}
export { HOTSPOTS };
