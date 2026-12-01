// Sound design: which sounds play for each game event and how each one sounds.
// Uses the primitives in synth.ts. Calm by rule: sines and triangles, slow attacks.
//
// Each element has a sound "signature" that recalls what it is (inspired by real phenomena):
//   fire  (burning sulfur): a falling roar, a low thump and ember crackles
//   water (liquid mercury):  a rising hiss and heavy drops in sequence
//   earth (salt):            a dry thump, crackling crystals and a low rumble
//   air   (glowing gas):     a slowly growing wind and a shimmer at the end
import type { ElementId } from '../config';
import { breath, crackle, grain, voice, type Graph } from './synth';

export type SfxName =
  | 'bomb' | 'explosion' | 'pickup' | 'powerup' | 'hurt' | 'door' | 'fizzle'
  | 'transform' | 'formEnd' | 'flame' | 'bubble' | 'pop' | 'wall' | 'gust' | 'root' | 'tick' | 'hoot'; // Roo transformations (variant = the element of the form)

// The "crack" at the start of the explosion: a short grain of mid-band noise that laptops and phones reproduce (the low
// end at 58 to 72 Hz barely comes out of them). Gives the attack at the instant of the explosion, without waiting for the swell.
function blastOnset(g: Graph, t: number, gain: number, freq: number): void {
  grain(g, t, 0.035, gain, 'bandpass', freq, 0.9, 0.12);
}

// Sound of a potion explosion, by element. All start with a short attack (the player sees and hears it together).
function elementSound(g: Graph, element: ElementId, t: number): void {
  switch (element) {
    case 'fire':
      blastOnset(g, t, 0.07, 1100);
      breath(g, t, 0.9, 0.08, 1600, 260, 0.3, 0.05);
      voice(g, 72, t, 0.6, { gain: 0.09, type: 'sine', attack: 0.004, glideTo: 36, glideTime: 0.5, send: 0.2 });
      crackle(g, t + 0.05, 16, 0.6, 3000, 0.05);
      break;
    case 'water':
      blastOnset(g, t, 0.05, 700);
      breath(g, t, 0.6, 0.05, 420, 2400, 0.3, 0.08);
      [0.02, 0.17, 0.27, 0.38, 0.5, 0.6].forEach((d, i) => {
        const f = 300 + i * 70 + Math.random() * 40;
        voice(g, f, t + d, 0.12, { gain: 0.05 * (1 - i * 0.08), type: 'sine', attack: 0.002, glideTo: f * 2.2, glideTime: 0.08, send: 0.3 });
      });
      break;
    case 'earth':
      blastOnset(g, t, 0.07, 500);
      voice(g, 58, t, 0.5, { gain: 0.12, type: 'sine', attack: 0.003, glideTo: 34, glideTime: 0.3 });
      crackle(g, t + 0.02, 10, 0.25, 1800, 0.05);
      grain(g, t, 0.35, 0.05, 'highpass', 3000, 0.7, 0.1);
      breath(g, t, 0.5, 0.04, 500, 180, 0.1);
      break;
    case 'air':
      // the wind starts already audible (it used to rise over 375 ms) and the bells come in right away, not half a second later
      blastOnset(g, t, 0.045, 1800);
      breath(g, t, 1.5, 0.05, 300, 2800, 0.8, 0.06);
      voice(g, 880, t + 0.06, 0.8, { gain: 0.014, type: 'sine', attack: 0.04, send: 0.8 });
      voice(g, 1320, t + 0.14, 0.8, { gain: 0.009, type: 'sine', attack: 0.06, send: 0.8 });
      break;
  }
}

