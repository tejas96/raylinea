import {
  type BatteryOffer,
  type BatteryPick,
  type BoxId,
  backupOf,
  batteryHoldsKwh,
  batteryRefuses,
  type CatalogBattery,
  type InverterModel,
  onAcSide,
  panelsOfRuns,
  type StudioWiring,
  type WiredBattery,
} from '@raylinea/domain';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringBatteryRead } from './use-wiring-battery';
import type { WiringWorks } from './use-wiring-works';
import {
  type AloneView,
  type BatteriesView,
  type BatteryCardView,
  type BatteryTile,
  type HybridView,
  samePick,
  specOf,
  standingPick,
} from './wiring-battery-shown';
import { inverterNamed } from './wiring-inverter-name';

/** The cards of a battery (`T-M05-006`, `E11` `E33` `E42`), from what the catalog holds and where it stands. */

function tileOf(
  offer: BatteryOffer,
  batteries: readonly CatalogBattery[],
  looked: BatteryPick | null,
): BatteryTile | null {
  const battery = batteries.find(({ key }) => key === offer.key);
  if (battery === undefined) return null;
  const { key, count, kwh, backup, hybrid } = offer;
  return {
    ...{ pick: { key, count }, brand: battery.brand, model: battery.model, kwh, backup },
    fits: hybrid === null ? 'here' : 'with_hybrid',
    picked: looked !== null && samePick(looked, offer),
  };
}

const tilesOf = (
  offers: readonly BatteryOffer[],
  { batteries, looked }: WiringBatteryRead,
): readonly BatteryTile[] => offers.flatMap((each) => tileOf(each, batteries ?? [], looked) ?? []);

/** The battery that stands, as a tile: its own facts, whatever the catalog says by now. */
function standingTile(
  battery: WiredBattery,
  box: InverterModel | null,
  site: { readonly phases: 1 | 3; readonly solarKw: number },
  offers: WiringBatteryRead['offers'],
  picked: boolean,
): BatteryTile {
  const { brand, model, spec, count } = battery;
  const pick = standingPick(battery);
  const refused = batteryRefuses(spec, box, site.phases) !== null;
  const swaps = offers?.find(({ key }) => key === pick.key)?.hybrid != null;
  return {
    ...{ pick, brand, model, picked },
    fits: !refused ? 'here' : swaps ? 'with_hybrid' : 'no',
    kwh: batteryHoldsKwh({ spec, count }),
    // It runs nothing beside an inverter that cannot hold it.
    backup: refused ? null : backupOf({ spec, count }, box, site),
  };
}
/** Beside *No battery* so many stand: the others are in the list. */
const TILES = 2;

/** Whether the list has a battery that no tile shows. */
const moreThan = ({ offers }: WiringBatteryRead, tiles: readonly BatteryTile[]): boolean =>
  offers?.some(({ key }) => !tiles.some(({ pick }) => pick.key === key)) ?? false;

/** The one that stands first, else the studio's own two; the one looked at is always among them. */
function tilesSeen(battery: WiringBatteryRead, stands: BatteryTile | null): readonly BatteryTile[] {
  const { looked, batteries } = battery;
  const own = tilesOf(battery.own, battery);
  const others = own.filter(({ pick }) => stands === null || !samePick(stands.pick, pick));
  const first = [...(stands === null ? [] : [stands]), ...others].slice(0, TILES);
  const mine = looked === null ? null : tileOf(looked, batteries ?? [], looked);
  // One of the list takes the last place: what was pressed is always seen.
  const seen = mine === null || first.some(({ pick }) => samePick(pick, mine.pick));
  return seen ? first : [...first.slice(0, TILES - 1), mine];
}

