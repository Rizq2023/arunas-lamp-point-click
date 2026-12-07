// All sound is synthesised with WebAudio: no audio files, no network request.
// Every call is safe before the first user gesture (the context is created lazily
// and every method guards for a missing one, so headless screenshots stay silent).

export function createAudio() {
  let ctx = null;
  let muted = false;
  let ambience = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const c = ensure();
    if (!c || muted) return;
    try {
      const t0 = c.currentTime + when;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    } catch {
      /* sound is decoration; never break the game */
    }
  }

  function noiseBurst(dur, gain, filterFreq) {
    const c = ensure();
    if (!c || muted) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filterFreq;
      const g = c.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    } catch {
      /* sound is decoration; never break the game */
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (ambience) {
        try {
          ambience.gain.gain.value = muted ? 0 : 0.05;
        } catch {
          /* ignore */
        }
      }
      return muted;
    },
    /** A soft click for footsteps and picks. */
    click() {
      tone(660, 0.07, 'triangle', 0.08);
    },
    /** A low wooden thunk for doors and drawers. */
    thunk() {
      tone(140, 0.12, 'sine', 0.14);
      noiseBurst(0.08, 0.06, 500);
    },
    /** A bright chime for a solved puzzle. */
    chime() {
      tone(523.25, 0.35, 'sine', 0.12);
      tone(659.25, 0.35, 'sine', 0.1, 0.09);
      tone(783.99, 0.5, 'sine', 0.12, 0.18);
    },
    /** A splash for the sea and the ship. */
    splash() {
      noiseBurst(0.5, 0.1, 900);
    },
    /** The storm bell: three low tolls. */
    bell() {
      tone(196, 1.1, 'sine', 0.16);
      tone(196, 1.1, 'sine', 0.16, 1.2);
      tone(147, 1.6, 'sine', 0.18, 2.4);
    },
    /** The lamp catching: a soft whoosh up. */
    whoosh() {
      const c = ensure();
      if (!c || muted) return;
      try {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(80, c.currentTime);
        o.frequency.exponentialRampToValueAtTime(720, c.currentTime + 0.5);
        g.gain.setValueAtTime(0.0001, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.15);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.7);
        o.connect(g).connect(c.destination);
        o.start();
        o.stop(c.currentTime + 0.75);
      } catch {
        /* ignore */
      }
    },
    /** Looping sea + wind bed, started on the first gesture. */
    startAmbience() {
      const c = ensure();
      if (!c || ambience) return;
      try {
        const len = c.sampleRate * 3;
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          data[i] = (Math.random() * 2 - 1) * 0.5 * (0.6 + 0.4 * Math.sin((i / len) * Math.PI * 2));
        }
        const src = c.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 420;
        const g = c.createGain();
        g.gain.value = muted ? 0 : 0.05;
        src.connect(f).connect(g).connect(c.destination);
        src.start();
        ambience = { gain: g };
        if (c.state === 'suspended') void c.resume();
      } catch {
        /* ignore */
      }
    },
  };
}
