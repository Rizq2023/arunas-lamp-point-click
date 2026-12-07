// Input: mouse + keyboard, mapped from screen pixels to the 1280x720 playfield.
// Clicking walks Aruna to the spot; clicking a glowing hotspot walks her there
// and then uses it. The keyboard plays the whole game too.

import { INVENTORY, VIEW } from './config.js';
import { hotspotAt } from './world.js';

/** Convert a client point to logical playfield coordinates. */
function toLogical(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * VIEW.width,
    y: ((clientY - r.top) / r.height) * VIEW.height,
  };
}

/** Which inventory slot (0-5) sits under a logical point, or -1. */
function slotAt(x, y) {
  const slot = 62;
  const gap = 10;
  const x0 = 24;
  const y0 = INVENTORY.y + 11;
  if (y < y0 || y > y0 + slot) return -1;
  for (let i = 0; i < 6; i += 1) {
    const sx = x0 + i * (slot + gap);
    if (x >= sx && x <= sx + slot) return i;
  }
  return -1;
}

/**
 * Wire the canvas and keys to the game. `api` is the controller main.js hands
 * over: begin, restart, togglePause, toggleMute, advanceDialogue, selectItem,
 * walkTo, useHotspotAt.
 */
export function attachInput(canvas, g, api) {
  function updateHover(clientX, clientY) {
    const p = toLogical(canvas, clientX, clientY);
    g.mouse.x = p.x;
    g.mouse.y = p.y;
    g.mouse.inside = true;
    if (g.phase !== 'play' || p.y > 556) {
      g.hover = null;
      return;
    }
    g.hover = hotspotAt(g, p.x, p.y);
  }

  canvas.addEventListener('mousemove', (e) => updateHover(e.clientX, e.clientY));
  canvas.addEventListener('mouseleave', () => {
    g.mouse.inside = false;
    g.hover = null;
  });

  canvas.addEventListener('click', (e) => {
    const p = toLogical(canvas, e.clientX, e.clientY);
    g.audio.startAmbience();
    if (g.phase === 'title') {
      api.begin();
      return;
    }
    if (g.phase === 'won' || g.phase === 'lost') return;
    if (g.phase === 'paused') {
      api.togglePause();
      return;
    }
    // A dialogue line is showing: advance it instead of walking.
    if (g.dialogue) {
      api.advanceDialogue();
      return;
    }
    // Inventory strip: pick up / put down an item.
    if (p.y >= INVENTORY.y) {
      const slot = slotAt(p.x, p.y);
      if (slot >= 0) api.selectItem(slot);
      return;
    }
    // Scene: a hotspot, or open ground to walk to.
    if (p.y <= 556) {
      const h = hotspotAt(g, p.x, p.y);
      if (h) api.useHotspotAt(h);
      else api.walkTo(p.x);
    }
  });

  const held = new Set();

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (g.phase === 'title' && (k === 'Enter' || k === ' ')) {
      e.preventDefault();
      api.begin();
      return;
    }
    if ((g.phase === 'won' || g.phase === 'lost') && (k === 'r' || k === 'R')) {
      api.restart();
      return;
    }
    if (k === 'Escape') {
      if (g.phase === 'play' || g.phase === 'paused') api.togglePause();
      return;
    }
    if (k === 'm' || k === 'M') {
      api.toggleMute();
      return;
    }
    if (g.phase !== 'play') return;
    if (k === ' ' || k === 'Enter') {
      e.preventDefault();
      if (g.dialogue) api.advanceDialogue();
      else if (g.hover) api.useHotspotAt(g.hover);
      return;
    }
    if (k === 'Tab') {
      e.preventDefault();
      api.cycleHotspot();
      return;
    }
    if (k >= '1' && k <= '6') {
      api.selectItem(Number(k) - 1);
      return;
    }
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') held.add('left');
    if (k === 'ArrowRight' || k === 'd' || k === 'D') held.add('right');
    if (k === 'ArrowUp' || k === 'w' || k === 'W') held.add('up');
    if (k === 'ArrowDown' || k === 's' || k === 'S') held.add('down');
    if (held.size > 0) {
      e.preventDefault();
      api.keysHeld(held);
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') held.delete('left');
    if (k === 'ArrowRight' || k === 'd' || k === 'D') held.delete('right');
    if (k === 'ArrowUp' || k === 'w' || k === 'W') held.delete('up');
    if (k === 'ArrowDown' || k === 's' || k === 'S') held.delete('down');
    api.keysHeld(held);
  });

  return held;
}