// Roo transformation: each form has its own sound, rising (energy gathering) and opening into a chord.
//   fire : a growing roar, ember crackles and a warm chord (G, B, D)
//   water: rising bubbling, drops in a scale and a bright chord (E, A, B)
function transformSound(g: Graph, element: ElementId, t: number): void {
  if (element === 'earth') {
    // earth: a low rumble that settles, falling gravel and a stone chord (D, A, D)
    breath(g, t, 0.8, 0.07, 140, 900, 0.2);
    voice(g, 55, t, 1.0, { gain: 0.1, type: 'sine', attack: 0.04, glideTo: 82, glideTime: 0.6, send: 0.2 });
    crackle(g, t + 0.1, 14, 0.7, 1800, 0.05);
    [147, 220, 294].forEach((f, i) => voice(g, f, t + 0.55 + i * 0.06, 1.2, { gain: 0.032, type: 'triangle', attack: 0.07, send: 0.6 }));
    return;
  }
  if (element === 'air') {
    // air: a rising wind, light bells and an open chord (A, E, B)
    breath(g, t, 1.0, 0.06, 500, 4200, 0.6);
    [0, 0.12, 0.24, 0.38].forEach((d, i) => voice(g, 880 * Math.pow(1.26, i), t + d, 0.5, { gain: 0.022, type: 'sine', attack: 0.01, send: 0.8 }));
    [440, 659, 988].forEach((f, i) => voice(g, f, t + 0.55 + i * 0.05, 1.2, { gain: 0.028, type: 'sine', attack: 0.09, send: 0.75 }));
    return;
  }
  if (element === 'water') {
    breath(g, t, 0.9, 0.06, 300, 3000, 0.5);
    [0, 0.1, 0.2, 0.32, 0.45, 0.6].forEach((d, i) => {
      const f = 330 * Math.pow(1.19, i);
      voice(g, f, t + d, 0.2, { gain: 0.04, type: 'sine', attack: 0.003, glideTo: f * 1.9, glideTime: 0.09, send: 0.5 });
    });
    [330, 440, 494].forEach((f, i) => voice(g, f, t + 0.55 + i * 0.05, 1.1, { gain: 0.03, type: 'triangle', attack: 0.08, send: 0.7 }));
    return;
  }
  breath(g, t, 0.9, 0.08, 250, 2800, 0.3);
  voice(g, 98, t, 0.9, { gain: 0.08, type: 'triangle', attack: 0.05, glideTo: 392, glideTime: 0.8, send: 0.3 });
  crackle(g, t + 0.15, 22, 0.8, 3200, 0.05);
  [392, 494, 587].forEach((f, i) => voice(g, f, t + 0.6 + i * 0.05, 1.1, { gain: 0.032, type: 'triangle', attack: 0.06, send: 0.6 }));
}

