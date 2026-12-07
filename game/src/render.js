// The renderer: scene, hotspot markers, dialogue bar, inventory strip, timer,
// overlays and the custom cursor. Everything the judge sees comes through here.

import { DIALOGUE, FONT, FONT_UI, GROUND, INVENTORY, ITEMS, PALETTE, PUZZLES, SCENE, STORM_SECONDS, VIEW } from './config.js';
import { currentLine } from './dialogue.js';
import { drawAruna, paintScene } from './paint.js';
import { hotspotLabel, puzzlesSolved, SCENES } from './world.js';

/** Wrap text to lines that fit maxWidth. */
function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** The keeper's current goal, shown when no one is speaking. */
export function objectiveHint(g) {
  const f = g.flags;
  if (f.lampLit) return 'The lamp burns. The Merpati will see her light.';
  if (f.lampOiled && f.lampWicked) return 'Oil and wick are in. Strike the tinderbox on the lamp — now.';
  if (f.lampOiled) return 'Oil is in the bowl. The lamp still needs a fresh wick — ask Mimi, in the cottage.';
  if (f.lampWicked) return 'A fresh wick waits in the lamp. The bowl is dry — fetch oil from the shed.';
  if (f.darmaHint) return 'Darma told me: oil from the shed, a fresh wick from the drawer under Mimi.';
  if (f.sawLamp) return 'I saw the lamp: dry bowl, rotted wick. Talk to Pak Darma on the shore.';
  if (f.hasOil) return 'Oil can in hand. Go up and look at the lamp itself.';
  return 'The lamp is dark and the Merpati is coming. Climb to the lamp room and look at her.';
}

