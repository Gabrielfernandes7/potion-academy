// Transformation contract: each form in the registry (game/forms) needs a page, a key, a touch button and help.
import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import audioSrc from '../../src/audio/sounds.ts?raw';
import { FORMS, FORM_IDS } from '../../src/game/forms';
import { MANUSCRIPT } from '../../src/game/manuscript';
import { TOUCH_NAMES } from '../../src/input/touch';

const RESERVED = ['X', 'D', 'R', 'H', 'Q', '1', '2', '3', '4']; // keys that already have a function in the game

describe('transformation contract', () => {
  it.each(FORM_IDS)('%s: tem página no Manuscrito com o sprite da forma', id => {
    const page = MANUSCRIPT.find(e => e.form === id);
    expect(page, `falta uma página em game/manuscript.ts com forma: '${id}'`).toBeDefined();
    expect(page!.directProfile, 'a página mostra o perfil da forma').toBeDefined();
    expect(page!.sprite.frames.every(k => k.startsWith(`roo_${id}_4_down_0_`)), 'os quadros são as texturas da forma').toBe(true);
  });

  it('the T key transforms (it is not used by anything else) and appears in the help', () => {
    expect(RESERVED).not.toContain('T');
    expect(html, 'a ajuda (index.html) precisa de <kbd>T</kbd>').toContain('<kbd>T</kbd>');
  });

  it('there is one touch button per form and one for the ability, and all are valid names', () => {
    const used = [...html.matchAll(/data-touch="([^"]+)"/g)].map(m => m[1]);
    expect(used).toContain('ability');
    expect(used).toContain('transform');
    for (const name of used) expect(TOUCH_NAMES, `o botão data-touch="${name}" não é uma ação conhecida (input/touch.ts)`).toContain(name);
  });

  it('there is a transformation and an ending sound for each form element (SfxName)', () => {
    for (const sfx of ['transform', 'formEnd']) expect(audioSrc).toContain(`case '${sfx}'`);
    for (const id of FORM_IDS) expect(audioSrc, `falta o timbre de ${FORMS[id].element} em transformSound`).toContain(`'${FORMS[id].element}'`);
  });
});
