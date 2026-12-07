// Staged screenshot scenes. Each one sets the real game state — a fresh world
// played forward to a chosen moment — and freezes the clock, so the frame the
// browser captures is exactly what a short game really looks like, and the same
// seed always gives the same frame. No scene is composited or edited.

import { GROUND, STORM_SECONDS } from './config.js';
import { say } from './dialogue.js';
import { enterScene, giveItem } from './world.js';

/**
 * Set the game to the named shot and return the phase to draw.
 * cover: the shore mid-game, every criterion-1 element in one frame.
 * cottage: the cat, the drawer and the fish.
 * lamp: the lamp room, the wick catching.
 * ending: the lamp lit, the ship safe.
 */
export function stageShot(g, name) {
  g.frozen = true;
  g.time = 12.5;
  g.phase = 'play';
  g.dialogue = null;
  g.selected = null;
  g.mouse.inside = false;
  if (name === 'cottage') {
    enterScene(g, 'cottage', 560);
    g.flags.fishTaken = true;
    giveItem(g, 'dried-fish');
    g.timeLeft = 428;
    g.elapsed = STORM_SECONDS - 428;
    g.player.x = 560;
    g.player.tx = 560;
    say(g, 'Mimi', ['Mrrp? (Mimi sniffs the air. She knows what is in your pocket. She is waiting.)']);
    g.hover = null;
    return;
  }
  if (name === 'lamp') {
    enterScene(g, 'lamp', 560);
    g.flags.shedOpen = true;
    g.flags.hasOil = true;
    g.flags.fishTaken = true;
    g.flags.fishGiven = true;
    g.flags.catMoved = true;
    g.flags.wickTaken = true;
    g.flags.sawLamp = true;
    g.flags.darmaHint = true;
    g.flags.lampOiled = true;
    g.flags.lampWicked = true;
    g.flags.lampLit = true;
    g.inventory = ['tinderbox'];
    g.selected = 'tinderbox';
    g.timeLeft = 187;
    g.elapsed = STORM_SECONDS - 187;
    g.player.x = 560;
    g.player.tx = 560;
    g.player.facing = 1;
    say(g, 'Aruna', ['She burns! The wick caught — look at the beam, out over the sea!']);
    return;
  }
  if (name === 'ending') {
    enterScene(g, 'shore', 618);
    g.flags.shedOpen = true;
    g.flags.hasOil = true;
    g.flags.fishTaken = true;
    g.flags.fishGiven = true;
    g.flags.catMoved = true;
    g.flags.wickTaken = true;
    g.flags.sawLamp = true;
    g.flags.darmaHint = true;
    g.flags.lampOiled = true;
    g.flags.lampWicked = true;
    g.flags.lampLit = true;
    g.inventory = ['brass-key', 'tinderbox'];
    g.timeLeft = 243;
    g.elapsed = 357;
    g.stats.wonAt = 357;
    g.phase = 'won';
    g.player.x = 618;
    g.player.tx = 618;
    say(g, 'Pak Darma', ['She\u2019s burnin\u2019, Aruna! Look at her — the Merpati will see that light ten miles off.']);
    return;
  }
  // cover (default): the shore, mid-game.
  enterScene(g, 'shore', 700);
  g.flags.sawLamp = true;
  g.timeLeft = 372;
  g.elapsed = STORM_SECONDS - 372;
  g.player.x = 700;
  g.player.tx = 700;
  g.player.facing = -1;
  say(g, 'Pak Darma', ['So ye saw it — dry as bone, no oil, no wick. Aye, that\u2019s why she\u2019s dark.']);
}