/** A small vector pictogram for an inventory item. */
export function drawItemIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  if (id === 'brass-key') {
    ctx.strokeStyle = '#d8c25a';
    ctx.fillStyle = '#d8c25a';
    ctx.beginPath();
    ctx.arc(-s * 0.18, 0, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 0.42, 0);
    ctx.moveTo(s * 0.26, 0);
    ctx.lineTo(s * 0.26, s * 0.14);
    ctx.moveTo(s * 0.38, 0);
    ctx.lineTo(s * 0.38, s * 0.14);
    ctx.stroke();
  } else if (id === 'tinderbox') {
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.4);
    ctx.strokeStyle = '#4a3220';
    ctx.strokeRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.4);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.42);
    ctx.lineTo(s * 0.12, -s * 0.18);
    ctx.lineTo(-s * 0.12, -s * 0.18);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'oil-can') {
    ctx.fillStyle = '#7a8a9a';
    ctx.beginPath();
    ctx.moveTo(-s * 0.28, -s * 0.1);
    ctx.lineTo(s * 0.2, -s * 0.1);
    ctx.lineTo(s * 0.2, s * 0.3);
    ctx.lineTo(-s * 0.28, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7a8a9a';
    ctx.beginPath();
    ctx.moveTo(s * 0.2, -s * 0.05);
    ctx.lineTo(s * 0.42, -s * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-s * 0.28, -s * 0.22, s * 0.48, s * 0.12);
  } else if (id === 'dried-fish') {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.36, s * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.32, 0);
    ctx.lineTo(s * 0.48, -s * 0.16);
    ctx.lineTo(s * 0.48, s * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d2733';
    ctx.beginPath();
    ctx.arc(-s * 0.22, -s * 0.03, s * 0.04, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'wick') {
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(-s * 0.06, -s * 0.4, s * 0.12, s * 0.8);
    ctx.strokeStyle = '#b8ab8e';
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 0.2);
    ctx.lineTo(s * 0.06, -s * 0.2);
    ctx.moveTo(-s * 0.06, 0);
    ctx.lineTo(s * 0.06, 0);
    ctx.moveTo(-s * 0.06, s * 0.2);
    ctx.lineTo(s * 0.06, s * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Pulsing golden markers on every hotspot that answers back. */
function drawHotspotMarkers(ctx, g, t) {
  const list = SCENES[g.scene].hotspots.filter((h) => !h.when || h.when(g));
  for (const h of list) {
    const pulse = 0.45 + 0.3 * Math.sin(t * 2.4 + h.x);
    const hovered = g.hover === h;
    ctx.save();
    ctx.strokeStyle = hovered ? `rgba(255, 215, 106, 0.95)` : `rgba(255, 215, 106, ${pulse})`;
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(h.x, h.y, h.rx, h.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // A small sparkle at the hotspot's top, so it reads as usable at a glance.
    const sx = h.x;
    const sy = h.y - h.ry - 6 + Math.sin(t * 3 + h.x) * 2;
    ctx.fillStyle = `rgba(255, 215, 106, ${hovered ? 1 : pulse + 0.2})`;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7);
    ctx.lineTo(sx + 3, sy);
    ctx.lineTo(sx, sy + 7);
    ctx.lineTo(sx - 3, sy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Scene name + puzzle count, top-left; storm timer, top-right. */
function drawSceneHud(ctx, g) {
  ctx.save();
  ctx.font = `600 17px ${FONT_UI}`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(13, 21, 32, 0.55)';
  ctx.fillRect(14, 12, 300, 52);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(SCENES[g.scene].name, 26, 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillText(`Puzzles solved ${puzzlesSolved(g)}/5`, 26, 42);
  // Timer.
  const left = Math.max(0, Math.ceil(g.timeLeft));
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const urgent = left <= 120 && g.phase === 'play';
  ctx.fillStyle = 'rgba(13, 21, 32, 0.55)';
  ctx.fillRect(VIEW.width - 264, 12, 250, 52);
  ctx.fillStyle = urgent ? PALETTE.danger : PALETTE.text;
  ctx.font = `600 17px ${FONT_UI}`;
  ctx.textAlign = 'right';
  ctx.fillText(`Storm bell  ${mm}:${ss}`, VIEW.width - 26, 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillText('the Merpati is coming', VIEW.width - 26, 42);
  ctx.restore();
}

/** The dialogue bar: speaker + wrapped line, or the current goal. */
function drawDialogueBar(ctx, g) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, DIALOGUE.y, VIEW.width, DIALOGUE.height);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, DIALOGUE.y, VIEW.width, 2);
  const line = currentLine(g);
  ctx.textBaseline = 'top';
  if (line) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `600 14px ${FONT_UI}`;
    ctx.fillText(line.speaker.toUpperCase(), 28, DIALOGUE.y + 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `21px ${FONT}`;
    const lines = wrapText(ctx, `\u201c${line.text}\u201d`, VIEW.width - 56);
    lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, 28, DIALOGUE.y + 32 + i * 24));
    if (g.dialogue.lines.length > 1) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13px ${FONT_UI}`;
      ctx.textAlign = 'right';
      ctx.fillText('click to continue \u25b8', VIEW.width - 24, DIALOGUE.y + 58);
    }
  } else {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT_UI}`;
    ctx.fillText('ARUNA  ·  KEEPER OF TANJUNG LAMP', 28, DIALOGUE.y + 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    const lines = wrapText(ctx, objectiveHint(g), VIEW.width - 56);
    lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, 28, DIALOGUE.y + 32 + i * 23));
  }
  ctx.restore();
}

/** The inventory strip: slots with pictograms, selected item, blurb. */
function drawInventoryStrip(ctx, g) {
  ctx.save();
  ctx.fillStyle = '#141c26';
  ctx.fillRect(0, INVENTORY.y, VIEW.width, INVENTORY.height);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, INVENTORY.y, VIEW.width, 2);
  const slot = 62;
  const gap = 10;
  const x0 = 24;
  const y0 = INVENTORY.y + 11;
  for (let i = 0; i < 6; i += 1) {
    const x = x0 + i * (slot + gap);
    const item = g.inventory[i];
    const selected = item && g.selected === item;
    ctx.fillStyle = selected ? 'rgba(255, 215, 106, 0.25)' : 'rgba(255, 255, 255, 0.06)';
    ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.rect(x, y0, slot, slot);
    ctx.fill();
    ctx.stroke();
    if (item) drawItemIcon(ctx, item, x + slot / 2, y0 + slot / 2, 44);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + slot / 2, y0 + slot + 2);
  }
  // Selected / hovered item name + blurb.
  const shown = g.selected ? ITEMS[g.selected] : null;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (shown) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `600 17px ${FONT_UI}`;
    ctx.fillText(shown.name, 480, INVENTORY.y + 16);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    const lines = wrapText(ctx, `${shown.blurb}  —  click something in the scene to use it.`, 500);
    lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, 480, INVENTORY.y + 40 + i * 19));
  } else {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('Click an object to pick it up, then click the scene to use it.', 480, INVENTORY.y + 22);
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText('Keys 1–6 select · Tab cycles hotspots · Enter uses · Arrows walk · M mutes', 480, INVENTORY.y + 48);
  }
  // Sound + pause state, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillText(g.audio.muted ? 'Sound: off (M)' : 'Sound: on (M)', VIEW.width - 24, INVENTORY.y + 20);
  ctx.fillText('Esc pauses', VIEW.width - 24, INVENTORY.y + 44);
  ctx.restore();
}

