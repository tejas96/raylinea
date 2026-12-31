import type { StandardAbout } from '../format/drawing-facts';
import type { SupplyPhase } from '../format/supply-phase';
import type { CompanyCase } from './cables';
import type { BasisWords } from './drawing-basis-words';
import type { BuiltWords } from './drawing-built-words';
import type { ElectricWords } from './drawing-electric-words';
import type { DrawingPage, DrawingViewSaid } from './drawing-marks';
import type { SteelWords } from './drawing-steel-words';
import type { RoofName } from './roof-names';
import type { ParapetBuild, Stored } from './roof-parts';
import type { DrawingStage } from './site-changes';
import type { ObjectKind } from './site-objects';
import type { DesignMount, DrawingCode } from './vocabulary';

/** The small names in the cells of a title block. */
export type FrameName =
  | 'project'
  | 'site'
  | 'scale'
  | 'drawn'
  | 'approved'
  | 'drawing'
  | 'status'
  | 'number'
  | 'date'
  | 'version'
  | 'sheet';

/** Who signed what a paper shows. `counts`: the sign is of what it shows, also from another version; `false`: nobody has signed, it changed since, or it is not right. */
export interface SignLine {
  readonly text: string;
  readonly counts: boolean;
}

/** What the frame of each sheet of a set says alike. */
export interface DrawingHeadSaid {
  /** `null`: not read yet. */
  readonly company: {
    readonly name: string;
    readonly address: string | null;
    /** Its first letters, which stand before its name where it has no logo. */
    readonly letters: string;
  } | null;
  readonly project: string;
  readonly site: string;
  /** Who made it. */
  readonly drawn: string;
  /** What the cell of the signs says on this sheet; `null`: the signs are not read yet. */
  readonly approved: (code: DrawingPage['code']) => readonly SignLine[] | null;
  readonly date: string;
  readonly version: string;
  /** What the drawings are for; `null`: it is not read. */
  readonly stage: Stored<DrawingStage> | null;
}

/** What a gap beside a table reaches to. */
export type BesideSaid =
  | { readonly is: 'table'; readonly number: string }
  | { readonly is: 'thing' }
  | { readonly is: 'edge' };

/** The steel as it is made: its legs, and the tables whose legs are not among them. */
export interface LegsMade {
  readonly legs: number;
  readonly tablesLeft: number;
}

/**
 * What a drawing says, in the language its papers are in. The words are `@raylinea/i18n`'s: the drawing only
 * places them. A length on a drawing has no unit; a note names it.
 */
export interface DrawingWords {
  readonly names: Readonly<Record<FrameName, string>>;
  readonly title: (code: DrawingCode) => string;
  readonly warns: string;
  readonly madeWith: string;
  readonly north: string;
  readonly legend: string;
  readonly notes: string;
  readonly unknown: string;
  /** The first names or numbers of a list that has no room for all. */
  readonly andMore: (names: string, more: number) => string;
  /** Where the datasheet of a thing does not say its power. */
  readonly noPower: string;
  /** In a cell of the frame that has nothing to say. */
  readonly none: string;
  readonly sheetOf: (nth: number, many: number) => string;
  /** `1:75`. */
  readonly ratio: (scale: number) => string;
  /** For a sheet whose views have different scales. */
  readonly asShown: string;
  /** On a drawing, with no unit; in feet and inches it says them. */
  readonly length: (metres: number) => string;
  readonly lengthUnit: (metres: number) => string;
  /** The length a scale bar counts in, in metres. */
  readonly oneM: number;
  readonly area: (squareMetres: number) => string;
  /** The panels' power, as the screens of the design say it. */
  readonly kwp: (kilowatts: number) => string;
  readonly kw: (kilowatts: number) => string;
  readonly count: (many: number) => string;
  readonly roof: (name: RoofName) => string;
  readonly thing: (kind: ObjectKind, number: number | null) => string;
  readonly inverter: (number: number | null) => string;
  readonly battery: string;
  /** The note that names the unit of every length. */
  readonly unit: string;
  readonly offNorth: (degrees: number) => string;
  /** How steep something stands, or a sun, to a tenth. */
  readonly degrees: (degrees: number) => string;
  readonly layout: LayoutWords;
  readonly place: SiteWords;
  readonly cover: CoverWords;
  readonly views: ViewsWords;
  readonly electric: ElectricWords;
  readonly steel: SteelWords;
  readonly basis: BasisWords;
  readonly built: BuiltWords;
}

