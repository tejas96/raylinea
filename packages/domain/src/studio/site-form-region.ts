import type { UtilityDirectory } from '../format/utility';
import { pinTexts, roundPin, samePin } from './coordinates';
import { groundOf } from './ground';
import { operatorAfterArea } from './site';
import type { DistrictSaid, FoundPlace, SiteForm } from './site-form-facts';

/**
 * The state and the district of the Site details form. The code wind and the earthquake zone are read by
 * them, so a district never stands on a point it was not said for: a wrong one puts the wrong wind on
 * the steel, and one that is missing is asked for.
 */

export const noPlace = { placed: null, pin: null } as const;

/** How far the pin may go from the point its district was said for and still stand in it, in metres. */
const DISTRICT_HOLDS_M = 1000;

/**
 * The form with its district as the pin stands now: a pin far from the point it was said for has none, and
 * has it again once it is back. A district said while the site had no pin is said for its first one.
 */
export function withPinDistrict(form: SiteForm): SiteForm {
  const { area, districtSaid: said, pin } = form;
  if (area === null || said === null || pin === null) return form;
  if (said.at === null) return { ...form, districtSaid: { ...said, at: pin } };
  const { east, north } = groundOf(said.at, pin);
  const district = Math.hypot(east, north) <= DISTRICT_HOLDS_M ? said.district : null;
  return district === area.district ? form : { ...form, area: { ...area, district } };
}

/** The district shown was filled from the found place: its field says so until the person changes it. */
export const districtFromPlace = (form: SiteForm): boolean =>
  form.area?.district != null && form.districtSaid?.fromPlace === true;

/**
 * The state and the district a found place lies in, written on the form; a new state lets the old
 * one's operator go. A place in no state the market lists leaves the state as it was. Where the map
 * names no district the market lists, `kept` stands: a district the map gave the place before is
 * never left on another place.
 */
function withRegion(
  form: SiteForm,
  { area, district }: FoundPlace,
  directory: UtilityDirectory,
  kept: DistrictSaid | null,
): SiteForm {
  const before = form.area?.area ?? null;
  const lies = area ?? before;
  if (lies === null) return { ...form, districtSaid: null };
  const districtSaid = district === null ? kept : { district, at: form.placed, fromPlace: true };
  const located = {
    ...{ ...form, districtSaid },
    area: { area: lies, district: districtSaid?.district ?? null },
  };
  if (lies === before) return located;
  const utilityOperator = operatorAfterArea(directory, lies, form.utilityOperator);
  return { ...located, areaFromPlace: true, utilityOperator };
}

/** A found place: refused when it is outside the market, else it sets the pin and fills what it knows. */
export function withPlace(
  form: SiteForm,
  place: FoundPlace,
  directory: UtilityDirectory,
): SiteForm {
  if (place.inMarket === false) return { ...form, ...noPlace, fault: 'outside_market' };
  const pin = roundPin(place.pin);
  const located = { ...form, ...pinTexts(pin), placed: pin, pin, fault: null };
  const address = place.address ?? form.address;
  return withRegion({ ...located, address }, place, directory, null);
}

/**
 * What a search says of a point the person gave: refused when it is outside the market; else it
 * never moves the pin, and never replaces an address someone typed or a state the site holds —
 * those are the site's own. A state the place before filled in is the map's, so it follows the
 * point; and so does the district inside one state, unless the person picked one for this very point
 * while the search was out. Where the map puts the point in another state than the site's own, that
 * state's district is no longer known.
 */
export function withPointLocated(
  form: SiteForm,
  place: FoundPlace,
  directory: UtilityDirectory,
): SiteForm {
  if (place.inMarket === false) return { ...form, ...noPlace, fault: 'outside_market' };
  const address = form.address.trim() === '' ? (place.address ?? '') : form.address;
  const located = { ...form, address };
  const { area, districtSaid: said } = form;
  const picked = said?.fromPlace === false && samePin(said.at, form.pin);
  if (place.area === null || picked) return located;
  if (area !== null && area.area !== place.area && !form.areaFromPlace) {
    return { ...located, area: { ...area, district: null }, districtSaid: null };
  }
  const stands = area?.area === place.area && area.district !== null && said?.fromPlace === false;
  return withRegion(located, place, directory, stands ? said : null);
}

/** The person's own state: another one empties the district, and lets the old one's operator go. */
export function withAreaPicked(
  form: SiteForm,
  area: string | null,
  directory: UtilityDirectory,
): SiteForm {
  // The state that stands, picked again, keeps its district.
  if (area === (form.area?.area ?? null)) return form;
  return {
    ...form,
    area: area === null ? null : { area, district: null },
    areaFromPlace: false,
    districtSaid: null,
    utilityOperator: operatorAfterArea(directory, area, form.utilityOperator),
  };
}

export function withDistrictPicked(form: SiteForm, district: string): SiteForm {
  if (form.area === null || form.area.district === district) return form;
  const districtSaid = { district, at: form.pin, fromPlace: false };
  return { ...form, area: { ...form.area, district }, districtSaid };
}