/** What still runs in a power cut, and with which battery (`E11`). */
export function batteryCardOf(
  { read, wiring }: WiringWorks,
  battery: WiringBatteryRead,
  { box, pick }: { readonly box: BoxId | null; readonly pick: BatteryPick | 'none' | null },
  phases: 1 | 3,
): BatteryCardView | null {
  const load = box === null ? null : read.boxes.find((each) => each.box.id === box);
  if (load === undefined) return null;
  const { has, looked, offers, batteries } = battery;
  // Nothing else is looked at: the one that stands is the one picked.
  const stays =
    pick !== 'none' && (looked === null || (has !== null && samePick(looked, standingPick(has))));
  const site = { phases, solarKw: read.acKw };
  const tiles = tilesSeen(
    battery,
    has === null ? null : standingTile(has, load?.model ?? null, site, offers, stays),
  );
  const spec = batteries?.find(({ key }) => key === looked?.key)?.spec;
  return {
    ...{ box, inverterKw: load?.spec?.acKw ?? null, tiles, more: moreThan(battery, tiles) },
    nth: load !== null && read.boxes.length > 1 ? load.nth : null,
    ...{ has: has !== null, all: offers?.length ?? 0, coming: offers === null },
    without: pick === 'none' || (pick === null && has === null && looked === null),
    brings: spec !== undefined && onAcSide(spec) && spec.backupSwitch === 'separate',
    ...{ room: battery.room, failed: battery.failed, offGrid: wiring.grid === 'none' },
  };
}

/** Every battery that can be used here, with a tick at the one the card under the list has picked. */
export function batteriesViewOf(
  battery: WiringBatteryRead,
  pick: BatteryPick | 'none' | null,
  offGrid: boolean,
): BatteriesView {
  const { offers, looked, has, failed } = battery;
  const stands = pick === 'none' || has === null ? null : standingPick(has);
  const at = (looked ?? stands)?.key;
  const rows = offers === null ? null : tilesOf(offers, battery);
  return {
    rows: rows?.map((row) => ({ ...row, picked: row.pick.key === at })) ?? null,
    ...{ failed, offGrid },
  };
}

/** The panels and the strings of one inverter. */
function carriedBy({ strings }: StudioWiring, box: BoxId) {
  const mine = strings.filter(({ to }) => 'box' in to && to.box === box);
  const panels = mine.reduce((sum, { runs }) => sum + panelsOfRuns(runs).length, 0);
  return { panels, strings: mine.length };
}

/** What the inverter that stands there gives, in kW; `null`: none stands, or its datasheet is silent. */
function standsKwOf(wiring: StudioWiring | null, box: BoxId): number | null {
  const model = wiring === null ? null : specOf(wiring, box);
  return model === null ? null : inverterNamed(model).kw;
}

/** A battery that needs another inverter (`E33`); `null` once it does not. */
export function hybridViewOf(
  battery: WiringBatteryRead,
  box: BoxId,
  models: readonly InverterOffered[],
): HybridView | null {
  const { looked, offers, batteries, base, stood, refused, room, failed } = battery;
  const hybrid = models.find(({ key }) => key === looked?.hybrid);
  const tile = looked === null ? null : tileOf(looked, batteries ?? [], looked);
  if (hybrid === undefined || tile === null) return null;
  const carries = base === null ? null : carriedBy(base, box);
  return {
    ...{ battery: tile, hybrid: inverterNamed(hybrid), inverterKw: standsKwOf(stood, box) },
    other: offers?.some((offer) => offer.hybrid === null) ?? false,
    ...{ panels: carries?.panels ?? null, strings: carries?.strings ?? null },
    keeps: stood !== null && carriedBy(stood, box).panels === carries?.panels,
    beside: (stood?.boxes.length ?? 0) > 1,
    ...{ refused, room, failed },
  };
}

/** The batteries that run a house no line comes to (`E42`). */
export const aloneViewOf = (battery: WiringBatteryRead): AloneView => {
  const own = tilesOf(battery.own, battery);
  const { looked, batteries } = battery;
  const mine = looked === null ? null : tileOf(looked, batteries ?? [], looked);
  const seen = mine === null || own.some(({ picked }) => picked);
  const tiles = seen ? own : [...own.slice(0, TILES - 1), mine];
  return {
    ...{ tiles, more: moreThan(battery, tiles), coming: battery.offers === null },
    ...{ room: battery.room, failed: battery.failed },
  };
};
