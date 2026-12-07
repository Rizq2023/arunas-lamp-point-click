// Every tuning number, colour and item in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** Painted scene band at the top of the screen. */
export const SCENE = { y: 0, height: 556 };
/** Dialogue bar band under the scene. */
export const DIALOGUE = { y: 556, height: 80 };
/** Inventory strip band at the bottom. */
export const INVENTORY = { y: 636, height: 84 };

/** Seconds until the storm bell rings and the ship is lost. */
export const STORM_SECONDS = 600;

export const PLAYER = { speed: 250, width: 44, height: 96 };

/** Ground line (feet) per scene, in logical pixels. */
export const GROUND = { shore: 512, cottage: 508, lamp: 514 };

export const PALETTE = {
  duskSkyTop: '#2b3a5e',
  duskSkyMid: '#7a5a6e',
  duskSkyLow: '#e08a4c',
  seaDeep: '#16324a',
  seaLight: '#2e5a74',
  sand: '#8a6f4d',
  woodDark: '#4a3220',
  wood: '#6b4a2c',
  woodLight: '#8a6238',
  stone: '#5c5a58',
  stoneLight: '#8a857c',
  lampGlow: '#ffd76a',
  lampHot: '#fff3b0',
  text: '#f2ead8',
  muted: '#b8ab8e',
  panel: '#1d2733',
  panelEdge: '#3a4a5c',
  accent: '#ffd76a',
  danger: '#e5534b',
  cat: '#c97b2e',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Everything the keeper can carry. The strip shows two of these from the start. */
export const ITEMS = {
  'brass-key': { name: 'Brass Key', blurb: 'The keeper\u2019s key. It opens the oil shed.' },
  tinderbox: { name: 'Tinderbox', blurb: 'Flint, steel and dry tinder. One good spark.' },
  'oil-can': { name: 'Oil Can', blurb: 'Whale oil, for the lamp.' },
  'dried-fish': { name: 'Dried Fish', blurb: 'Salty. Mimi\u2019s favourite.' },
  wick: { name: 'Fresh Wick', blurb: 'A clean cotton wick, cut to length.' },
};

/** Short names for the five story puzzles, shown on the ending screen. */
export const PUZZLES = [
  'Open the oil shed',
  'Coax Mimi off the drawer',
  'Learn what the lamp needs',
  'Oil the lamp and fit the wick',
  'Light the lamp before the bell',
];