/** The array layout. */
export interface LayoutWords {
  readonly panels: string;
  /** The make and the model of a panel. */
  readonly make: string;
  readonly one: string;
  /** A panel's power and its size. */
  readonly panel: (watt: number | null, size: string | null) => string;
  readonly countPower: string;
  readonly many: (panels: number, kw: string) => string;
  readonly tiltFacing: string;
  /** `both`: two rows back to back, which look both ways. */
  readonly tilted: (tiltDeg: number, facingDeg: number, both: boolean) => string;
  /** More than one kind of what the row names. */
  readonly ways: (ways: number) => string;
  readonly tables: string;
  readonly tablesLegs: string;
  /** `null`: the steel is not made. */
  readonly legs: (tables: number, made: LegsMade | null) => string;
  readonly onRoof: (panels: number, area: string) => string;
  readonly leastGap: string;
  readonly where: string;
  readonly columns: readonly [
    table: string,
    right: string,
    up: string,
    wide: string,
    deep: string,
    high: string,
  ];
  /** The last two columns, where the tables do not all look one way. */
  readonly eachWay: readonly [tilt: string, facing: string];
  /** A way of the compass. */
  readonly bearing: (degrees: number) => string;
  readonly bothWays: string;
  /** That a fact differs from table to table: the list has it. */
  readonly inList: string;
  readonly things: string;
  readonly thing: string;
  readonly high: string;
  /** How high a thing stands over the roof; less than nothing for a part of it that lies lower. */
  readonly over: (metres: number) => string;
  /** What stands round a roof; `roof` names it where the walls of a sheet differ. */
  readonly wall: (build: ParapetBuild, roof: string | null) => string;
  readonly tableNumber: string;
  readonly lineNumbers: string;
  readonly aThing: string;
  readonly gapUnder: (length: string) => string;
  readonly guard: string;
  readonly mark: string;
  readonly tight: string;
  readonly places: (many: number) => string;
  /** Between a table and another one, a thing or the edge of the roof. */
  readonly between: (table: string, to: BesideSaid) => string;
  readonly fromMark: string;
  readonly highFrom: string;
  readonly noGuard: string;
  readonly toStairs: (length: string) => string;
  readonly seenAbove: (roof: string, times: string) => string;
  readonly allSlope: string;
}

/** The site plan. */
export interface SiteWords {
  readonly site: string;
  readonly size: (wide: string, deep: string) => string;
  /** `null`: the only one. */
  readonly building: (number: number | null) => string;
  /** On the plan, with its sign: `+9.60`. */
  readonly level: (metres: number) => string;
  /** In the list, with its unit, a slope from its low edge to its top; `known`: false: nobody measured it. */
  readonly over: (
    heights: { readonly lowM: number; readonly topM: number },
    known: boolean,
  ) => string;
  readonly solar: string;
  readonly equipment: string;
  readonly height: string;
  /** Those that stand together by their numbers; `null`: the only one. */
  readonly inverters: (numbers: string | null) => string;
  /** By the numbers of their inverters. */
  readonly dcdb: (numbers: string | null) => string;
  readonly acdb: (numbers: string | null) => string;
  readonly main: (numbers: string | null) => string;
  readonly meter: string;
  readonly company: (kind: CompanyCase) => string;
  readonly noPlot: string;
  readonly notMeasured: string;
  readonly keepFree: string;
  /** Things on the ground that the plan has no room for, the nearest first, each with how far off a roof it stands. */
  readonly further: (
    things: readonly { readonly says: string; readonly apartM: number }[],
  ) => string;
  /** Things on the plan whose name stands nowhere on the drawings. */
  readonly unnamed: (names: readonly string[]) => string;
  /** No wiring yet, so no place of the boards or of the meter. */
  readonly noWiring: string;
}

/** The 3D views. */
export interface ViewsWords {
  readonly plant: string;
  readonly caption: (nth: number, shows: DrawingViewSaid) => string;
  readonly roofs: string;
  readonly rods: string;
  readonly itself: string;
  /** `sheets`: those of the set that have the sizes. */
  readonly noSize: (sheets: readonly DrawingCode[]) => string;
  /** The first `shown` buildings have a sheet of their own, and `left` have none. */
  readonly buildingsLeft: (shown: number, left: number) => string;
}

/** The cover. */
export interface CoverWords {
  readonly headline: (kwp: string, mount: DesignMount) => string;
  /** One line under it; `grid`: how the plant is joined, `joined`: with the phases not known; `null`: no wiring yet. */
  readonly under: (what: {
    readonly project: string | null;
    readonly site: string | null;
    readonly grid: 'none' | 'joined' | SupplyPhase | null;
  }) => string;
  readonly list: string;
  readonly number: string;
  readonly drawing: string;
  readonly sheets: string;
  readonly standards: string;
  readonly ofWhat: string;
  readonly standard: string;
  /** In the place of the codes: the market names none. */
  readonly noStandards: string;
  readonly about: Readonly<Record<StandardAbout, string>>;
  readonly system: string;
  /** Over what a power company knows the site by. */
  readonly company: string;
  readonly site: string;
  readonly people: string;
  readonly facts: Readonly<Record<CoverFact, string>>;
  readonly panel: (name: string, watt: number | null) => string;
  /** So many of one kind. */
  readonly of: (many: number, name: string) => string;
  /** The kinds that have no row of their own. */
  readonly more: (kinds: number, many: number) => string;
  readonly notMade: string;
  readonly year: (kwh: number) => string;
  readonly wind: (lowMs: number, highMs: number) => string;
  readonly air: (lowC: number, highC: number) => string;
  readonly pin: (latitude: number, longitude: number) => string;
}

export type CoverFact =
  | 'panels'
  | 'power'
  | 'inverter'
  | 'inverterPower'
  | 'strings'
  | 'battery'
  | 'year'
  | 'tables'
  | 'address'
  | 'pin'
  | 'discom'
  | 'consumer'
  | 'load'
  | 'application'
  | 'wind'
  | 'land'
  | 'quake'
  | 'sea'
  | 'air'
  | 'height'
  | 'customer'
  | 'designer'
  | 'installer';
