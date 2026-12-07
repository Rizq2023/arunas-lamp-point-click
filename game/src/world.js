// The world: three painted scenes, their hotspots, and the five story puzzles.
// A hotspot is where the keeper walks to and what answers back. Every puzzle is
// solved from the story (a key opens its shed, a cat wants its fish, a lamp
// wants oil and a wick), never by combining everything with everything.

import { GROUND, ITEMS } from './config.js';
import { advanceDialogue, currentLine, darmaLines, lampLookLines, logbookLines, mimiLines, say } from './dialogue.js';

export { advanceDialogue, currentLine };

/** Give an item (once) and chime when it is a puzzle step. */
export function giveItem(g, id) {
  if (!g.inventory.includes(id)) g.inventory.push(id);
}

/** Remove an item from the strip. */
export function takeItem(g, id) {
  const i = g.inventory.indexOf(id);
  if (i >= 0) g.inventory.splice(i, 1);
  if (g.selected === id) g.selected = null;
}

/** How many of the five story puzzles are solved right now. */
export function puzzlesSolved(g) {
  const f = g.flags;
  let n = 0;
  if (f.hasOil) n += 1; // 1. open the oil shed
  if (f.wickTaken) n += 1; // 2. coax Mimi off the drawer
  if (f.darmaHint) n += 1; // 3. learn what the lamp needs
  if (f.lampOiled && f.lampWicked) n += 1; // 4. oil the lamp and fit the wick
  if (f.lampLit) n += 1; // 5. light the lamp before the bell
  return n;
}

/** Walk Aruna to a scene, standing at its door. */
export function enterScene(g, scene, x) {
  g.scene = scene;
  g.player.x = x;
  g.player.tx = x;
  g.player.walking = false;
  g.pending = null;
  g.hover = null;
}

/** The hotspot under a scene point (ellipse test), or null. */
export function hotspotAt(g, x, y) {
  const list = SCENES[g.scene].hotspots.filter((h) => !h.when || h.when(g));
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const h = list[i];
    const dx = (x - h.x) / h.rx;
    const dy = (y - h.y) / h.ry;
    if (dx * dx + dy * dy <= 1) return h;
  }
  return null;
}

/** The label the cursor shows for a hotspot (verb + name). */
export function hotspotLabel(g, h) {
  return typeof h.label === 'function' ? h.label(g) : h.label;
}

/** Use the selected inventory item on a hotspot, or the hotspot on its own. */
export function useHotspot(g, h) {
  const item = g.selected;
  if (item && h.useWith && h.useWith[item]) {
    g.selected = null;
    h.useWith[item](g);
    return;
  }
  if (item) {
    say(g, 'Aruna', `The ${ITEMS[item].name.toLowerCase()} doesn\u2019t belong here.`);
    g.selected = null;
    return;
  }
  h.act(g);
}

/** A door hotspot: walk in, thunk, change scene. */
function doorTo(scene, x) {
  return (g) => {
    g.audio.thunk();
    enterScene(g, scene, x);
    say(g, '', scene === 'shore' ? 'The wind off the sea tastes of rain.' : scene === 'cottage' ? 'Warm lamplight, and the smell of old paper.' : 'The lamp room. The great lens waits in the dark.');
  };
}

