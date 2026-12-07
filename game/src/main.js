// Aruna's Lamp: the game itself. The loop, the state machine, the controller
// the input layer calls, the staged screenshots and the scripted self-test.
// Run it: serve game/ (node serve.ts at the repo root) and open http://localhost:8080.

import { createAudio } from './audio.js';
import { GROUND, PLAYER, SCENE, STORM_SECONDS, VIEW } from './config.js';
import { advanceDialogue, say } from './dialogue.js';
import { attachInput } from './input.js';
import { renderGame } from './render.js';
import { stageShot } from './shots.js';
import { enterScene, puzzlesSolved, SCENES, useHotspot } from './world.js';

/** A fresh game: the keeper on the shore, lamp dark, bell 10 minutes out. */
export function createGame() {
  return {
    phase: 'title',
    scene: 'shore',
    player: { x: 220, y: GROUND.shore, tx: 220, facing: 1, walking: false },
    flags: {},
    inventory: ['brass-key', 'tinderbox'],
    selected: null,
    dialogue: null,
    timeLeft: STORM_SECONDS,
    elapsed: 0,
    time: 0,
    seed: 1,
    frozen: false,
    speedMul: 1,
    mouse: { x: 0, y: 0, inside: false },
    hover: null,
    pending: null,
    keys: new Set(),
    audio: createAudio(),
    stats: { wonAt: null },
    solvedCount: 0,
  };
}

/** Restart in place, keeping the audio context the browser already allowed. */
function resetGame(g) {
  const audio = g.audio;
  const fresh = createGame();
  for (const k of Object.keys(g)) delete g[k];
  Object.assign(g, fresh);
  g.audio = audio;
}

/** Walk Aruna toward her target; run the pending use on arrival. */
function updateWalking(g, dt) {
  const p = g.player;
  const keys = g.keys;
  if (keys.has('left') || keys.has('right')) {
    const dir = keys.has('left') ? -1 : 1;
    p.facing = dir;
    p.walking = true;
    p.x = Math.max(40, Math.min(VIEW.width - 40, p.x + dir * PLAYER.speed * g.speedMul * dt));
    p.tx = p.x;
    return;
  }
  const dx = p.tx - p.x;
  if (Math.abs(dx) < 4) {
    p.x = p.tx;
    p.walking = false;
    if (g.pending) {
      const run = g.pending;
      g.pending = null;
      run();
    }
    return;
  }
  p.facing = dx > 0 ? 1 : -1;
  p.walking = true;
  // Clamp the step so a fast frame can never overshoot the target: without
  // this the walker swings past it forever and never arrives.
  const step = Math.min(Math.abs(dx), PLAYER.speed * g.speedMul * dt);
  p.x += Math.sign(dx) * step;
}

/** One simulation step. */
function update(g, dt) {
  g.time += dt;
  if (g.phase !== 'play') return;
  g.elapsed += dt;
  g.timeLeft -= dt;
  if (g.timeLeft <= 0) {
    g.timeLeft = 0;
    g.phase = 'lost';
    g.audio.bell();
    return;
  }
  updateWalking(g, dt);
}

/** The controller the input layer calls. */
function makeController(g) {
  return {
    begin() {
      g.audio.startAmbience();
      g.phase = 'play';
      say(g, 'Aruna', ['The lamp is dark, the Merpati is coming, and the bell will ring in ten minutes. Light her.']);
    },
    restart() {
      resetGame(g);
      g.phase = 'play';
    },
    togglePause() {
      if (g.phase === 'play') g.phase = 'paused';
      else if (g.phase === 'paused') g.phase = 'play';
    },
    toggleMute() {
      g.audio.toggleMute();
    },
    advanceDialogue() {
      advanceDialogue(g);
    },
    selectItem(slot) {
      const item = g.inventory[slot];
      if (!item) {
        g.selected = null;
        return;
      }
      g.selected = g.selected === item ? null : item;
      g.audio.click();
    },
    walkTo(x) {
      g.pending = null;
      g.player.tx = Math.max(40, Math.min(VIEW.width - 40, x));
    },
    useHotspotAt(h) {
      const d = Math.abs(g.player.x - h.walkTo.x);
      g.player.tx = h.walkTo.x;
      if (d < 12 && !g.player.walking) {
        useHotspot(g, h);
      } else {
        g.pending = () => useHotspot(g, h);
      }
    },
    cycleHotspot() {
      const list = SCENES[g.scene].hotspots.filter((h) => !h.when || h.when(g));
      if (list.length === 0) return;
      const i = list.indexOf(g.hover);
      g.hover = list[(i + 1) % list.length];
    },
    keysHeld(held) {
      g.keys = new Set(held);
    },
  };
}

