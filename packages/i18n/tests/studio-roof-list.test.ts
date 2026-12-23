import { describe, expect, it } from 'vitest';
import { studioRoofListWords } from '../src/copy/studio-roof-list';
import { createTranslator } from '../src/runtime';

/** Roofs, where each row says where it sits. */
describe('a building that is not the main one', () => {
  it.each([
    ['en', 'Separate building'],
    ['hi', 'अलग इमारत'],
    ['mr', 'वेगळी इमारत'],
  ] as const)('reads as a separate building in %s', async (language, line) => {
    const { t } = await createTranslator(language);
    expect(studioRoofListWords(t).rowSits({ kind: 'ground' }, String)).toBe(line);
  });
});
