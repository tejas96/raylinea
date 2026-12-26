import { type FormatPack, operatorsForArea, packLabel, type UiLanguage } from '@raylinea/domain';

/** What the Site details form offers to pick from, as the company's market lists it. */
export interface SiteLists {
  /** The market's states, each by its name in the reader's language. */
  readonly areas: readonly { readonly code: string; readonly name: string }[];
  /** The districts of the picked state, as the market names them. */
  readonly districts: readonly string[];
  /** The operators of the picked state, as the market's directory lists them. */
  readonly operators: readonly string[];
}

/** The lists with `picked` as the state; its districts and its operators are none while none is. */
export function siteListsOf(
  picked: string | null,
  formats: FormatPack,
  language: UiLanguage,
): SiteLists {
  const state = formats.areas.find((area) => area.code === picked);
  return {
    areas: formats.areas.map((area) => ({ code: area.code, name: packLabel(area.name, language) })),
    districts: state?.districts.map((district) => district.name) ?? [],
    operators: picked === null ? [] : operatorsForArea(formats.utilities, picked),
  };
}
