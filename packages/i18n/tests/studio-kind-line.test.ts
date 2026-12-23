import type { KindLine, RoofBecame } from '@raylinea/domain';
import { UI_LANGUAGES } from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { kindLineWords, roofBecameStatus } from '../src/copy/studio-roof-kinds';
import { createTranslator } from '../src/runtime';

const ROOF_1 = { kind: 'roof', number: 1 } as const;
const metres = (value: number) => `${value.toFixed(1)} m`;

/** A roof just closed, as the roof step says it: a stair room standing on Roof 1 by default. */
function became(over: Partial<RoofBecame>): RoofBecame {
  return {
    roof: 1,
    id: 'r2',
    place: 'inside',
    is: 'stair_room',
    on: 0,
    name: { kind: 'stair_room', with: 1 },
    beside: ROOF_1,
    aboveM: null,
    choices: ['stair_room', 'upper_floor'],
    joinWith: null,
    across: false,
    toCheck: true,
    ...over,
  };
}

const lineOf = (roofBecame: RoofBecame, joined: KindLine['joined'] = null): KindLine => ({
  roof: 1,
  became: roofBecame,
  joined,
  chips: [{ choice: roofBecame.is, lit: true }],
});

describe('kindLineWords — the line after a roof closes asks its kind in one line', () => {
  it.each([
    ['a storey above', became({ is: 'upper_floor', aboveM: 3 }), 'Upper floor? A storey above'],
    [
      'a shed on posts, its height',
      became({ is: 'open_shed', aboveM: 2.5 }),
      'Open shed? 2.5 m above Roof 1 · on posts',
    ],
    ['a stair room, its height', became({ aboveM: 2.4 }), 'Stair room? 2.4 m above Roof 1'],
    ['no height yet: the kind alone', became({ aboveM: null }), 'Stair room?'],
    ['partly over', became({ place: 'partly_over', aboveM: 2 }), 'Stair room? Partly over Roof 1'],
    ['across both arms', became({ across: true, aboveM: 2 }), 'Stair room? Over both arms'],
    [
      'a building beside: its kind, never its number',
      became({ is: 'building', name: { kind: 'roof', number: 2 }, place: 'beside' }),
      'Building? Shares Roof 1’s edge',
    ],
    ['standing apart: the kind alone', became({ is: 'building', beside: null }), 'Building?'],
  ])('%s', async (_case, roofBecame, line) => {
    const { t } = await createTranslator('en');
    expect(kindLineWords(t, lineOf(roofBecame), metres).line).toBe(line);
  });

  it('a roof joined with another says the join, with no question', async () => {
    const { t } = await createTranslator('en');
    expect(kindLineWords(t, lineOf(became({}), ROOF_1), metres).line).toBe('Joined with Roof 1');
  });

  it('no language says "to check" after the question mark, which already asks it', async () => {
    const cases = [
      became({ is: 'upper_floor', aboveM: 3 }),
      became({ is: 'open_shed', aboveM: 2.5 }),
      became({ place: 'partly_over', aboveM: 2 }),
      became({ across: true, aboveM: 2 }),
    ];
    for (const language of UI_LANGUAGES) {
      const { t } = await createTranslator(language);
      // The status's own "· to check", as this language says it: the asked line drops it.
      const toCheck = t({ id: '{facts} · to check' }, { facts: 'F' })
        .replace('F', '')
        .replace('·', '')
        .trim();
      expect(toCheck.length, language).toBeGreaterThan(0);
      for (const roofBecame of cases) {
        const line = kindLineWords(t, lineOf(roofBecame), metres).line;
        expect(line, language).toContain('?');
        expect(line, language).not.toContain(toCheck);
      }
    }
  });

  it.each([
    [
      'a storey above waits for a look',
      became({ is: 'upper_floor', aboveM: 3 }),
      'A storey above · to check',
    ],
    [
      'a building beside does not',
      became({ is: 'building', place: 'beside' }),
      'Shares Roof 1’s edge',
    ],
    ['beside, with no height yet, only waits', became({ aboveM: null }), 'Check it on site.'],
    [
      'with no height and nothing to check, says nothing',
      became({ aboveM: null, toCheck: false }),
      null,
    ],
  ])('the status reads the same facts: %s', async (_case, roofBecame, status) => {
    const { t } = await createTranslator('en');
    expect(roofBecameStatus(t, roofBecame, metres)).toBe(status);
  });
});
