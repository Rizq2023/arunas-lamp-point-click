// The painter: every background is drawn in code, brush stroke by brush stroke,
// with a seeded generator so the same scene always paints the same picture.
// No image files, no network — the art is the code.

import { DIALOGUE, GROUND, PALETTE, SCENE, STORM_SECONDS, VIEW } from './config.js';
import { sceneRng } from './random.js';

/** A soft vertical sky gradient, dusk over a storm. */
function paintSky(ctx, storm) {
  const g = ctx.createLinearGradient(0, 0, 0, 340);
  g.addColorStop(0, PALETTE.duskSkyTop);
  g.addColorStop(0.55, PALETTE.duskSkyMid);
  g.addColorStop(1, PALETTE.duskSkyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, 340);
  // Storm darkening as the bell nears.
  if (storm > 0) {
    ctx.fillStyle = `rgba(20, 24, 44, ${0.25 * storm})`;
    ctx.fillRect(0, 0, VIEW.width, 340);
  }
}

/** A low sun, half-swallowed by cloud, the scene's focal point on the shore. */
function paintSun(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, r * 2.2);
  g.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
  g.addColorStop(0.4, 'rgba(255, 170, 90, 0.55)');
  g.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Scattered brush-stroke clouds, seeded so they never move between shots. */
function paintClouds(ctx, rng, storm) {
  for (let i = 0; i < 26; i += 1) {
    const x = rng() * VIEW.width;
    const y = 20 + rng() * 150;
    const w = 90 + rng() * 190;
    const h = 16 + rng() * 26;
    const dark = 40 + rng() * 30 + storm * 40;
    ctx.fillStyle = `rgba(${dark}, ${dark + 8}, ${dark + 22}, ${0.5 + rng() * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The sea: layered strokes that lighten toward the sun's path. */
function paintSea(ctx, rng, sunX) {
  const g = ctx.createLinearGradient(0, 330, 0, 470);
  g.addColorStop(0, PALETTE.seaLight);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 330, VIEW.width, 140);
  // Sun path on the water.
  const sg = ctx.createLinearGradient(sunX - 130, 0, sunX + 130, 0);
  sg.addColorStop(0, 'rgba(255, 170, 90, 0)');
  sg.addColorStop(0.5, 'rgba(255, 170, 90, 0.35)');
  sg.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sunX - 130, 330, 260, 140);
  // Wave strokes.
  for (let i = 0; i < 90; i += 1) {
    const x = rng() * VIEW.width;
    const y = 335 + rng() * 125;
    const w = 20 + rng() * 60;
    ctx.strokeStyle = `rgba(190, 220, 235, ${0.08 + rng() * 0.16})`;
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + (rng() - 0.5) * 6);
    ctx.stroke();
  }
}

/** Rain streaks; positions come from the animation clock so staged shots freeze them. */
export function paintRain(ctx, t, count, alpha) {
  ctx.strokeStyle = `rgba(200, 215, 235, ${alpha})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < count; i += 1) {
    const x = ((i * 97.3 + t * 260) % (VIEW.width + 40)) - 20;
    const y = ((i * 57.7 + t * 520) % (SCENE.height + 30)) - 15;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
}

/** The lighthouse tower: whitewashed stone with a dark top, the focal point. */
function paintLighthouse(ctx, x, baseY, topY, lit, t) {
  const wBot = 92;
  const wTop = 64;
  const h = baseY - topY;
  // Tower body (tapered).
  const g = ctx.createLinearGradient(x - wBot, 0, x + wBot, 0);
  g.addColorStop(0, '#cfc8b8');
  g.addColorStop(0.5, '#f2ead8');
  g.addColorStop(1, '#a89f8a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, baseY);
  ctx.lineTo(x - wTop / 2, topY);
  ctx.lineTo(x + wTop / 2, topY);
  ctx.lineTo(x + wBot / 2, baseY);
  ctx.closePath();
  ctx.fill();
  // Red bands.
  ctx.fillStyle = '#a34a3a';
  ctx.fillRect(x - 40, topY + h * 0.42, 80, 16);
  ctx.fillRect(x - 46, topY + h * 0.72, 92, 16);
  // Gallery + lamp room.
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(x - 40, topY - 26, 80, 30);
  ctx.fillStyle = lit ? '#fff3b0' : '#3a3f4a';
  ctx.fillRect(x - 30, topY - 20, 60, 18);
  ctx.fillStyle = '#2c2620';
  ctx.beginPath();
  ctx.moveTo(x - 44, topY - 26);
  ctx.lineTo(x, topY - 52);
  ctx.lineTo(x + 44, topY - 26);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    const glow = ctx.createRadialGradient(x, topY - 12, 4, x, topY - 12, 130);
    glow.addColorStop(0, 'rgba(255, 243, 176, 0.9)');
    glow.addColorStop(1, 'rgba(255, 243, 176, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, topY - 12, 130, 0, Math.PI * 2);
    ctx.fill();
    // The beam, turning slow over the sea.
    const ang = Math.PI + 0.35 + Math.sin(t * 0.25) * 0.3;
    ctx.save();
    ctx.translate(x, topY - 12);
    ctx.rotate(ang);
    const bg = ctx.createLinearGradient(0, 0, 560, 0);
    bg.addColorStop(0, 'rgba(255, 243, 176, 0.45)');
    bg.addColorStop(1, 'rgba(255, 243, 176, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(560, -80);
    ctx.lineTo(560, 80);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }  // Door.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 16, baseY - 62, 32, 62);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(x + 10, baseY - 30, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** The cottage: low stone walls, a lit window, a sagging roof. */
function paintCottageHouse(ctx, x, y, w, h) {
  ctx.fillStyle = '#8a857c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#6b4a2c';
  ctx.beginPath();
  ctx.moveTo(x - 16, y);
  ctx.lineTo(x + w / 2, y - 52);
  ctx.lineTo(x + w + 16, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 22, y + 26, 34, 40);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x + w - 52, y + 22, 30, h - 22);
  // Stone strokes.
  ctx.strokeStyle = 'rgba(60, 55, 48, 0.5)';
  for (let i = 0; i < 8; i += 1) {
    const yy = y + 12 + i * 12;
    ctx.beginPath();
    ctx.moveTo(x + 6, yy);
    ctx.lineTo(x + w - 6, yy);
    ctx.stroke();
  }
}

/** The oil shed: small, padlocked, leaning. */
function paintShed(ctx, x, y, open) {
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x - 58, y - 84, 116, 84);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath();
  ctx.moveTo(x - 68, y - 84);
  ctx.lineTo(x, y - 116);
  ctx.lineTo(x + 68, y - 84);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(x - 18, y - 52, 36, 52);
  if (!open) {
    ctx.fillStyle = '#d8c25a';
    ctx.fillRect(x - 6, y - 34, 12, 12);
    ctx.strokeStyle = '#d8c25a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 36, 7, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(x - 18, y - 52, 36, 52);
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x + 60, y + 40);
    ctx.lineTo(x + 60, y);
    ctx.closePath();
    ctx.fill();
  }
}

/** Aruna: a keeper in a yellow oilskin coat and wide hat — readable by silhouette. */
export function drawAruna(ctx, x, groundY, facing, bob, walking) {
  const legSwing = walking ? Math.sin(bob * 10) * 7 : 0;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(facing, 1);
  // Legs.
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(-9 + legSwing, -26, 8, 26);
  ctx.fillRect(2 - legSwing, -26, 8, 26);
  // Coat: a yellow trapezoid, the silhouette.
  ctx.fillStyle = '#e8b93a';
  ctx.beginPath();
  ctx.moveTo(-16, -26);
  ctx.lineTo(-11, -72);
  ctx.lineTo(11, -72);
  ctx.lineTo(16, -26);
  ctx.closePath();
  ctx.fill();
  // Coat shading + belt.
  ctx.fillStyle = 'rgba(120, 80, 10, 0.45)';
  ctx.fillRect(-16, -40, 32, 5);
  ctx.fillStyle = '#8a5a1a';
  ctx.fillRect(-16, -30, 32, 4);
  // Head + hat.
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath();
  ctx.arc(2, -80, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98f2e';
  ctx.beginPath();
  ctx.ellipse(2, -88, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -102, 20, 14);
  // Scarf, fluttering.
  ctx.fillStyle = '#a34a3a';
  ctx.fillRect(-12, -72, 14, 6);
  ctx.fillRect(-20 - (walking ? 3 : 0), -70, 9, 5);
  ctx.restore();
}

/** Pak Darma: seated, white beard, blue coat, mending a net. */
export function drawDarma(ctx, x, groundY, t) {
  ctx.save();
  ctx.translate(x, groundY);
  // Net in his lap.
  ctx.strokeStyle = 'rgba(220, 210, 180, 0.8)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-26 + i * 10, -18);
    ctx.lineTo(-16 + i * 10, 2);
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = '#3a5a7a';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-14, -52);
  ctx.lineTo(14, -52);
  ctx.lineTo(20, 0);
  ctx.closePath();
  ctx.fill();
  // Head + beard.
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath();
  ctx.arc(0, -60, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.moveTo(-9, -56);
  ctx.lineTo(9, -56);
  ctx.lineTo(4, -36);
  ctx.lineTo(-4, -36);
  ctx.closePath();
  ctx.fill();
  // Cap.
  ctx.fillStyle = '#2c2620';
  ctx.beginPath();
  ctx.ellipse(0, -68, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Arm, mending (slow bob).
  const bob = Math.sin(t * 1.4) * 3;
  ctx.strokeStyle = '#e8b48a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -44);
  ctx.lineTo(24, -26 + bob);
  ctx.stroke();
  ctx.restore();
}

/** Mimi: a ginger cat, loaf-sitting, tail curled. */
export function drawMimi(ctx, x, groundY, t) {
  ctx.save();
  ctx.translate(x, groundY);
  const breathe = Math.sin(t * 2.2) * 1.5;
  // Tail.
  ctx.strokeStyle = PALETTE.cat;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.quadraticCurveTo(30, -4, 26, -20);
  ctx.stroke();
  // Body (loaf).
  ctx.fillStyle = PALETTE.cat;
  ctx.beginPath();
  ctx.ellipse(0, -14 + breathe * 0.3, 22, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head + ears.
  ctx.beginPath();
  ctx.arc(-14, -32, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, -40);
  ctx.lineTo(-19, -50);
  ctx.lineTo(-14, -41);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, -41);
  ctx.lineTo(-7, -50);
  ctx.lineTo(-4, -40);
  ctx.closePath();
  ctx.fill();
  // Stripes + eye.
  ctx.strokeStyle = 'rgba(120, 60, 10, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -26);
  ctx.lineTo(6, -26);
  ctx.stroke();
  ctx.fillStyle = '#1d2733';
  ctx.beginPath();
  ctx.arc(-17, -33, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The Merpati: a small two-masted ship on the swell. */
export function drawShip(ctx, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 0.9) * 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(34, 0);
  ctx.lineTo(24, 12);
  ctx.lineTo(-24, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-12, -34);
  ctx.moveTo(12, 0);
  ctx.lineTo(12, -28);
  ctx.stroke();
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath();
  ctx.moveTo(-12, -34);
  ctx.lineTo(-12, -8);
  ctx.lineTo(8, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -28);
  ctx.lineTo(12, -8);
  ctx.lineTo(28, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The shore: lighthouse, cottage, shed, boat, sea, ship, storm. */
function paintShore(ctx, g, t) {
  const rng = sceneRng('shore', g.seed);
  const storm = 1 - g.timeLeft / STORM_SECONDS;
  paintSky(ctx, storm * 0.7);
  paintSun(ctx, 960, 150, 34);
  paintClouds(ctx, rng, storm);
  paintSea(ctx, rng, 960);
  // Headland + sand.
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(640, 440, 1280, 480);
  ctx.lineTo(1280, SCENE.height);
  ctx.lineTo(0, SCENE.height);
  ctx.closePath();
  ctx.fill();
  // Sand strokes.
  for (let i = 0; i < 40; i += 1) {
    ctx.strokeStyle = `rgba(60, 45, 25, ${0.1 + rng() * 0.15})`;
    ctx.beginPath();
    const x = rng() * VIEW.width;
    const y = 480 + rng() * 60;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 20 + rng() * 30, y);
    ctx.stroke();
  }
  paintCottageHouse(ctx, 84, 380, 150, 96);
  paintLighthouse(ctx, 618, 512, 210, g.flags.lampLit, t);
  paintShed(ctx, 1062, 478, g.flags.shedOpen);
  // Fishing boat, beached.
  ctx.fillStyle = '#7a4a3a';
  ctx.beginPath();
  ctx.moveTo(280, 470);
  ctx.lineTo(430, 470);
  ctx.lineTo(410, 496);
  ctx.lineTo(300, 496);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3226';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(330, 470);
  ctx.lineTo(330, 440);
  ctx.stroke();
  drawDarma(ctx, 848, GROUND.shore, t);
  // The Merpati, closing in as the bell nears.
  const shipX = 1120 - storm * 190;
  drawShip(ctx, shipX, 356, 0.9, t);
  paintRain(ctx, t, 60, 0.12 + storm * 0.15);
}

/** The cottage interior: warm lamplight, desk, pantry, drawer, shelf. */
function paintCottage(ctx, g, t) {
  const rng = sceneRng('cottage', g.seed);
  // Walls.
  const wg = ctx.createLinearGradient(0, 0, 0, SCENE.height);
  wg.addColorStop(0, '#3a2c1e');
  wg.addColorStop(1, '#5a4028');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, VIEW.width, SCENE.height);
  // Warm lamp glow.
  const glow = ctx.createRadialGradient(640, 150, 10, 640, 150, 420);
  glow.addColorStop(0, 'rgba(255, 200, 110, 0.35)');
  glow.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, SCENE.height);
  // Floor.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, 470, VIEW.width, SCENE.height - 470);
  for (let i = 0; i < 10; i += 1) {
    ctx.strokeStyle = 'rgba(20, 12, 6, 0.5)';
    ctx.beginPath();
    ctx.moveTo(0, 486 + i * 7);
    ctx.lineTo(VIEW.width, 486 + i * 7);
    ctx.stroke();
  }
  // Window with the storm outside.
  ctx.fillStyle = '#16243a';
  ctx.fillRect(80, 90, 130, 150);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 6;
  ctx.strokeRect(80, 90, 130, 150);
  ctx.beginPath();
  ctx.moveTo(145, 90);
  ctx.lineTo(145, 240);
  ctx.moveTo(80, 165);
  ctx.lineTo(210, 165);
  ctx.stroke();
  paintRain(ctx, t, 14, 0.25);
  // Pantry (left), shelf (middle), desk with logbook (right).
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(160, 240, 128, 170);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(160, 240, 128, 10);
  ctx.fillRect(160, 320, 128, 8);
  ctx.fillStyle = '#d8c25a';
  ctx.beginPath();
  ctx.arc(280, 330, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(380, 200, 150, 16);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(400, 176, 26, 24);
  ctx.fillRect(450, 180, 20, 20);
  ctx.fillRect(500, 172, 18, 28);
  // Desk + logbook.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(880, 380, 180, 14);
  ctx.fillRect(900, 394, 12, 76);
  ctx.fillRect(1028, 394, 12, 76);
  ctx.fillStyle = '#e8dcc0';
  ctx.save();
  ctx.translate(960, 372);
  ctx.rotate(-0.06);
  ctx.fillRect(-34, -12, 68, 26);
  ctx.strokeStyle = 'rgba(60, 45, 25, 0.7)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-28, -6 + i * 6);
    ctx.lineTo(28, -6 + i * 6);
    ctx.stroke();
  }
  ctx.restore();
  // Wick drawer (the dresser Mimi guards).
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(580, 340, 140, 130);
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(592, 356, 116, 44);
  ctx.fillRect(592, 412, 116, 44);
  ctx.fillStyle = '#d8c25a';
  ctx.beginPath();
  ctx.arc(650, 378, 5, 0, Math.PI * 2);
  ctx.arc(650, 434, 5, 0, Math.PI * 2);
  ctx.fill();
  if (g.flags.catMoved) {
    // Drawer hangs open, empty.
    ctx.fillStyle = '#2c1e12';
    ctx.fillRect(592, 356, 116, 44);
  }
  drawMimi(ctx, g.flags.catMoved ? 760 : 650, GROUND.cottage - 128, t);
  // The door back out to the shore (right edge).
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(1112, 330, 56, 140);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(1158, 400, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1112, 330, 56, 140);
  // Hanging lamp.
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 0);
  ctx.lineTo(640, 96);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(624, 96);
  ctx.lineTo(656, 96);
  ctx.lineTo(648, 122);
  ctx.lineTo(632, 122);
  ctx.closePath();
  ctx.fill();
  // Rug.
  ctx.fillStyle = '#7a3a3a';
  ctx.beginPath();
  ctx.ellipse(640, 528, 180, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8b93a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(640, 528, 150, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  void rng;
}

/** The lamp room: the great lamp, the lens, the round window, the stairs. */
function paintLampRoom(ctx, g, t) {
  const rng = sceneRng('lamp', g.seed);
  // Round stone walls.
  const wg = ctx.createLinearGradient(0, 0, 0, SCENE.height);
  wg.addColorStop(0, '#2c2620');
  wg.addColorStop(1, '#4a4038');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, VIEW.width, SCENE.height);
  // Stone courses.
  ctx.strokeStyle = 'rgba(20, 16, 12, 0.5)';
  for (let i = 0; i < 12; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 30 + i * 40);
    ctx.lineTo(VIEW.width, 30 + i * 40);
    ctx.stroke();
  }
  // Floor.
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(0, 490, VIEW.width, SCENE.height - 490);
  // Round window: storm + ship.
  ctx.fillStyle = '#16243a';
  ctx.beginPath();
  ctx.arc(196, 196, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a857c';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(196, 196, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(196, 112);
  ctx.lineTo(196, 280);
  ctx.moveTo(112, 196);
  ctx.lineTo(280, 196);
  ctx.stroke();
  const storm = 1 - g.timeLeft / STORM_SECONDS;
  drawShip(ctx, 196 + 10 - storm * 26, 226, 0.55, t);
  // The great lens (right).
  ctx.fillStyle = 'rgba(180, 210, 230, 0.25)';
  ctx.beginPath();
  ctx.ellipse(906, 252, 46, 78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a857c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(906, 252, 46, 78, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(906, 174);
  ctx.lineTo(906, 330);
  ctx.stroke();
  // The great lamp (centre).
  const lx = 640;
  const baseY = 470;
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(lx - 52, baseY - 8, 104, 12);
  ctx.fillStyle = '#6b5a3a';
  ctx.fillRect(lx - 34, baseY - 96, 68, 88);
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(lx - 40, baseY - 108, 80, 16);
  // Glass.
  ctx.fillStyle = g.flags.lampLit ? 'rgba(255, 243, 176, 0.95)' : 'rgba(140, 160, 180, 0.35)';
  ctx.fillRect(lx - 28, baseY - 92, 56, 80);
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 3;
  ctx.strokeRect(lx - 28, baseY - 92, 56, 80);
  // Wick / flame.
  if (g.flags.lampWicked) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(lx - 4, baseY - 60, 8, 48);
  }
  if (g.flags.lampLit) {
    const flick = Math.sin(t * 9) * 4 + Math.sin(t * 23) * 2;
    const fg = ctx.createRadialGradient(lx, baseY - 70, 2, lx, baseY - 70, 90);
    fg.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 200, 90, 0.5)');
    fg.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(lx, baseY - 70, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.moveTo(lx, baseY - 96 + flick * 0.4);
    ctx.quadraticCurveTo(lx + 12, baseY - 70, lx, baseY - 44);
    ctx.quadraticCurveTo(lx - 12, baseY - 70, lx, baseY - 96 + flick * 0.4);
    ctx.fill();
    // The beam, turning slow over the sea.
    const ang = -0.5 + Math.sin(t * 0.25) * 0.35;
    ctx.save();
    ctx.translate(lx, baseY - 70);
    ctx.rotate(ang);
    const bg = ctx.createLinearGradient(0, 0, -560, 0);
    bg.addColorStop(0, 'rgba(255, 243, 176, 0.5)');
    bg.addColorStop(1, 'rgba(255, 243, 176, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(-560, -90);
    ctx.lineTo(-560, 90);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Stairs (right edge).
  ctx.fillStyle = PALETTE.woodDark;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(1108 + i * 8, 470 - i * 14, 60 - i * 8, 14);
  }
  paintRain(ctx, t, 10, 0.1);
  void rng;
}

/** Paint the current scene, with its figures. `t` is the animation clock. */
export function paintScene(ctx, g, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, SCENE.height);
  ctx.clip();
  if (g.scene === 'shore') paintShore(ctx, g, t);
  else if (g.scene === 'cottage') paintCottage(ctx, g, t);
  else paintLampRoom(ctx, g, t);
  ctx.restore();
}

/** Paint Aruna at her current spot, with a walking bob. */
export function paintPlayer(ctx, g) {
  const p = g.player;
  const bob = p.walking ? Math.abs(Math.sin(g.time * 9)) * 3 : 0;
  ctx.save();
  ctx.translate(0, -bob);
  drawAruna(ctx, p.x, SCENES_GROUND(g), p.facing, g.time, p.walking);
  ctx.restore();
}

function SCENES_GROUND(g) {
  return GROUND[g.scene] ?? 512;
}

export { DIALOGUE };
