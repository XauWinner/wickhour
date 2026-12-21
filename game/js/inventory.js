// inventory.js — the bar at the foot of the room: what you have found, click to hold it.
import { ITEMS } from './room.js';
import { formatWax } from './state.js';

const MAX_SLOTS = 5; // two chains can be carried at once; five is the most ever held

export function renderInventory(state, onSelect) {
  const bar = document.getElementById('inventory-slots');
  bar.innerHTML = '';
  for (let i = 0; i < Math.min(MAX_SLOTS, state.inventory.length); i++) {
    const itemId = state.inventory[i];
    const slot = document.createElement('button');
    slot.type = 'button';
    if (itemId) {
      const item = ITEMS[itemId];
      slot.className = 'slot' + (state.selectedItem === itemId ? ' selected' : '');
      slot.title = item.blurb;
      slot.innerHTML = `<span class="icon">${item.icon}</span><span>${item.name}</span>`;
      slot.addEventListener('click', () => onSelect(itemId));
    } else {
      slot.className = 'slot empty';
      slot.innerHTML = '<span class="icon">·</span>';
      slot.disabled = true;
    }
    bar.appendChild(slot);
  }
  renderInventoryWaxOnly(state);
}

export function renderInventoryWaxOnly(state) {
  const wax = document.getElementById('wax-readout');
  wax.textContent = `🕯 ${formatWax(state.waxSeconds)}`;
  wax.classList.toggle('low', state.waxSeconds <= 120 && state.phase === 'playing');
}
