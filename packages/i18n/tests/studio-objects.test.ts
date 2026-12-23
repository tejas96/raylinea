import { describe, expect, it } from 'vitest';
import { studioObjectsWords } from '../src/copy/studio-objects';
import { createTranslator } from '../src/runtime';

/** A kind's name inside the Objects step's sentences (frame 7). */
describe('a kind named in a sentence', async () => {
  const words = studioObjectsWords((await createTranslator('en')).t);

  it.each([
    ['a common word starts small', 'water_tank', 'Place the water tank'],
    ['a short form keeps its capitals', 'ac_unit', 'Place the AC unit'],
    ['a longer short form keeps them too', 'hvac', 'Place the HVAC unit'],
  ] as const)('%s', (_rule, kind, line) => {
    expect(words.objectsPlaceKind(kind)).toBe(line);
  });

  it('a bump of no kind is something raised, never "a other, a box"', () => {
    expect(words.objectsBump('other_box', '4.0 m', '6.0 m')).toBe(
      'Something raised stands here: 4.0 m wide, 6.0 m tall.',
    );
    expect(words.objectsBump('water_tank', '1.1 m', '1.4 m')).toBe(
      'This looks like a water tank: 1.1 m wide, 1.4 m tall.',
    );
  });

  it('a list keeps the name as it stands alone', () => {
    expect(words.objectKind('water_tank')).toBe('Water tank');
  });

  it('Hindi, with no capitals, is as it is', async () => {
    const hindi = studioObjectsWords((await createTranslator('hi')).t);
    expect(hindi.objectsPlaceKind('water_tank')).toContain(hindi.objectKind('water_tank'));
  });
});
