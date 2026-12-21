// input.js — mouse hover with a label, click to touch, keyboard to look around:
// Tab/arrows cycle the room's named things, Enter touches, digits feed the keypad,
// Esc steps back, H asks for a hint, R restarts. Feel first: answers are instant.
import { HOTSPOTS, hotspotAt } from './room.js';
import { sounds } from './audio.js';

export function attachInput(canvas, hooks) {
  let hovered = null, focusIndex = -1;

  const position = (event) => {
    const r = canvas.getBoundingClientRect();
    return { x: (event.clientX - r.left) * (canvas.width / r.width),
             y: (event.clientY - r.top) * (canvas.height / r.height) };
  };

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = position(event);
    const next = hotspotAt(x, y);
    if (next !== hovered) {
      hovered = next;
      canvas.style.cursor = hovered ? 'pointer' : 'default';
      if (hovered) sounds.hoverTick();
      hooks.onHover(hovered);
    }
  });
  canvas.addEventListener('mouseleave', () => { hovered = null; hooks.onHover(null); });
  canvas.addEventListener('click', (event) => {
    const { x, y } = position(event);
    const hit = hotspotAt(x, y);
    if (hit) hooks.onTouch(hit.id);
  });

  window.addEventListener('keydown', (event) => {
    if ((event.key === 'Tab' || event.key === 'ArrowRight' || event.key === 'ArrowLeft') && !hooks.panelOpen()) {
      event.preventDefault();
      const step = event.key === 'ArrowLeft' || event.shiftKey ? -1 : 1;
      focusIndex = (focusIndex + step + HOTSPOTS.length) % HOTSPOTS.length;
      hovered = HOTSPOTS[focusIndex];
      hooks.onHover(hovered);
    } else if (event.key === 'Enter' && hooks.panelOpen()) {
      hooks.onDigit('enter');
    } else if (event.key === 'Enter' && hovered) {
      hooks.onTouch(hovered.id);
    } else if (event.key === 'Backspace') {
      hooks.onDigit('clear');
    } else if (/^[0-9]$/.test(event.key)) {
      hooks.onDigit(event.key);
    } else if (event.key === 'Escape') {
      hooks.onEscape();
    } else if (event.key === 'q' || event.key === 'Q') {
      hooks.onCycleItem();
    } else if (event.key === 'h' || event.key === 'H') {
      hooks.onHint();
    } else if (event.key === 'r' || event.key === 'R') {
      hooks.onRestart();
    }
  });
}