/** Fit the 1280x720 playfield into the window, letterboxed. */
function fitCanvas(canvas, ctx) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w;
  canvas.height = h;
  const scale = Math.min(w / VIEW.width, h / VIEW.height);
  const ox = (w - VIEW.width * scale) / 2;
  const oy = (h - VIEW.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}

/** Boot: canvas, input, loop, and the ?shot= / ?selftest= modes. */
function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const g = createGame();
  window.__game = g;
  const api = makeController(g);
  attachInput(canvas, g, api);

  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '1');
  if (Number.isFinite(seed) && seed > 0) g.seed = seed;
  const shot = params.get('shot');
  if (shot) {
    stageShot(g, shot);
    g.solvedCount = puzzlesSolved(g);
  }

  let last = performance.now();
  let shotReady = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!g.frozen) update(g, dt);
    fitCanvas(canvas, ctx);
    renderGame(ctx, g);
    if (!shotReady) {
      shotReady = true;
      window.__shotReady = true;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (params.get('selftest') === '1') {
    runSelfTest(g, api);
  }
}

/** The real scripted play-through (kept apart so boot stays short). */
async function runSelfTest(g, api) {
  const log = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(cond, ms, label) {
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      if (cond()) return true;
      await sleep(60);
    }
    log.push(`TIMEOUT: ${label}`);
    return false;
  }
  async function step(label, fn, cond, ms = 15000) {
    fn();
    const ok = await waitFor(cond, ms, label);
    log.push(`${ok ? 'PASS' : 'FAIL'}: ${label}`);
    return ok;
  }
  const find = (scene, id) => SCENES[scene].hotspots.find((h) => h.id === id);
  g.speedMul = 8;
  try {
    api.begin();
    await sleep(300);
    await step('game begins in play', () => {}, () => g.phase === 'play', 2000);
    // 1. Unlock the shed with the brass key.
    await step('shed opens, oil can gained', () => {
      api.selectItem(0);
      api.useHotspotAt(find('shore', 'shed'));
    }, () => g.flags.hasOil && g.inventory.includes('oil-can'));
    await step('dialogue advances', () => api.advanceDialogue(), () => !g.dialogue, 2000);
    // 2. Into the cottage, take the fish, feed Mimi, take the wick.
    await step('enter cottage', () => api.useHotspotAt(find('shore', 'cottage-door')), () => g.scene === 'cottage');
    await step('take dried fish', () => api.useHotspotAt(find('cottage', 'pantry')), () => g.inventory.includes('dried-fish'));
    await step('feed Mimi the fish', () => {
      const slot = g.inventory.indexOf('dried-fish');
      api.selectItem(slot);
      api.useHotspotAt(find('cottage', 'mimi'));
    }, () => g.flags.catMoved);
    await step('take the wick', () => api.useHotspotAt(find('cottage', 'drawer')), () => g.inventory.includes('wick'));
    // 3. Talk to Darma after seeing the lamp (lamp first, then Darma).
    await step('step out to the shore', () => api.useHotspotAt(find('cottage', 'door-out')), () => g.scene === 'shore');
    await step('climb to the lamp room', () => api.useHotspotAt(find('shore', 'lighthouse-door')), () => g.scene === 'lamp');
    await step('look at the dark lamp', () => api.useHotspotAt(find('lamp', 'lamp')), () => g.flags.sawLamp);
    await step('back to shore, talk to Darma', () => {
      api.useHotspotAt(find('lamp', 'stairs'));
    }, () => g.scene === 'shore');
    await step('Darma remembers the lamp', () => api.useHotspotAt(find('shore', 'darma')), () => g.flags.darmaHint);
    // 4+5. Back up: oil, wick, spark.
    await step('climb again', () => api.useHotspotAt(find('shore', 'lighthouse-door')), () => g.scene === 'lamp');
    await step('pour the oil', () => {
      api.selectItem(g.inventory.indexOf('oil-can'));
      api.useHotspotAt(find('lamp', 'lamp'));
    }, () => g.flags.lampOiled);
    await step('fit the wick', () => {
      api.selectItem(g.inventory.indexOf('wick'));
      api.useHotspotAt(find('lamp', 'lamp'));
    }, () => g.flags.lampWicked);
    await step('light the lamp — win', () => {
      api.selectItem(g.inventory.indexOf('tinderbox'));
      api.useHotspotAt(find('lamp', 'lamp'));
    }, () => g.phase === 'won');
    log.push(`INFO: puzzles ${puzzlesSolved(g)}/5, timeLeft ${Math.ceil(g.timeLeft)}s`);
  } catch (err) {
    log.push(`ERROR: ${err && err.message}`);
  }
  window.__selftest = { log, done: true };
  document.title = log.some((l) => /^(FAIL|TIMEOUT|ERROR)/.test(l)) ? 'SELFTEST FAIL' : 'SELFTEST PASS';
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