export const SCENES = {
  shore: {
    name: 'The Shore',
    groundY: GROUND.shore,
    hotspots: [
      {
        id: 'lighthouse-door', x: 618, y: 330, rx: 52, ry: 100,
        label: 'Climb to the lamp room', verb: 'Enter',
        walkTo: { x: 618, y: GROUND.shore },
        act: doorTo('lamp', 640),
      },
      {
        id: 'cottage-door', x: 148, y: 392, rx: 52, ry: 72,
        label: 'Go into the cottage', verb: 'Enter',
        walkTo: { x: 148, y: GROUND.shore },
        act: doorTo('cottage', 1150),
      },
      {
        id: 'shed', x: 1062, y: 408, rx: 72, ry: 62,
        label: (g) => (g.flags.shedOpen ? 'Oil shed (open)' : 'Oil shed (locked)'),
        verb: (g) => (g.flags.shedOpen ? 'Look' : 'Unlock'),
        walkTo: { x: 990, y: GROUND.shore },
        act: (g) => {
          if (g.flags.shedOpen) say(g, 'Aruna', 'The shed stands open. The oil can is already in my hands.');
          else say(g, 'Aruna', 'Locked. The brass key on my belt opens this shed.');
        },
        useWith: {
          'brass-key': (g) => {
            g.flags.shedOpen = true;
            g.flags.hasOil = true;
            giveItem(g, 'oil-can');
            g.audio.chime();
            say(g, 'Aruna', 'The key turns. Inside: a full can of whale oil. One half of the fix.');
          },
        },
      },
      {
        id: 'darma', x: 848, y: 432, rx: 48, ry: 74,
        label: 'Talk to Pak Darma', verb: 'Talk',
        walkTo: { x: 790, y: GROUND.shore },
        act: (g) => {
          if (g.flags.sawLamp && !g.flags.darmaHint) g.flags.darmaHint = true;
          say(g, 'Pak Darma', darmaLines(g));
        },
      },
      {
        id: 'boat', x: 352, y: 472, rx: 96, ry: 42,
        label: 'Look at the fishing boat', verb: 'Look',
        walkTo: { x: 352, y: GROUND.shore },
        act: (g) => say(g, 'Aruna', 'Darma\u2019s boat, hauled up before the storm. Its paint is older than I am.'),
      },
      {
        id: 'ship', x: 1096, y: 176, rx: 70, ry: 30,
        label: 'Look at the Merpati', verb: 'Look',
        walkTo: { x: 1000, y: GROUND.shore },
        act: (g) => {
          const left = Math.max(0, Math.ceil(g.timeLeft));
          const m = Math.floor(left / 60);
          const s = String(left % 60).padStart(2, '0');
          say(g, 'Aruna', `The Merpati, beating in through the swell. ${m}:${s} until the storm bell. She needs my light.`);
        },
      },
      {
        id: 'storm', x: 300, y: 92, rx: 150, ry: 48,
        label: 'Look at the storm clouds', verb: 'Look',
        walkTo: { x: 420, y: GROUND.shore },
        act: (g) => say(g, 'Aruna', 'Black clouds piling up over the headland. When the bell rings, the sea turns to teeth.'),
      },
    ],
  },
  cottage: {
    name: 'The Cottage',
    groundY: GROUND.cottage,
    hotspots: [
      {
        id: 'pantry', x: 224, y: 306, rx: 62, ry: 66,
        label: (g) => (g.flags.fishTaken ? 'Pantry (empty)' : 'Open the pantry'),
        verb: 'Open',
        walkTo: { x: 224, y: GROUND.cottage },
        act: (g) => {
          if (g.flags.fishTaken) { say(g, 'Aruna', 'Empty shelves, and the smell of salt and tea.'); return; }
          g.flags.fishTaken = true;
          giveItem(g, 'dried-fish');
          g.audio.click();
          say(g, 'Aruna', 'A dried fish, wrapped in paper. Mimi would trade her kingdom for this.');
        },
      },
      {
        id: 'drawer', x: 648, y: 386, rx: 66, ry: 52,
        label: (g) => (g.flags.wickTaken ? 'Wick drawer (empty)' : g.flags.catMoved ? 'Open the wick drawer' : 'Wick drawer (Mimi sits on it)'),
        verb: (g) => (g.flags.wickTaken ? 'Look' : 'Open'),
        walkTo: { x: 648, y: GROUND.cottage },
        act: (g) => {
          if (g.flags.wickTaken) { say(g, 'Aruna', 'Empty now. The fresh wick is in my pocket.'); return; }
          if (!g.flags.catMoved) { say(g, 'Mimi', mimiLines(g)); return; }
          g.flags.wickTaken = true;
          giveItem(g, 'wick');
          g.audio.chime();
          say(g, 'Aruna', 'Fresh wicks, clean and dry. The lamp will drink through this one.');
        },
      },
      {
        id: 'mimi', x: 648, y: 462, rx: 46, ry: 40,
        label: 'Talk to Mimi', verb: 'Talk',
        walkTo: { x: 560, y: GROUND.cottage },
        act: (g) => say(g, 'Mimi', mimiLines(g)),
        useWith: {
          'dried-fish': (g) => {
            takeItem(g, 'dried-fish');
            g.flags.fishGiven = true;
            g.flags.catMoved = true;
            g.audio.chime();
            say(g, 'Mimi', ['Mrrp! (Mimi takes the fish, purring like a small engine, and hops off the drawer.)', 'The wick drawer is open to me now.']);
          },
        },
      },
      {
        id: 'logbook', x: 952, y: 332, rx: 62, ry: 60,
        label: 'Read the logbook', verb: 'Read',
        walkTo: { x: 952, y: GROUND.cottage },
        act: (g) => say(g, 'Logbook', logbookLines(g)),
      },
      {
        id: 'shelf', x: 452, y: 252, rx: 72, ry: 52,
        label: 'Look at the shelf', verb: 'Look',
        walkTo: { x: 452, y: GROUND.cottage },
        act: (g) => say(g, 'Aruna', 'Spare flints, a coil of twine, and my tinderbox\u2019s twin. A keeper is never without a spark.'),
      },
      {
        id: 'door-out', x: 1150, y: 402, rx: 50, ry: 76,
        label: 'Step out to the shore', verb: 'Leave',
        walkTo: { x: 1150, y: GROUND.cottage },
        act: doorTo('shore', 220),
      },
    ],
  },
  lamp: {
    name: 'The Lamp Room',
    groundY: GROUND.lamp,
    hotspots: [
      {
        id: 'lamp', x: 640, y: 312, rx: 92, ry: 110,
        label: (g) => (g.flags.lampLit ? 'The lamp (burning!)' : 'The great lamp'),
        verb: (g) => (g.flags.lampLit ? 'Look' : 'Use'),
        walkTo: { x: 560, y: GROUND.lamp },
        act: (g) => {
          if (!g.flags.sawLamp) g.flags.sawLamp = true;
          say(g, 'Aruna', lampLookLines(g));
        },
        useWith: {
          'oil-can': (g) => {
            if (g.flags.lampOiled) { say(g, 'Aruna', 'The bowl is already full of oil.'); return; }
            g.flags.lampOiled = true;
            takeItem(g, 'oil-can');
            g.audio.splash();
            say(g, 'Aruna', 'Oil glugs into the bowl, dark and gold. She can drink now.');
          },
          wick: (g) => {
            if (g.flags.lampWicked) { say(g, 'Aruna', 'A fresh wick is already fitted.'); return; }
            g.flags.lampWicked = true;
            takeItem(g, 'wick');
            g.audio.click();
            say(g, 'Aruna', 'The wick seats clean in its holder. Oil, wick — she only wants a spark.');
          },
          tinderbox: (g) => {
            if (g.flags.lampLit) { say(g, 'Aruna', 'She burns already. No spark needed.'); return; }
            if (!g.flags.lampOiled || !g.flags.lampWicked) {
              if (!g.flags.sawLamp) g.flags.sawLamp = true;
              say(g, 'Aruna', 'No good — a spark alone won\u2019t light her. She needs oil in the bowl and a fresh wick first.');
              return;
            }
            g.flags.lampLit = true;
            g.audio.whoosh();
            g.audio.chime();
            g.phase = 'won';
            g.stats.wonAt = g.elapsed;
            say(g, 'Aruna', 'The wick catches — light climbs the glass, and the beam swings out over the sea!');
          },
        },
      },
      {
        id: 'lens', x: 906, y: 252, rx: 66, ry: 76,
        label: 'Look at the great lens', verb: 'Look',
        walkTo: { x: 850, y: GROUND.lamp },
        act: (g) => say(g, 'Aruna', 'Prisms of heavy glass, each one polished by hand. When the lamp burns, this lens throws her light ten miles.'),
      },
      {
        id: 'window', x: 196, y: 196, rx: 96, ry: 82,
        label: 'Look out of the window', verb: 'Look',
        walkTo: { x: 300, y: GROUND.lamp },
        act: (g) => {
          const left = Math.max(0, Math.ceil(g.timeLeft));
          say(g, 'Aruna', `Rain streaks the glass. Out there the Merpati fights the swell, ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} from the bell.`);
        },
      },
      {
        id: 'stairs', x: 1150, y: 452, rx: 52, ry: 66,
        label: 'Climb down to the shore', verb: 'Leave',
        walkTo: { x: 1150, y: GROUND.lamp },
        act: doorTo('shore', 560),
      },
    ],
  },
};