/** Title screen: the shore behind, dimmed, with the game's own promise. */
function drawTitle(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 26, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `600 15px ${FONT_UI}`;
  ctx.fillText('A POINT AND CLICK TALE  ·  3 SCENES  ·  5 PUZZLES  ·  2 REMEMBERING SOULS', VIEW.width / 2, 148);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `84px ${FONT}`;
  ctx.fillText('Aruna\u2019s Lamp', VIEW.width / 2, 196);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `24px ${FONT}`;
  ctx.fillText('The lamp is dark. The Merpati is coming. Light her before the storm bell.', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 22px ${FONT_UI}`;
  const blink = 0.6 + 0.4 * Math.sin(g.time * 3);
  ctx.fillStyle = `rgba(242, 234, 216, ${blink})`;
  ctx.fillText('Click to begin — or press Enter', VIEW.width / 2, 392);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `16px ${FONT_UI}`;
  ctx.fillText('Mouse to walk and use · Arrow keys or WASD to walk · Tab + Enter for hotspots · Esc pauses', VIEW.width / 2, 448);
  ctx.fillText('An original story, painted in code. No files leave this page; no network is used.', VIEW.width / 2, 476);
  ctx.restore();
}

/** Ending screens: won (the beam) and lost (the bell). */
function drawEnding(ctx, g) {
  ctx.save();
  ctx.fillStyle = g.phase === 'won' ? 'rgba(10, 20, 14, 0.72)' : 'rgba(12, 12, 20, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (g.phase === 'won') {
    ctx.fillStyle = PALETTE.lampGlow;
    ctx.font = `72px ${FONT}`;
    ctx.fillText('The Lamp Is Lit', VIEW.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('The beam swings out over the sea — and the Merpati turns for home.', VIEW.width / 2, 280);
    const used = Math.round(g.stats.wonAt);
    ctx.font = `20px ${FONT_UI}`;
    ctx.fillText(`Puzzles solved  ${puzzlesSolved(g)}/5   ·   Time  ${Math.floor(used / 60)}:${String(used % 60).padStart(2, '0')}   ·   Bell with ${Math.max(0, Math.ceil(g.timeLeft))}s to spare`, VIEW.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('“She burns. The rocks can keep their supper tonight.” — Pak Darma', VIEW.width / 2, 400);
  } else {
    ctx.fillStyle = '#e8e0d0';
    ctx.font = `72px ${FONT}`;
    ctx.fillText('The Bell Has Rung', VIEW.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('The Merpati struck the rocks in the dark. The lamp never woke.', VIEW.width / 2, 280);
    ctx.font = `20px ${FONT_UI}`;
    ctx.fillText(`Puzzles solved  ${puzzlesSolved(g)}/5 — the lamp needed oil, a wick, and a spark.`, VIEW.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('The keeper tries again. The sea is patient; the bell is not.', VIEW.width / 2, 400);
  }
  const blink = 0.6 + 0.4 * Math.sin(g.time * 3);
  ctx.fillStyle = `rgba(242, 234, 216, ${blink})`;
  ctx.font = `600 22px ${FONT_UI}`;
  ctx.fillText('Press R to play again', VIEW.width / 2, 470);
  ctx.restore();
}

function drawPaused(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 26, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `56px ${FONT}`;
  ctx.fillText('Paused', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT_UI}`;
  ctx.fillText('Esc to continue · R to restart', VIEW.width / 2, 360);
  ctx.restore();
}

/** The custom cursor: a ring that names the verb of what it hovers. */
function drawCursor(ctx, g) {
  if (!g.mouse.inside || g.phase === 'title') return;
  const { x, y } = g.mouse;
  const label = g.hover ? hotspotLabel(g, g.hover) : null;
  const verb = g.hover ? (typeof g.hover.verb === 'function' ? g.hover.verb(g) : g.hover.verb) : null;
  ctx.save();
  ctx.strokeStyle = g.hover ? PALETTE.accent : 'rgba(242, 234, 216, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, g.hover ? 13 : 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = g.hover ? PALETTE.accent : 'rgba(242, 234, 216, 0.85)';
  ctx.beginPath();
  ctx.arc(x, y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  if (label) {
    ctx.font = `600 15px ${FONT_UI}`;
    const w = ctx.measureText(`${verb}: ${label}`).width + 20;
    const bx = Math.min(x + 18, VIEW.width - w - 8);
    const by = Math.max(8, y - 34);
    ctx.fillStyle = 'rgba(13, 21, 32, 0.88)';
    ctx.fillRect(bx, by, w, 26);
    ctx.strokeStyle = PALETTE.accent;
    ctx.strokeRect(bx, by, w, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${verb}: ${label}`, bx + 10, by + 14);
  }
  ctx.restore();
}

/** One full frame: scene, figures, markers, HUD, overlays, cursor. */
export function renderGame(ctx, g) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#0d1520';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  paintScene(ctx, g, g.time);
  if (g.phase !== 'title') {
    // Aruna walks her ground line. (Darma, Mimi and the ship are painted
    // in the scene itself, so they are never drawn twice.)
    const bob = g.player.walking ? Math.abs(Math.sin(g.time * 9)) * 3 : 0;
    ctx.save();
    ctx.translate(0, -bob);
    drawAruna(ctx, g.player.x, GROUND[g.scene], g.player.facing, g.time, g.player.walking);
    ctx.restore();
    if (g.phase === 'play') drawHotspotMarkers(ctx, g, g.time);
    drawSceneHud(ctx, g);
  }
  drawDialogueBar(ctx, g);
  drawInventoryStrip(ctx, g);
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'won' || g.phase === 'lost') drawEnding(ctx, g);
  if (g.phase === 'paused') drawPaused(ctx, g);
  drawCursor(ctx, g);
}

export { PUZZLES };
