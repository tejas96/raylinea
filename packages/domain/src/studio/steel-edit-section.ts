import type { StudioDocument } from './document';
import type { SteelHandLists, SteelSection, SteelSize } from './steel';
import { steelSectionName } from './steel-section-name';

/** The parts of a frame whose section a person may change. */
const CHANGED = ['leg', 'rafter', 'purlin', 'brace'] as const;

const sameSection = (a: SteelSection, b: SteelSection): boolean =>
  a.mat === b.mat && a.grade === b.grade && steelSectionName(a) === steelSectionName(b);

/**
 * One section changed for another wherever the steel has it: in each frame, and on each row where a hand gave
 * a part or a beam a section of its own. No other section moves, so a row with stronger legs keeps them.
 */
export function steelSectionChanged(
  document: StudioDocument,
  from: SteelSection,
  to: SteelSize,
): StudioDocument {
  const { steel } = document;
  if (steel === undefined) return document;
  const next = (size: SteelSize): SteelSize =>
    sameSection(size, from) ? { ...to, setBy: 'person' } : size;
  const listsWith = <Lists extends SteelHandLists>(lists: Lists): Lists => ({
    ...lists,
    ...(lists.sizes && { sizes: lists.sizes.map((one) => ({ ...one, size: next(one.size) })) }),
    ...(lists.beams && { beams: lists.beams.map((one) => ({ ...one, size: next(one.size) })) }),
  });
  const frames = steel.frames.map((frame) => {
    const { parts, pergola } = frame;
    const own = CHANGED.map((part) => [part, parts[part] && next(parts[part])] as const);
    return {
      ...frame,
      parts: { ...parts, ...Object.fromEntries(own) },
      ...(pergola?.beams && { pergola: { ...pergola, beams: next(pergola.beams) } }),
    };
  });
  const rows = steel.rows.map((row) => {
    const { hand } = row;
    if (hand === undefined) return row;
    const far = hand.far && { far: listsWith(hand.far) };
    return { ...row, hand: { ...listsWith(hand), ...far } };
  });
  return { ...document, steel: { ...steel, frames, rows } };
}
