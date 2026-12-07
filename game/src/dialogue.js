// The dialogue engine and the lines the two remembering souls speak.
// Pak Darma and Mimi both change what they say by what the keeper has already
// done: that memory is the game's depth, so every branch reads the flags.

/** Open a dialogue: speaker name + lines, shown one at a time in the bar. */
export function say(g, speaker, lines) {
  g.dialogue = { speaker, lines: Array.isArray(lines) ? lines : [lines], i: 0 };
}

/** Advance the open dialogue; returns true while a line is still showing. */
export function advanceDialogue(g) {
  if (!g.dialogue) return false;
  g.dialogue.i += 1;
  if (g.dialogue.i >= g.dialogue.lines.length) {
    g.dialogue = null;
    return false;
  }
  return true;
}

/** The line currently showing, or null. */
export function currentLine(g) {
  if (!g.dialogue) return null;
  return { speaker: g.dialogue.speaker, text: g.dialogue.lines[g.dialogue.i] };
}

/**
 * Pak Darma, the old sailor mending his net on the shore. He remembers whether
 * Aruna has seen the dark lamp, whether she carries oil, and whether the lamp
 * burns — and answers each state differently.
 */
export function darmaLines(g) {
  const f = g.flags;
  if (f.lampLit) {
    return [
      'She\u2019s burnin\u2019, Aruna! Look at her — the Merpati will see that light ten miles off.',
      'Ye did it, keeper. The rocks can keep their supper tonight.',
    ];
  }
  if (f.lampWicked && f.lampOiled) {
    return [
      'Oil in, wick in — all she wants now is a spark, girl. Strike the tinderbox on her.',
      'Hurry. The bell won\u2019t wait for a slow hand.',
    ];
  }
  if (f.hasOil) {
    return [
      'Ye\u2019ve got the oil — good. But a lamp drinks through a wick, and yours is gone to rot.',
      'Mimi sleeps on the drawer where the fresh wicks live. She likes dried fish more than duty.',
    ];
  }
  if (f.sawLamp) {
    return [
      'So ye saw it — dry as bone, no oil, no wick. Aye, that\u2019s why she\u2019s dark.',
      'Oil lives in the shed, and the shed takes yer brass key. Fresh wicks sleep in the cottage drawer — under Mimi.',
      'And mind the bell, Aruna. When it rings, the Merpati is on the rocks.',
    ];
  }
  return [
    'Evenin\u2019, keeper. The Merpati is due before the storm bell, and yer lamp is dark.',
    'Go on up and look at her yerself. Then come back and tell old Darma what ye saw.',
  ];
}

/** Mimi, the ginger cat. She remembers the fish — and nothing else. */
export function mimiLines(g) {
  const f = g.flags;
  if (f.fishGiven) {
    return ['Mrrp. (Mimi washes a paw, very pleased with herself, and stays off the drawer.)'];
  }
  if (g.inventory.includes('dried-fish')) {
    return ['Mrrp? (Mimi sniffs the air. She knows what is in your pocket. She is waiting.)'];
  }
  return ['Mrrp. (Mimi sits square on the wick drawer, tail curled, daring you to move her.)'];
}

/** What Aruna says to herself when she looks at the dark lamp. */
export function lampLookLines(g) {
  const f = g.flags;
  if (f.lampLit) return ['The lamp burns steady, and the beam turns slow over the sea. She\u2019s beautiful.'];
  if (f.lampWicked && f.lampOiled) return ['Oil in the bowl, wick in place. One spark and she\u2019ll wake.'];
  if (f.lampOiled) return ['The bowl is full of oil — but the old wick is black rot. I need a fresh wick.'];
  if (f.lampWicked) return ['A fresh wick, waiting — but the bowl is dry as bone. I need oil.'];
  return ['The lamp is dark. The bowl is dry, and the wick is rotted through. No wonder she won\u2019t burn.'];
}

/** The logbook on the cottage desk: the scene worth re-reading. */
export function logbookLines(g) {
  const f = g.flags;
  const lines = [
    '\u201cStorm coming. Merpati due before the bell. Lamp dark — oil gone, wick rotted.\u201d',
  ];
  if (f.sawLamp) lines.push('\u201cSaw her myself. Dry bowl, dead wick. Darma was right, as always.\u201d');
  if (f.hasOil) lines.push('\u201cOil can from the shed. One half of the fix.\u201d');
  if (f.wickTaken) lines.push('\u201cFresh wick from the drawer. Mimi has been bought with fish.\u201d');
  if (f.lampLit) lines.push('\u201cSHE BURNS. The Merpati will make harbour. — A.\u201d');
  else lines.push('\u201cLight her before the bell, or the rocks eat another ship. — A.\u201d');
  return lines;
}
