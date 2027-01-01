import type { DesignDetail } from '@raylinea/contracts';
import {
  type FormatPack,
  pinFixed,
  pinText,
  type Read,
  type SiteForm,
  sitePinMoved,
  type UiLanguage,
} from '@raylinea/domain';
import { isGone } from '../errors/errors';
import { recordReadOf } from './read';
import { type SiteLists, siteListsOf } from './site-lists';
import type { SitePlaceSearchState } from './use-site-place-search';

export interface SiteDetailsShown extends SiteLists {
  /** The design as read: who it is for, and whether the reader may change it. */
  readonly detail: DesignDetail;
  readonly form: SiteForm;
  readonly search: SitePlaceSearchState;
  /** The pin as one line, or `null` while none stands. */
  readonly pin: string | null;
  readonly pinMoved: boolean;
  /**
   * The design had its place when the form opened: the form changes a started design's site, its
   * save goes back to the design, and so does Cancel.
   */
  readonly started: boolean;
  /** The pin stands where the design keeps what is drawn, on its house (`pinFixed`). */
  readonly drawingStays: boolean;
  /**
   * The product moved the site after a roof was drawn, and nobody has answered yet: the pin goes to
   * the new place, or the site stays. The answer goes out with the save.
   */
  readonly placeMoved: boolean;
}

/** The design read — never empty — or `unavailable` where nothing is there for this reader (`isGone`). */
export type SiteDetailsRead =
  | Exclude<Read<SiteDetailsShown>, { readonly kind: 'empty' }>
  | { readonly kind: 'unavailable' };

/** The screen's read: the design's own, with the form over it once the first read opened one. */
export function siteDetailsReadOf(
  query: Parameters<typeof recordReadOf<DesignDetail>>[0],
  form: SiteForm | null,
  search: SitePlaceSearchState,
  formats: FormatPack,
  language: UiLanguage,
  stands: Pick<SiteDetailsShown, 'started' | 'placeMoved'>,
): SiteDetailsRead {
  /* Gone wins over a design already shown: a lead moved away leaves nothing this reader may see. */
  if (isGone(query.error)) return { kind: 'unavailable' };
  const answer = recordReadOf(query);
  if (answer.kind !== 'ready') return answer;
  if (form === null) return { kind: 'loading' };
  const { pin: kept } = answer.value.site;
  return {
    kind: 'ready',
    value: {
      detail: answer.value,
      form,
      ...siteListsOf(form.area?.area ?? null, formats, language),
      search,
      pin: form.pin === null ? null : pinText(form.pin),
      pinMoved: sitePinMoved(form),
      ...stands,
      drawingStays: kept !== null && form.pin !== null && pinFixed(kept, form.pin),
    },
  };
}
