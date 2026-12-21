// lighting.js — the second clock: moonlight shaft, candle cone and vignette
// all shrink with the wax, so the room itself is the timer you can see.
import { WAX_START_SECONDS } from './state.js';

function circle(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }

export function drawCinematicDepth(ctx, state, t) {
  // Moonlight falls as a visible shaft; candlelight answers it from the desk.
  // Two light sources, one room: the poster reads at contact-sheet size.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const shaft = ctx.createLinearGradient(120, 60, 520, 620);
  shaft.addColorStop(0, 'rgba(150,200,240,.20)'); shaft.addColorStop(1, 'rgba(150,200,240,0)');
  ctx.fillStyle = shaft; ctx.beginPath();
  ctx.moveTo(70, 76); ctx.lineTo(248, 76); ctx.lineTo(560, 648); ctx.lineTo(210, 648);
  ctx.closePath(); ctx.fill();
  const frac = Math.max(0, state.waxSeconds / (state.waxStartSeconds || WAX_START_SECONDS));
  if (state.phase !== 'dark') {
    const cone = ctx.createRadialGradient(727, 452, 10, 727, 452, 210 + frac * 260);
    cone.addColorStop(0, `rgba(255,190,95,${0.30 + frac * 0.22})`);
    cone.addColorStop(0.55, 'rgba(255,160,70,.10)'); cone.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = cone; ctx.fillRect(180, 40, 1100, 616);
    // warm floor reflection under the candle, shrinking with the wax
    ctx.fillStyle = `rgba(255,180,84,${0.10 + frac * 0.10})`;
    ctx.beginPath(); ctx.ellipse(727, 612, 90 + frac * 130, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (state.flags.doorOpen) {                       // dawn spills across the floorboards
    const dawn = ctx.createLinearGradient(1150, 300, 620, 656);
    dawn.addColorStop(0, 'rgba(255,215,150,.34)'); dawn.addColorStop(1, 'rgba(255,215,150,0)');
    ctx.fillStyle = dawn; ctx.beginPath();
    ctx.moveTo(994, 120); ctx.lineTo(1154, 120); ctx.lineTo(900, 656); ctx.lineTo(560, 656);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // contact shadows ground every piece of furniture (no floating vector look)
  ctx.fillStyle = 'rgba(0,0,0,.42)';
  [[190, 610, 150], [475, 612, 230], [824, 496, 78], [1074, 596, 120]].forEach(([x, y, w]) => {
    ctx.beginPath(); ctx.ellipse(x, y, w, 13, 0, 0, Math.PI * 2); ctx.fill();
  });
  // deterministic film grain: same speckle every frame, no randomness
  ctx.fillStyle = 'rgba(255,235,200,.05)';
  for (let i = 0; i < 260; i++) {
    const gx = (i * 389 + 71) % 1280, gy = (i * 271 + 37) % 656;
    ctx.fillRect(gx, gy, 1.6, 1.6);
  }
}

export function drawDustAndVignette(ctx, state, t) {
  for (let i = 0; i < 60; i++) {                                    // dust motes in candlelight
    const x = (i * 173 + t / 60 * (1 + (i % 3))) % 1280;
    const y = 60 + ((i * 97 + t / 90) % 520);
    circle(ctx, x, y, 1.4, 'rgba(255,220,170,.20)');
  }
  const frac = Math.max(0, state.waxSeconds / (state.waxStartSeconds || WAX_START_SECONDS));
  const v = ctx.createRadialGradient(640, 320, 180 + frac * 190, 640, 330, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${0.78 - frac * 0.3})`);
  rect(ctx, 0, 0, 1280, 656, v);
}

