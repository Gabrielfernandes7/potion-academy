// Icons of the four elements, drawn in SVG following the table of alchemical symbols
// (no emojis or external images). The elements are FIRE, AIR, WATER and EARTH:
//   FIRE  = upward triangle (△)
//   AIR   = upward triangle with a horizontal bar
//   WATER = downward triangle (▽)
//   EARTH = downward triangle with a horizontal bar
// Illuminated manuscript style: brown ink and watercolor slightly off the line. The "shaky" ink
// comes from the #rough filter, which the page must declare once (see ROUGH_FILTER).
import type { ElementId } from '../config';

const INK = '#3a2814';

// Filter that slightly warps the stroke, like quill ink. The page puts it in a hidden <svg>.
export const ROUGH_FILTER =
  '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
  '<filter id="rough" x="-10%" y="-10%" width="120%" height="120%">' +
  '<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="n"/>' +
  '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>' +
  '</filter></defs></svg>';

// Latin name, like the captions in manuscripts.
export const LATIN: Record<ElementId, string> = { fire: 'sulphur', water: 'mercurius', earth: 'sal', air: 'aer' };

const UP = 'M24 6 L8 32 L40 32 Z'; // upward triangle
const DOWN = 'M8 16 L40 16 L24 42 Z'; // downward triangle
const BAR_UP = 'M13.5 23 H34.5'; // bar cutting the upper triangle (at ~2/3 height)
const BAR_DOWN = 'M14 26 H34'; // bar cutting the lower triangle

// Each icon: the watercolor (shifted 1 px, as if painted off the line) and then the ink.
const PAINT: Record<ElementId, string> = {
  fire: '<g transform="translate(1.2 1)" opacity="0.92"><path d="' + UP + '" fill="#e8a23a" opacity="0.35"/></g>',
  water: '<g transform="translate(1.2 1)" opacity="0.92"><path d="' + DOWN + '" fill="#6fa3c4" opacity="0.35"/></g>',
  earth: '<g transform="translate(1.2 1)" opacity="0.92"><path d="' + DOWN + '" fill="#7aa05a" opacity="0.35"/></g>',
  air: '<g transform="translate(1.2 1)" opacity="0.92"><path d="' + UP + '" fill="#8d84b5" opacity="0.35"/></g>',
};

const LINES: Record<ElementId, string> = {
  fire: `<path d="${UP}"/>`,
  water: `<path d="${DOWN}"/>`,
  earth: `<path d="${DOWN}"/><path d="${BAR_DOWN}"/>`,
  air: `<path d="${UP}"/><path d="${BAR_UP}"/>`,
};

/** The SVG icon (text), at the requested size in px. Careful: fixed strings only, no outside data. */
export function elementIconSvg(element: ElementId, size = 32): string {
  return (
    `<svg class="el-icon el-${element}" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false">` +
    `<g filter="url(#rough)">${PAINT[element]}` +
    `<g fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${LINES[element]}</g></g></svg>`
  );
}
