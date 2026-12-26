import {
  type PanelCardState,
  type PanelLayout,
  type RoofTight,
  roofNameOf,
  type StudioDocument,
} from '@raylinea/domain';
import type { Counted } from './panel-card-figures';
import type { NoneFits, NothingFits } from './panel-card-view';

/**
 * What the card says where not one panel fits the way it lies now. Where another picture holds some, or may
 * still, or the person chose this way on the card, the card stays with its choices and says it in one line;
 * else the reason stands in its place.
 */
export function noneFitsOf(
  { layout, reads }: Pick<Counted, 'layout' | 'reads'>,
  choices: PanelCardState['choices'],
  document: StudioDocument,
  heightsInDoubt: ReadonlyMap<string, string> | null,
): NoneFits | null {
  const why = nothingFitsOn(layout, document, heightsInDoubt);
  if (why === null) return null;
  const others = reads.some(({ layout: on }) =>
    typeof on === 'string' ? on === 'coming' : on.order.length > 0,
  );
  if (others) return { kind: 'this_way', why: null };
  const chosen = Object.values(choices).some(
    ({ lie, hold, way, sidesOff }) => (lie ?? hold ?? way ?? sidesOff) !== undefined,
  );
  return { kind: chosen ? 'this_way' : 'no_card', why };
}

/** The reasons, the one a person changes most easily first; a roof that is too small stays so. */
const EASY_FIRST = [
  'shade',
  'edge',
  'free',
  'things',
  'small',
] as const satisfies readonly RoofTight['why'][];

/** Not one panel fits anywhere: the roof one act helps most, and what is in the way there. */
function nothingFitsOn(
  layout: PanelLayout | null,
  document: StudioDocument,
  heightsInDoubt: ReadonlyMap<string, string> | null,
): NothingFits | null {
  if (layout === null || layout.order.length > 0) return null;
  const [first] = layout.roofs
    .flatMap(({ on, tight }) => (tight === null ? [] : [{ ...tight, roof: on }]))
    .sort((a, b) => EASY_FIRST.indexOf(a.why) - EASY_FIRST.indexOf(b.why));
  if (first === undefined) return null;
  const index = document.roofs.findIndex((roof) => roof.id === first.roof);
  return {
    ...first,
    name: document.roofs.length > 1 ? roofNameOf(document, index) : null,
    heightInDoubt: heightsInDoubt?.has(first.roof) ?? false,
  };
}
