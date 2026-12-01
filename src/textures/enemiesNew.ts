// The new enemies (drawn by code, 40 px, dark outline to read on light and dark floors): living
// lantern (fire), copper clock, salt mole and wax sentinel (earth), scriptorium owl (air), mercury
// slime (water), barn rat (earth) and cauldron salamander (fire, friendly). Nothing cross-shaped (CLAUDE.md content rule).
import type Phaser from 'phaser';
import type { MakeFn } from './make';

type Graphics = Phaser.GameObjects.Graphics;

const OUT = 0x1c1410; // everyone's outline

export function drawNewEnemies(make: MakeFn): void {
  // Living lantern: a brass oil lamp hanging by its ring, with a flame spirit with a lively face inside the glass.
  // Everything fits in the 40 px (the swaying flame is the one inside the glass; in the second frame it leans and blinks).
  const lantern = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    g.fillStyle(0x000000, 0.25); g.fillEllipse(c, T - 3, 24, 5);
    // ring for holding
    g.lineStyle(3, OUT); g.beginPath(); g.arc(c, 7, 5, Math.PI, 0, false); g.strokePath();
    g.lineStyle(1.4, 0xd8a93c); g.beginPath(); g.arc(c, 7, 5, Math.PI, 0, false); g.strokePath();
    // brass lid (trapezoid) with the chimney
    g.fillStyle(OUT); g.fillRoundedRect(c - 6, 6, 12, 7, 2); g.fillRoundedRect(c - 13, 11, 26, 6, 2);
    g.fillStyle(0xb58a2f); g.fillRect(c - 5, 7, 10, 5); g.fillRect(c - 12, 12, 24, 4);
    g.fillStyle(0xe6c15a); g.fillRect(c - 12, 12, 24, 1.4); g.fillRect(c - 4, 7, 8, 1.2);
    g.fillStyle(0x7d5c1d); g.fillRect(c + 6, 13.4, 6, 2.6);
    // glass, with the warm glow from inside
    g.fillStyle(OUT); g.fillRect(c - 11, 16, 22, 16);
    g.fillStyle(0x5a3a22); g.fillRect(c - 10, 17, 20, 14);
    g.fillStyle(0xe58a3a, 0.55); g.fillEllipse(c, 24, 20, 18);
    // the spirit: a pointed flame drop, light core and face
    const lean = v === 1 ? 2 : v === 2 ? -2 : 0; // the flame leans to one side, to the other and back
    g.fillStyle(OUT); g.fillTriangle(c + lean, 11, c - 7, 26, c + 7, 26); g.fillEllipse(c, 24.5, 17, 14);
    g.fillStyle(0xe8501f); g.fillTriangle(c + lean, 13, c - 6, 25, c + 6, 25); g.fillEllipse(c, 24.5, 15, 12);
    g.fillStyle(0xffa94d); g.fillTriangle(c + lean, 16, c - 4.6, 25, c + 4.6, 25); g.fillEllipse(c, 25.5, 11, 8.5);
    g.fillStyle(0xfff0b0); g.fillEllipse(c, 27, 6.4, 4.4);
    // eyes (they blink in the second frame) and a crooked smile
    g.fillStyle(OUT);
    if (v === 1) { g.fillRect(c - 5, 23.4, 3.4, 1.4); g.fillRect(c + 1.6, 23.4, 3.4, 1.4); }
    else { g.fillEllipse(c - 3.4, 23.6, 2.8, 4); g.fillEllipse(c + 3.4, 23.6, 2.8, 4); g.fillStyle(0xffffff); g.fillCircle(c - 3.8, 22.6, 0.7); g.fillCircle(c + 3, 22.6, 0.7); }
    g.fillStyle(OUT); g.fillRect(c - 2, 28, 4, 1.2);
    // glass frame (brass bars) on top
    g.fillStyle(0xb58a2f); g.fillRect(c - 11, 16, 2, 16); g.fillRect(c + 9, 16, 2, 16);
    // brass base and feet
    g.fillStyle(OUT); g.fillRoundedRect(c - 13, 31, 26, 6, 2); g.fillRect(c - 10, 36, 5, 3); g.fillRect(c + 5, 36, 5, 3);
    g.fillStyle(0xb58a2f); g.fillRect(c - 12, 32, 24, 4); g.fillRect(c - 9, 36, 3, 2); g.fillRect(c + 6, 36, 3, 2);
    g.fillStyle(0xe6c15a); g.fillRect(c - 12, 32, 24, 1.2);
    g.fillStyle(0x7d5c1d); g.fillRect(c + 6, 34, 6, 2);
  };

  // Copper clock: a bronze automaton, a gear body, a dial on the chest and short legs.
  const clock = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    g.fillStyle(0x000000, 0.25); g.fillEllipse(c, T - 4, 26, 6);
    // pernas
    g.fillStyle(OUT); g.fillRect(c - 11, T - 10, 8, 8); g.fillRect(c + 3, T - 10, 8, 8);
    g.fillStyle(0x8a5a2a); g.fillRect(c - 10, T - 9, 6, 6); g.fillRect(c + 4, T - 9, 6, 6);
    // corpo
    g.fillStyle(OUT); g.fillRoundedRect(c - 14, 8, 28, 26, 4);
    g.fillStyle(0xb87333); g.fillRoundedRect(c - 13, 9, 26, 24, 3);
    g.fillStyle(0xd99a5b); g.fillRect(c - 12, 10, 24, 3);
    g.fillStyle(0x8a5a2a); g.fillRect(c + 6, 13, 6, 19);
    // mostrador (rosto)
    g.fillStyle(OUT); g.fillCircle(c, 19, 9.5);
    g.fillStyle(0xf3ead0); g.fillCircle(c, 19, 8.4);
    g.lineStyle(1.4, OUT);
    g.beginPath(); g.moveTo(c, 19);
    if (v === 1) { g.lineTo(c + 4.5, 15); g.moveTo(c, 19); g.lineTo(c + 3, 23); } else { g.lineTo(c, 13.5); g.moveTo(c, 19); g.lineTo(c + 4, 21); }
    g.strokePath();
    for (const [dx, dy] of [[0, -7], [7, 0], [0, 7], [-7, 0]]) { g.fillStyle(OUT); g.fillRect(c + dx - 0.7, 19 + dy - 0.7, 1.4, 1.4); }
    g.fillStyle(0xd6452f); g.fillCircle(c, 19, 1.2);
    // screw eyes above the dial and gears on the sides
    g.fillStyle(OUT); g.fillRect(c - 7, 11, 3, v === 2 ? 1.4 : 3); g.fillRect(c + 4, 11, 3, v === 2 ? 1.4 : 3);
    if (v !== 2) { g.fillStyle(0xffd54f); g.fillRect(c - 6.5, 11.5, 2, 2); g.fillRect(c + 4.5, 11.5, 2, 2); }
    for (const gx of [c - 16, c + 16]) {
      g.fillStyle(OUT); g.fillCircle(gx, 22, 4.6);
      g.fillStyle(0x8a5a2a); g.fillCircle(gx, 22, 3.6);
      g.fillStyle(OUT); g.fillCircle(gx, 22, 1.3);
    }
    // winding key on top of the head: during the pause, it turns sideways (it is winding itself up)
    if (v === 2) {
      g.fillStyle(OUT); g.fillRect(c - 8, 3, 16, 3); g.fillCircle(c - 8, 4.5, 2.4); g.fillCircle(c + 8, 4.5, 2.4);
      g.fillStyle(0xd99a5b); g.fillCircle(c - 8, 4.5, 1.4); g.fillCircle(c + 8, 4.5, 1.4); g.fillRect(c - 7, 4, 14, 1.2);
    } else {
      g.fillStyle(OUT); g.fillRect(c - 1.5, 3, 3, 6); g.fillCircle(c - 3, 3, 2.4); g.fillCircle(c + 3, 3, 2.4);
      g.fillStyle(0xd99a5b); g.fillCircle(c - 3, 3, 1.4); g.fillCircle(c + 3, 3, 1.4);
    }
  };

  // Salt mole: bluish-gray body sprinkled with salt crystals, pinkish snout and wide claws.
  const mole = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    g.fillStyle(0x000000, 0.25); g.fillEllipse(c, T - 4, 26, 6);
    // little mound of earth at the feet
    g.fillStyle(0x5d4228); g.fillEllipse(c, T - 6, 30, 9);
    g.fillStyle(0x8d6e43); g.fillEllipse(c - 5, T - 8, 12, 5); g.fillEllipse(c + 8, T - 7, 9, 4);
    // corpo
    g.fillStyle(OUT); g.fillEllipse(c, 21, 28, 24);
    g.fillStyle(0x6f7c8f); g.fillEllipse(c, 21, 26, 22);
    g.fillStyle(0x8f9db0); g.fillEllipse(c - 3, 18, 16, 12);
    // salt crystals on the back
    for (const [dx, dy, s] of [[-8, 11, 3], [0, 8, 3.6], [8, 11, 3]] as Array<[number, number, number]>) {
      g.fillStyle(OUT); g.fillTriangle(c + dx, dy - s - 1, c + dx - s - 1, dy + 2, c + dx + s + 1, dy + 2);
      g.fillStyle(0xf6f2e2); g.fillTriangle(c + dx, dy - s, c + dx - s, dy + 1, c + dx + s, dy + 1);
    }
    // focinho
    const up = v === 1 ? -1.5 : 0; // fareja: o focinho sobe e desce
    g.fillStyle(OUT); g.fillEllipse(c, 27 + up, 14, 10);
    g.fillStyle(0xe8a7a0); g.fillEllipse(c, 27 + up, 12, 8);
    g.fillStyle(OUT); g.fillCircle(c, 25 + up, 2.2);
    g.fillStyle(0xffd0cb); g.fillCircle(c - 0.6, 24.4 + up, 0.7);
    // tiny little eyes
    g.fillStyle(OUT); g.fillCircle(c - 7, 19, 1.8); g.fillCircle(c + 7, 19, 1.8);
    g.fillStyle(0xffffff); g.fillCircle(c - 7.4, 18.5, 0.6); g.fillCircle(c + 6.6, 18.5, 0.6);
    // garras largas
    for (const gx of [c - 14, c + 14]) {
      g.fillStyle(OUT); g.fillEllipse(gx, 29, 9, 8);
      g.fillStyle(0xe8a7a0); g.fillEllipse(gx, 29, 7, 6);
      g.fillStyle(0xf6f2e2); g.fillRect(gx - 3, 31, 1.6, 3); g.fillRect(gx, 31.4, 1.6, 3); g.fillRect(gx + 2.6, 31, 1.6, 3);
    }
  };

  // Scriptorium owl: dark brown feathers with creamy tips, big golden eyes, ear tufts and a little book in the talons.
  const owl = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    g.fillStyle(0x000000, 0.2); g.fillEllipse(c, T - 3, 20, 5);
    // open wings, behind the body
    const wy = v === 2 ? 15 : 22; // aiming: the wings rise
    g.fillStyle(OUT); g.fillEllipse(c - 15, wy, 12, 22); g.fillEllipse(c + 15, wy, 12, 22);
    g.fillStyle(0x4f3626); g.fillEllipse(c - 15, wy, 10, 20); g.fillEllipse(c + 15, wy, 10, 20);
    g.fillStyle(0x9a7458); g.fillRect(c - 18, wy - 8, 2, 14); g.fillRect(c + 16, wy - 8, 2, 14);
    // corpo
    g.fillStyle(OUT); g.fillEllipse(c, 23, 24, 28);
    g.fillStyle(0x74503c); g.fillEllipse(c, 23, 22, 26);
    g.fillStyle(0xf0e2c4); g.fillEllipse(c, 28, 14, 14);
    // chest stripes
    g.fillStyle(0x74503c);
    for (let i = 0; i < 3; i++) g.fillRect(c - 4, 25 + i * 3.4, 8, 1.4);
    // ear tufts
    g.fillStyle(OUT); g.fillTriangle(c - 11, 6, c - 4, 12, c - 12, 14); g.fillTriangle(c + 11, 6, c + 4, 12, c + 12, 14);
    g.fillStyle(0x4f3626); g.fillTriangle(c - 10, 8, c - 5, 12, c - 11, 13); g.fillTriangle(c + 10, 8, c + 5, 12, c + 11, 13);
    // olhos grandes
    g.fillStyle(OUT); g.fillCircle(c - 5.5, 16, 6); g.fillCircle(c + 5.5, 16, 6);
    if (v === 1) { // piscando
      g.fillStyle(0x74503c); g.fillCircle(c - 5.5, 16, 5); g.fillCircle(c + 5.5, 16, 5);
      g.fillStyle(OUT); g.fillRect(c - 9.5, 16, 8, 1.6); g.fillRect(c + 1.5, 16, 8, 1.6);
    } else {
      const big = v === 2 ? 1.5 : 0; // mirando: olhos arregalados e dourados, brilhando
      g.fillStyle(0xf8ecc8); g.fillCircle(c - 5.5, 16, 5 + big * 0.4); g.fillCircle(c + 5.5, 16, 5 + big * 0.4);
      g.fillStyle(v === 2 ? 0xffd54f : 0xf2a900); g.fillCircle(c - 5.5, 16, 3.4 + big * 0.5); g.fillCircle(c + 5.5, 16, 3.4 + big * 0.5);
      g.fillStyle(OUT); g.fillCircle(c - 5.5, 16, v === 2 ? 1.1 : 1.8); g.fillCircle(c + 5.5, 16, v === 2 ? 1.1 : 1.8);
      g.fillStyle(0xffffff); g.fillCircle(c - 6.2, 15.2, 0.7); g.fillCircle(c + 4.8, 15.2, 0.7);
    }
    // bico
    g.fillStyle(OUT); g.fillTriangle(c - 2.6, 19, c + 2.6, 19, c, 24);
    g.fillStyle(0xe0a030); g.fillTriangle(c - 1.8, 19.4, c + 1.8, 19.4, c, 22.8);
    // feet with talons
    g.fillStyle(OUT); g.fillRect(c - 8, T - 8, 6, 5); g.fillRect(c + 2, T - 8, 6, 5);
    g.fillStyle(0xe0a030); g.fillRect(c - 7, T - 7, 4, 3); g.fillRect(c + 3, T - 7, 4, 3);
  };

  // Mercury slime: a drop of quicksilver, with metallic reflections, narrow cold eyes, loose droplets and a
  // metal puddle at the feet. In the second frame the drop stretches and flattens (breathes).
  const slime = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    const MOUT = 0x2a3550;
    const f = v === 1 ? 1 : 0;
    const ry = f === 0 ? 13 : 11;
    const tip = f === 0 ? 4 : 7;
    const cy = f === 0 ? 24 : 26;
    g.fillStyle(MOUT, 0.45); g.fillEllipse(c, T - 4, 28, 6);
    g.fillStyle(0x93a3bd, 0.9); g.fillEllipse(c, T - 4, 24, 4);
    // gotinhas soltas
    for (const [x, y, r] of [[6, 33, 2.6], [34, 34, 2.1]] as const) {
      g.fillStyle(MOUT); g.fillCircle(x, y, r + 1); g.fillStyle(0xaebbd0); g.fillCircle(x, y, r); g.fillStyle(0xffffff); g.fillRect(x - 1, y - 1, 1, 1);
    }
    // drop-shaped body: outline, silver, lower shadow and reflections
    g.fillStyle(MOUT); g.fillEllipse(c, cy, 27, ry * 2 + 2); g.fillTriangle(c, tip - 1, c - 8, cy - 4, c + 8, cy - 4);
    g.fillStyle(0xaebbd0); g.fillEllipse(c, cy, 25, ry * 2); g.fillTriangle(c, tip + 1, c - 7, cy - 4, c + 7, cy - 4);
    g.fillStyle(0x7686a3); g.fillEllipse(c + 4, cy + 5, 17, ry); // sombra
    g.fillStyle(0x56658a); g.fillEllipse(c, cy + ry - 2, 20, 4); // borda escura embaixo (metal)
    g.fillStyle(0xe3ebf7); g.fillRect(c + 8, cy - 3, 2, 7); // light bounced from the side
    g.fillStyle(0xffffff); g.fillRect(c - 9, cy - 8, 3, 8); g.fillRect(c - 8, cy - 11, 2, 2); // metal glint
    // olhos estreitos e frios
    g.fillStyle(0x1a2238); g.fillRect(c - 7, cy - 1, 5, 3); g.fillRect(c + 2, cy - 1, 5, 3);
    g.fillStyle(0xd9f3ff); g.fillRect(c - 6, cy - 1, 1, 1); g.fillRect(c + 3, cy - 1, 1, 1);
    g.fillStyle(0x1a2238); g.fillRect(c - 3, cy + 5, 6, 1);
  };

  // Wax sentinel: a walking candle. The body is the candle stub, narrower, with a head of melted wax
  // wider at the top, from which wax runs down the sides in drops of different lengths (that is what reads as
  // "wax", not as a robot); two sunken amber eyes, the lit wick on top and a brass saucer as a shield.
  // The feet melt into the puddle. Everything fits in the 40 px: in the second frame the flame leans and the drops run down.
  const sentinel = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    const WAX = 0xf3e7bd, LIGHT = 0xfffbe8, SHADE = 0xd6c186, DEEP = 0xb7a56f, BRASS = 0xb58a2f, BRASS_L = 0xe6c15a;
    const drip = v === 1 ? 1.5 : 0;
    // wax puddle at the feet (the body melts into it)
    g.fillStyle(0x000000, 0.25); g.fillEllipse(c, T - 2.5, 30, 5);
    g.fillStyle(DEEP); g.fillEllipse(c, T - 4, 28, 6.5);
    g.fillStyle(SHADE); g.fillEllipse(c - 1, T - 4.6, 22, 4.4);
    // widened base of the stub
    g.fillStyle(OUT); g.fillRoundedRect(c - 11, 31, 22, 6, 3);
    g.fillStyle(WAX); g.fillRoundedRect(c - 10, 32, 20, 4, 2);
    g.fillStyle(SHADE); g.fillRect(c + 4, 32, 6, 4);
    // candle stub (narrower than the head)
    g.fillStyle(OUT); g.fillRoundedRect(c - 9, 17, 18, 17, 3);
    g.fillStyle(WAX); g.fillRoundedRect(c - 8, 18, 16, 15, 2);
    g.fillStyle(SHADE); g.fillRect(c + 3, 19, 5, 13);
    g.fillStyle(LIGHT); g.fillRect(c - 6.5, 19, 2, 11);
    // a brass ring in the middle of the stub (the shield's brass saucer is the other brass)
    g.fillStyle(OUT); g.fillRect(c - 9, 27, 18, 3);
    g.fillStyle(BRASS); g.fillRect(c - 8, 27.8, 16, 1.4); g.fillStyle(BRASS_L); g.fillRect(c - 8, 27.8, 16, 0.8);
    // right arm: a wax stub with a drop
    g.fillStyle(OUT); g.fillRoundedRect(c + 8, 22, 7, 11 + drip, 3);
    g.fillStyle(WAX); g.fillRoundedRect(c + 9, 23, 5, 9 + drip, 2.2); g.fillStyle(SHADE); g.fillRect(c + 12, 24, 2, 7 + drip);
    // left arm: the brass saucer as a shield, with a tiny candle stub in the middle
    g.fillStyle(OUT); g.fillCircle(c - 14, 27, 6);
    g.fillStyle(BRASS); g.fillCircle(c - 14, 27, 5); g.fillStyle(BRASS_L); g.fillCircle(c - 15, 25.6, 2.4);
    g.fillStyle(0x7d5c1d); g.fillCircle(c - 13.5, 28.4, 2.2); g.fillStyle(WAX); g.fillCircle(c - 14, 27, 1.2);
    // melted wax head: wider than the stub, with drops running down the sides in different lengths
    const drops: ReadonlyArray<readonly [number, number, number]> = [[-10.5, 12, 3.4], [-7.4, 7, 2.8], [8.4, 9, 3], [11, 5, 2.6]]; // [x, comprimento, largura]
    for (const [dx, len, w] of drops) {
      g.fillStyle(OUT); g.fillRoundedRect(c + dx - w / 2 - 1, 15, w + 2, len + 2 + drip, 2);
    }
    g.fillStyle(OUT); g.fillRoundedRect(c - 12, 7, 24, 12, 6);
    for (const [dx, len, w] of drops) {
      g.fillStyle(WAX); g.fillRoundedRect(c + dx - w / 2, 15, w, len + 1 + drip, 1.5);
      g.fillStyle(SHADE); g.fillRect(c + dx + w / 2 - 0.9, 16, 0.9, len - 1 + drip);
    }
    g.fillStyle(WAX); g.fillRoundedRect(c - 11, 8, 22, 10, 5);
    g.fillStyle(SHADE); g.fillRect(c + 5, 10, 6, 7); g.fillStyle(LIGHT); g.fillRect(c - 8, 9, 6, 1.6);
    // the head merges into the stub (no dark line between the two)
    g.fillStyle(WAX); g.fillRect(c - 7.6, 17, 15.2, 5); g.fillStyle(SHADE); g.fillRect(c + 3, 17, 4.6, 5); g.fillStyle(LIGHT); g.fillRect(c - 6.5, 17, 2, 5);
    // face: two sunken amber eyes and a small serious mouth
    for (const ex of [c - 4.2, c + 4.2]) {
      g.fillStyle(OUT); g.fillEllipse(ex, 13.4, 5.6, 6.2);
      g.fillStyle(0xffc34d); g.fillEllipse(ex, 13.6, 3.4, 4); g.fillStyle(0xfff0b0); g.fillRect(ex - 1.2, 12.2, 1.3, 1.3);
    }
    g.fillStyle(OUT); g.fillRect(c - 2, 17, 4, 1);
    // wick and flame (the flame leans in the second frame)
    const lean = v === 1 ? 1.6 : 0;
    g.fillStyle(OUT); g.fillRect(c - 1, 4.4, 2, 4.4);
    g.fillStyle(OUT); g.fillTriangle(c + lean, -1.6, c - 4.6, 6.6, c + 4.6, 6.6);
    g.fillStyle(0xe8501f); g.fillTriangle(c + lean, -0.4, c - 3.6, 6.2, c + 3.6, 6.2);
    g.fillStyle(0xffa94d); g.fillTriangle(c + lean, 1.4, c - 2.3, 6.2, c + 2.3, 6.2);
    g.fillStyle(0xfff0b0); g.fillTriangle(c + lean * 0.6, 3.4, c - 1, 6.2, c + 1, 6.2);
  };

  // Barn rat: straw-colored, with big pink ears and a long tail; in the second frame it twitches its snout.
  const rat = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    g.fillStyle(0x000000, 0.22); g.fillEllipse(c, T - 4, 22, 5);
    // cauda
    g.lineStyle(2, OUT); g.beginPath(); g.moveTo(c - 10, T - 9); g.lineTo(c - 17, T - 7); g.lineTo(c - 18, T - 13); g.strokePath();
    g.lineStyle(1, 0xe8a7a0); g.beginPath(); g.moveTo(c - 10, T - 9); g.lineTo(c - 17, T - 7); g.lineTo(c - 18, T - 13); g.strokePath();
    // corpo
    g.fillStyle(OUT); g.fillEllipse(c, T - 12, 24, 16);
    g.fillStyle(0xd6b46e); g.fillEllipse(c, T - 12, 22, 14);
    g.fillStyle(0xfbeccb); g.fillEllipse(c + 1, T - 9, 14, 7);
    // head and ears
    g.fillStyle(OUT); g.fillCircle(c + 9, T - 17, 7); g.fillCircle(c + 4, T - 23, 5); g.fillCircle(c + 13, T - 23, 5);
    g.fillStyle(0xd6b46e); g.fillCircle(c + 9, T - 17, 6);
    g.fillStyle(0xe8a7a0); g.fillCircle(c + 4, T - 23, 3.6); g.fillCircle(c + 13, T - 23, 3.6);
    // focinho, olho e bigodes
    const nose = v === 1 ? 1.2 : 0;
    g.fillStyle(OUT); g.fillCircle(c + 15.5 + nose, T - 16, 2); g.fillCircle(c + 10, T - 19, 1.6);
    g.fillStyle(0xe8a7a0); g.fillCircle(c + 15.5 + nose, T - 16, 1.2);
    g.fillStyle(0xffffff); g.fillCircle(c + 9.6, T - 19.4, 0.5);
    g.lineStyle(1, OUT); g.beginPath(); g.moveTo(c + 14, T - 15); g.lineTo(c + 19, T - 13 + nose); g.moveTo(c + 14, T - 17); g.lineTo(c + 19, T - 18 - nose); g.strokePath();
    // patinhas
    g.fillStyle(OUT); g.fillRect(c - 6, T - 7, 4, 4); g.fillRect(c + 4, T - 7, 4, 4);
    g.fillStyle(0xe8a7a0); g.fillRect(c - 5, T - 6, 2, 2); g.fillRect(c + 5, T - 6, 2, 2);
  };

  // Cauldron salamander: an ember-orange gecko, fire spots, sleepy eyes and a curled tail.
  const salamander = (g: Graphics, T: number, v: 0 | 1 | 2 = 0): void => {
    const c = T / 2;
    g.fillStyle(0x000000, 0.22); g.fillEllipse(c, T - 4, 28, 6);
    g.fillStyle(0x6a3a22, 0.5); g.fillEllipse(c, T - 5, 34, 8); // pedra quente
    // cauda enrolada
    g.lineStyle(5, OUT); g.beginPath(); g.arc(c - 11, T - 12, 7, 0.3, Math.PI * 1.7, false); g.strokePath();
    g.lineStyle(3, 0xe8782a); g.beginPath(); g.arc(c - 11, T - 12, 7, 0.3, Math.PI * 1.7, false); g.strokePath();
    // corpo
    g.fillStyle(OUT); g.fillEllipse(c + 2, T - 13, 26, 15);
    g.fillStyle(0xf08a35); g.fillEllipse(c + 2, T - 13, 24, 13);
    g.fillStyle(0xffc46b); g.fillEllipse(c + 4, T - 10, 15, 6);
    // ember spots
    g.fillStyle(0xd6452f); g.fillCircle(c - 2, T - 16, 1.7); g.fillCircle(c + 5, T - 17, 1.7); g.fillCircle(c + 11, T - 15, 1.4);
    // head
    g.fillStyle(OUT); g.fillEllipse(c + 14, T - 15, 14, 11);
    g.fillStyle(0xf08a35); g.fillEllipse(c + 14, T - 15, 12, 9);
    // olho sonolento (o segundo quadro abre)
    g.fillStyle(OUT); g.fillCircle(c + 16, T - 17, 2.2);
    if (v === 1) { g.fillStyle(0xffe08a); g.fillCircle(c + 16, T - 17, 1.4); g.fillStyle(OUT); g.fillCircle(c + 16.3, T - 17, 0.7); }
    else { g.fillStyle(0xf08a35); g.fillRect(c + 13.8, T - 18.4, 4.4, 1.5); }
    // patinhas
    g.fillStyle(OUT); for (const px of [c - 4, c + 8]) { g.fillRect(px, T - 8, 4, 4); }
    g.fillStyle(0xf08a35); for (const px of [c - 3, c + 9]) { g.fillRect(px, T - 7, 2, 2); }
    // spark in the air
    g.fillStyle(0xffd27a); g.fillRect(c + 2, v === 1 ? T - 30 : T - 27, 2, 2);
  };

  // Each creature has two idle frames (the flame sways, the clock hands move, the mole sniffs, the owl blinks) and
  // a state frame: the clock winding up during the pause and the owl aiming.
  make('enemy_lantern', (g, T) => lantern(g, T, 0));
  make('enemy_lantern_1', (g, T) => lantern(g, T, 1));
  make('enemy_lantern_2', (g, T) => lantern(g, T, 2));
  make('enemy_clock', (g, T) => clock(g, T, 0));
  make('enemy_clock_1', (g, T) => clock(g, T, 1));
  make('enemy_clock_pause', (g, T) => clock(g, T, 2));
  make('enemy_mole', (g, T) => mole(g, T, 0));
  make('enemy_mole_1', (g, T) => mole(g, T, 1));
  make('enemy_owl', (g, T) => owl(g, T, 0));
  make('enemy_owl_1', (g, T) => owl(g, T, 1));
  make('enemy_owl_aim', (g, T) => owl(g, T, 2));
  make('enemy_slime', (g, T) => slime(g, T, 0));
  make('enemy_slime_1', (g, T) => slime(g, T, 1));
  make('enemy_sentinel', (g, T) => sentinel(g, T, 0));
  make('enemy_sentinel_1', (g, T) => sentinel(g, T, 1));
  make('enemy_rat', (g, T) => rat(g, T, 0));
  make('enemy_rat_1', (g, T) => rat(g, T, 1));
  make('enemy_salamander', (g, T) => salamander(g, T, 0));
  make('enemy_salamander_1', (g, T) => salamander(g, T, 1));
}
