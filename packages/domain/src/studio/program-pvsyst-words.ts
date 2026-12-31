import type { ProgramWords } from './program-words';

/** What the files for PVsyst say, and the page that leads a person through its menus: `@raylinea/i18n` has the words. */

export interface PvsystHeads {
  readonly file: string;
  readonly what: string;
  readonly plane: string;
  readonly tilt: string;
  readonly azimuth: string;
  readonly looks: string;
  readonly tables: string;
  readonly panels: string;
  readonly kwp: string;
  readonly panel: string;
  readonly inverter: string;
  readonly strings: string;
  readonly on: string;
}

export interface PvsystWords {
  readonly program: Pick<
    ProgramWords,
    'house' | 'roof' | 'thing' | 'battery' | 'inverter' | 'things' | 'table'
  >;
  /** Where a panel's and an inverter's numbers are from. */
  readonly source: string;
  readonly title: string;
  readonly heads: PvsystHeads;
  readonly files: {
    readonly title: string;
    /** What the file of the 3D is called. */
    readonly model: string;
    readonly shade: string;
    readonly panel: string;
    readonly inverter: string;
  };
  readonly parts: {
    /** A design with no wiring has no file of an inverter. */
    readonly title: (hasInverter: boolean) => string;
    readonly steps: (hasInverter: boolean) => readonly string[];
    /** The maker's own file is the better one. */
    readonly own: string;
    /** What a datasheet does not have, and how it was found. */
    readonly solved: string;
    readonly diodes: string;
    readonly noDiode: (panels: readonly string[]) => string;
    readonly thinFilm: (panels: readonly string[]) => string;
    /** What the datasheet of these models does not say, and the file therefore takes or leaves out. */
    readonly noCells: (panels: readonly string[]) => string;
    readonly noSystemVolts: (panels: readonly string[]) => string;
    readonly noAcVolts: (inverters: readonly string[]) => string;
  };
  readonly site: {
    readonly title: string;
    readonly steps: readonly string[];
    readonly place: (latitude: number, longitude: number) => string;
    readonly noPlace: string;
  };
  readonly system: {
    readonly title: string;
    readonly planes: string;
    readonly azimuth: (from: 'south' | 'north') => string;
    /** The azimuths are for one half of the world, and nobody knows in which one the place is. */
    readonly noPlace: string;
    readonly arrays: string;
    readonly shared: (inverters: number) => string;
    readonly mixed: string;
    readonly noWiring: string;
    readonly loose: (panels: number) => string;
  };
  readonly shade: {
    readonly title: string;
    readonly steps: (materials: readonly string[]) => readonly string[];
    /** Table `number` looks this way: a scene that is turned round shows it. */
    readonly turned: (number: number, facingDeg: number) => string;
    /** So many tables, by their numbers. */
    readonly near: (count: number, tables: string) => string;
    readonly tree: string;
  };
  readonly out: {
    readonly title: string;
    readonly drawn: string;
    readonly steel: string;
    readonly seeThrough: (things: readonly string[]) => string;
    readonly noShadow: (things: readonly string[]) => string;
    readonly cables: string;
    readonly battery: string;
    readonly optimisers: string;
  };
  readonly number: (value: number) => string;
  readonly kwp: (kwp: number) => string;
  readonly degrees: (value: number) => string;
  /** A compass way by its name. */
  readonly compass: (facingDeg: number) => string;
  readonly level: string;
  readonly boxes: (boxes: number, inputs: number) => string;
  readonly units: (units: number) => string;
  /** How many strings, and how many panels each has. */
  readonly inSeries: (strings: number, panels: number) => string;
  readonly made: string;
}