// Plays an effect at time `t`. variant: element of the potion or form (changes the timbre).
export function playSfx(g: Graph, name: SfxName, t: number, variant?: ElementId): void {
  switch (name) {
    case 'bomb':
      // potion landing: a soft drop/bubble
      voice(g, 420, t, 0.3, { gain: 0.04, glideTo: 640, glideTime: 0.12, send: 0.4 });
      voice(g, 560, t + 0.08, 0.26, { gain: 0.022, glideTo: 780, glideTime: 0.1, send: 0.4 });
      break;
    case 'explosion':
      elementSound(g, variant ?? 'fire', t);
      break;
    case 'fizzle':
      // fire potion put out by water: a fading steam hiss + a drop
      breath(g, t, 0.7, 0.06, 3200, 500, 0.4);
      voice(g, 420, t + 0.05, 0.18, { gain: 0.04, type: 'sine', attack: 0.003, glideTo: 180, glideTime: 0.15, send: 0.4 });
      break;
    case 'pickup':
      // sininho
      voice(g, 784, t, 0.55, { gain: 0.034, attack: 0.008, send: 0.5 });
      voice(g, 1175, t + 0.06, 0.65, { gain: 0.02, attack: 0.008, send: 0.5 });
      break;
    case 'powerup':
      // arpejo ascendente, delicado
      [523, 659, 784, 1047].forEach((f, i) => {
        voice(g, f, t + i * 0.085, 0.7, { gain: 0.032, type: i % 2 ? 'triangle' : 'sine', attack: 0.012, send: 0.55 });
      });
      break;
    case 'hurt':
      // low, muffled thump (no harshness)
      voice(g, 150, t, 0.34, { gain: 0.06, glideTo: 92, glideTime: 0.3, send: 0.15 });
      breath(g, t, 0.2, 0.012, 500, 200, 0.1);
      break;
    case 'transform':
      transformSound(g, variant ?? 'fire', t);
      break;
    case 'formEnd':
      // the form fades: the same timbre, falling and fading out
      if (variant === 'earth') {
        voice(g, 110, t, 0.9, { gain: 0.06, type: 'sine', attack: 0.01, glideTo: 45, glideTime: 0.8, send: 0.2 });
        crackle(g, t, 8, 0.6, 1400, 0.035);
      } else if (variant === 'air') {
        breath(g, t, 0.9, 0.04, 3600, 400, 0.6);
        voice(g, 880, t, 0.6, { gain: 0.02, type: 'sine', attack: 0.01, glideTo: 440, glideTime: 0.5, send: 0.8 });
      } else if (variant === 'water') {
        breath(g, t, 0.8, 0.04, 2200, 300, 0.5);
        [0, 0.12, 0.26, 0.42].forEach((d, i) => voice(g, 700 - i * 110, t + d, 0.22, { gain: 0.03, type: 'sine', attack: 0.004, glideTo: 380 - i * 40, glideTime: 0.14, send: 0.5 }));
      } else {
        breath(g, t, 0.9, 0.05, 1800, 240, 0.4);
        voice(g, 220, t, 0.8, { gain: 0.05, type: 'triangle', attack: 0.01, glideTo: 70, glideTime: 0.7, send: 0.3 });
      }
      break;
    case 'flame':
      // Blaze: a short, warm burst of fire, with crackles
      breath(g, t, 0.5, 0.09, 2800, 500, 0.3);
      voice(g, 190, t, 0.4, { gain: 0.07, type: 'triangle', attack: 0.004, glideTo: 70, glideTime: 0.35, send: 0.25 });
      crackle(g, t + 0.03, 10, 0.4, 3400, 0.045);
      break;
    case 'bubble':
      // blown soap bubble: a soft puff and a rising "plink"
      breath(g, t, 0.35, 0.03, 700, 2600, 0.5);
      voice(g, 520, t + 0.05, 0.3, { gain: 0.035, type: 'sine', attack: 0.01, glideTo: 940, glideTime: 0.22, send: 0.6 });
      voice(g, 1040, t + 0.14, 0.4, { gain: 0.016, type: 'sine', attack: 0.01, send: 0.7 });
      break;
    case 'wall':
      // the salt wall rises: a low jolt and crackling crystals
      voice(g, 70, t, 0.35, { gain: 0.09, type: 'sine', attack: 0.004, glideTo: 48, glideTime: 0.25, send: 0.2 });
      crackle(g, t + 0.02, 12, 0.4, 3000, 0.05);
      break;
    case 'tick':
      // the copper clock takes a step: a dry gear click
      grain(g, t, 0.025, 0.05, 'bandpass', 2400, 3, 0.2);
      voice(g, 640, t, 0.06, { gain: 0.012, type: 'triangle', attack: 0.001, glideTo: 420, glideTime: 0.04, send: 0.1 });
      break;
    case 'hoot':
      // the owl marks the tile: two low "hoo"s, the second lower
      voice(g, 330, t, 0.3, { gain: 0.03, type: 'sine', attack: 0.03, glideTo: 290, glideTime: 0.25, send: 0.6 });
      voice(g, 262, t + 0.32, 0.4, { gain: 0.034, type: 'sine', attack: 0.03, glideTo: 220, glideTime: 0.35, send: 0.6 });
      break;
    case 'root':
      // Roo sinks into the earth: a low sliding rumble and gravel
      breath(g, t, 0.7, 0.07, 120, 700, 0.2);
      voice(g, 90, t, 0.7, { gain: 0.08, type: 'sine', attack: 0.02, glideTo: 50, glideTime: 0.6, send: 0.2 });
      crackle(g, t + 0.05, 10, 0.5, 1500, 0.04);
      break;
    case 'gust':
      // the gust: a puff that passes from one side to the other
      breath(g, t, 0.55, 0.08, 400, 3800, 0.5);
      voice(g, 330, t, 0.4, { gain: 0.02, type: 'sine', attack: 0.05, glideTo: 660, glideTime: 0.35, send: 0.7 });
      break;
    case 'pop':
      // the bubble pops: a dry snap and a tiny drop
      grain(g, t, 0.05, 0.07, 'bandpass', 2600, 2, 0.4);
      voice(g, 1500, t, 0.1, { gain: 0.04, type: 'sine', attack: 0.001, glideTo: 520, glideTime: 0.07, send: 0.5 });
      break;
    case 'door':
      // a chord that "opens" like a breath
      [392, 523, 659].forEach((f, i) => {
        voice(g, f, t + i * 0.05, 1.3, { gain: 0.028, attack: 0.16, send: 0.6 });
      });
      break;
  }
}

// Victory fanfare (end of the campaign).
export function winJingle(g: Graph, t: number): void {
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) => {
    voice(g, f, t + i * 0.27, 1.4, { gain: 0.042, attack: 0.012, send: 0.6 });
    voice(g, f * 1.5, t + i * 0.27, 1.0, { gain: 0.012, type: 'triangle', attack: 0.012, send: 0.6 });
  });
}

// Descending phrase, melancholic but soft (defeat).
export function gameOverJingle(g: Graph, t: number): void {
  [392, 349, 330, 262].forEach((f, i) => {
    voice(g, f, t + i * 0.5, 1.6, { gain: 0.04, attack: 0.05, send: 0.6 });
    voice(g, f / 2, t + i * 0.5, 1.6, { gain: 0.02, type: 'triangle', attack: 0.08, send: 0.4 });
  });
}
