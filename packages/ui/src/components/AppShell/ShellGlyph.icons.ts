import * as Lucide from './ShellGlyph.lucide';
import { STEEL_GLYPHS } from './ShellGlyph.shapes';

/** An alert's bare mark, for a part that draws its own ring or badge: Lucide draws it only in a circle. */
const AlertMarkIcon = Lucide.createLucideIcon({
  name: 'alert-mark',
  node: [
    ['path', { d: 'M12 8v4', key: 'stem' }],
    ['path', { d: 'M12 16h.01', key: 'point' }],
  ],
});

/** An inverter — DC in, AC out across a box, the symbol on its nameplate: Lucide draws none. */
const InverterIcon = Lucide.createLucideIcon({
  name: 'inverter',
  node: [
    ['rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', key: 'box' }],
    ['path', { d: 'M19 5 5 19', key: 'split' }],
    ['path', { d: 'M6.5 8h5', key: 'dc' }],
    ['path', { d: 'M12.5 16c1-1.3 2-1.3 3 0s2 1.3 3 0', key: 'ac' }],
  ],
});

/*
 * What a roof part is, for the design studio's chips and rows: Lucide draws none of these.
 */

/** Steps going up: a stair room. */
const StepsIcon = Lucide.createLucideIcon({
  name: 'steps',
  node: [['path', { d: 'M3 20h5v-5h5v-5h5V5h3', key: 'steps' }]],
});

/** A walkway seen end on: two stringers with treads between them, as on a roof. */
const WalkwayIcon = Lucide.createLucideIcon({
  name: 'walkway',
  node: [
    ['path', { d: 'm6 21 4-18', key: 'left' }],
    ['path', { d: 'm18 21-4-18', key: 'right' }],
    ['path', { d: 'M9 8h6', key: 'top' }],
    ['path', { d: 'M8 13h8', key: 'middle' }],
    ['path', { d: 'M7 18h10', key: 'low' }],
  ],
});

/** A rail along an edge: posts, a top bar and a middle one. */
const RailIcon = Lucide.createLucideIcon({
  name: 'rail',
  node: [
    ['path', { d: 'M4 4v16', key: 'first' }],
    ['path', { d: 'M12 4v16', key: 'middle-post' }],
    ['path', { d: 'M20 4v16', key: 'last' }],
    ['path', { d: 'M4 7h16', key: 'top' }],
    ['path', { d: 'M4 13h16', key: 'bar' }],
  ],
});

/** A sheet on two posts: an open shed. */
/** A round side of a roof: one arc over its chord's two ends. */
const ArcIcon = Lucide.createLucideIcon({
  name: 'arc',
  node: [['path', { d: 'M4 17c2-9 14-9 16 0', key: 'arc' }]],
});

const CanopyIcon = Lucide.createLucideIcon({
  name: 'canopy',
  node: [
    ['path', { d: 'M2 9l10-4 10 4', key: 'sheet' }],
    ['path', { d: 'M5 8v12', key: 'post-left' }],
    ['path', { d: 'M19 8v12', key: 'post-right' }],
  ],
});

/** A square cut in a square: a hole in a roof. */
const OpeningIcon = Lucide.createLucideIcon({
  name: 'opening',
  node: [
    ['rect', { x: '3.5', y: '3.5', width: '17', height: '17', rx: '2', key: 'roof' }],
    ['rect', { x: '8.5', y: '8.5', width: '7', height: '7', rx: '1', key: 'hole' }],
  ],
});

/** A roof of points under a scan line, inside a scanner's corners: a height scan. */
const ScanRoofIcon = Lucide.createLucideIcon({
  name: 'scan-roof',
  node: [
    ['path', { d: 'M3 7V5a2 2 0 0 1 2-2h2', key: 'corner-top-left' }],
    ['path', { d: 'M17 3h2a2 2 0 0 1 2 2v2', key: 'corner-top-right' }],
    ['path', { d: 'M21 17v2a2 2 0 0 1-2 2h-2', key: 'corner-bottom-right' }],
    ['path', { d: 'M7 21H5a2 2 0 0 1-2-2v-2', key: 'corner-bottom-left' }],
    [
      'path',
      {
        d: 'M8 11.5h.01M10 9.5h.01M12 7.5h.01M14 9.5h.01M16 11.5h.01M8 16h.01M12 16h.01M16 16h.01',
        key: 'points',
      },
    ],
    ['path', { d: 'M6 13.5h12', key: 'scan-line' }],
  ],
});

/** One box on another, set back: an upper floor. */
const StoreysIcon = Lucide.createLucideIcon({
  name: 'storeys',
  node: [
    ['rect', { x: '4', y: '12', width: '16', height: '8', rx: '1', key: 'lower' }],
    ['rect', { x: '7', y: '4', width: '14', height: '8', rx: '1', key: 'upper' }],
  ],
});

/** An arrow pushed back into a corner: a shape cut back to an edge. */
const TrimIcon = Lucide.createLucideIcon({
  name: 'trim',
  node: [
    ['path', { d: 'M4 4v16h16', key: 'edge' }],
    ['path', { d: 'M9 15l6-6', key: 'shaft' }],
    ['path', { d: 'M12 9h3v3', key: 'head' }],
  ],
});

/**
 * Every icon `packages/ui` draws, for both halves (`F7-19`): Lucide's, and the ones it lacks drawn
 * in its style (24 box, 2 stroke, round ends). Named for the shape, never the product word it
 * stands for — the caller picks which shape means what.
 */
export const SHELL_GLYPHS = {
  ...STEEL_GLYPHS,
  alert: AlertMarkIcon,
  'alert-circle': Lucide.CircleAlertIcon,
  'alert-triangle': Lucide.TriangleAlertIcon,
  arc: ArcIcon,
  archive: Lucide.ArchiveIcon,
  'arrow-down': Lucide.ArrowDownIcon,
  /** Two arrows past each other: the two ends of a string change places. */
  'arrow-left-right': Lucide.ArrowLeftRightIcon,
  'arrow-right': Lucide.ArrowRightIcon,
  'arrow-up-right': Lucide.ArrowUpRightIcon,
  /** A pulse line: the ground shaking, on the weather's list. */
  activity: Lucide.ActivityIcon,
  'bar-chart': Lucide.ChartColumnIcon,
  battery: Lucide.BatteryIcon,
  bell: Lucide.BellIcon,
  blocked: Lucide.BanIcon,
  board: Lucide.SquareKanbanIcon,
  bold: Lucide.BoldIcon,
  bolt: Lucide.ZapIcon,
  /** A cable between two plugs: the wiring's cable. */
  cable: Lucide.CableIcon,
  box: Lucide.BoxIcon,
  /** A box drawn over several things to pick them. */
  'box-select': Lucide.SquareDashedMousePointerIcon,
  'grid-plus': Lucide.Grid2x2PlusIcon,
  briefcase: Lucide.BriefcaseIcon,
  building: Lucide.BuildingIcon,
  calendar: Lucide.CalendarIcon,
  'calendar-check': Lucide.CalendarCheckIcon,
  'calendar-clock': Lucide.CalendarClockIcon,
  camera: Lucide.CameraIcon,
  canopy: CanopyIcon,
  cart: Lucide.ShoppingCartIcon,
  chat: Lucide.MessageCircleIcon,
  check: Lucide.CheckIcon,
  'check-check': Lucide.CheckCheckIcon,
  chevron: Lucide.ChevronDownIcon,
  'chevron-left': Lucide.ChevronLeftIcon,
  'chevron-right': Lucide.ChevronRightIcon,
  'chevron-up': Lucide.ChevronUpIcon,
  'chevrons-up-down': Lucide.ChevronsUpDownIcon,
  'circle-check': Lucide.CircleCheckIcon,
  clipboard: Lucide.ClipboardIcon,
  clock: Lucide.ClockIcon,
  close: Lucide.XIcon,
  'cloud-off': Lucide.CloudOffIcon,
  cog: Lucide.SettingsIcon,
  columns: Lucide.Columns2Icon,
  command: Lucide.CommandIcon,
  copy: Lucide.CopyIcon,
  'credit-card': Lucide.CreditCardIcon,
  document: Lucide.FileTextIcon,
  dot: Lucide.DotIcon,
  dots: Lucide.EllipsisIcon,
  download: Lucide.DownloadIcon,
  /** A drop of water: a water tank's mark on the studio's plan. */
  droplet: Lucide.DropletIcon,
  expand: Lucide.ExpandIcon,
  eye: Lucide.EyeIcon,
  'eye-off': Lucide.EyeOffIcon,
  /** A fan: an AC or HVAC unit's mark on the studio's plan. */
  fan: Lucide.FanIcon,
  file: Lucide.FileIcon,
  flag: Lucide.FlagIcon,
  gauge: Lucide.GaugeIcon,
  globe: Lucide.GlobeIcon,
  grid: Lucide.LayoutGridIcon,
  heading: Lucide.HeadingIcon,
  headset: Lucide.HeadsetIcon,
  house: Lucide.HouseIcon,
  image: Lucide.ImageIcon,
  'image-off': Lucide.ImageOffIcon,
  info: Lucide.InfoIcon,
  inverter: InverterIcon,
  italic: Lucide.ItalicIcon,
  /** A keyboard: a number's switch from its slider to a box to type. */
  keyboard: Lucide.KeyboardIcon,
  key: Lucide.KeyIcon,
  layer: Lucide.DiamondIcon,
  layers: Lucide.LayersIcon,
  lines: Lucide.TextAlignStartIcon,
  link: Lucide.LinkIcon,
  'link-off': Lucide.UnlinkIcon,
  /** A magnet: the studio's one drawing aid, which snaps a corner square, parallel or in line. */
  magnet: Lucide.MagnetIcon,
  'list-bullet': Lucide.ListIcon,
  'list-number': Lucide.ListOrderedIcon,
  lock: Lucide.LockIcon,
  map: Lucide.MapIcon,
  megaphone: Lucide.MegaphoneIcon,
  /** A dial: the electricity meter. */
  meter: Lucide.CircleGaugeIcon,
  minus: Lucide.MinusIcon,
  'minus-circle': Lucide.CircleMinusIcon,
  monitor: Lucide.MonitorIcon,
  moon: Lucide.MoonIcon,
  move: Lucide.MoveIcon,
  note: Lucide.StickyNoteIcon,
  opening: OpeningIcon,
  package: Lucide.PackageIcon,
  pair: Lucide.UsersRoundIcon,
  palette: Lucide.PaletteIcon,
  pause: Lucide.PauseIcon,
  play: Lucide.PlayIcon,
  pencil: Lucide.PencilIcon,
  people: Lucide.UsersIcon,
  'person-standing': Lucide.PersonStandingIcon,
  phone: Lucide.PhoneIcon,
  pin: Lucide.MapPinIcon,
  'pin-check': Lucide.MapPinCheckIcon,
  plus: Lucide.PlusIcon,
  'plus-circle': Lucide.CirclePlusIcon,
  recentre: Lucide.LocateFixedIcon,
  redo: Lucide.Redo2Icon,
  retry: Lucide.RotateCwIcon,
  ring: Lucide.CircleIcon,
  ruler: Lucide.RulerIcon,
  /** A length between two points: Measure, a plain ruler, never a dimension line. */
  measure: Lucide.RulerIcon,
  /** The sizes written on the parts (the Structure step's *Sizes*): a dimension line. */
  sizes: Lucide.RulerDimensionLineIcon,
  rupee: Lucide.IndianRupeeIcon,
  /** A dish on its arm: a satellite dish's mark on the studio's plan. */
  'satellite-dish': Lucide.SatelliteDishIcon,
  scales: Lucide.ScaleIcon,
  'scan-roof': ScanRoofIcon,
  search: Lucide.SearchIcon,
  send: Lucide.SendIcon,
  shapes: Lucide.ShapesIcon,
  shield: Lucide.ShieldIcon,
  'shield-check': Lucide.ShieldCheckIcon,
  sidebar: Lucide.PanelLeftIcon,
  'sign-out': Lucide.LogOutIcon,
  sliders: Lucide.SlidersHorizontalIcon,
  snowflake: Lucide.SnowflakeIcon,
  'solar-panel': Lucide.SolarPanelIcon,
  sort: Lucide.ArrowUpDownIcon,
  spark: Lucide.SparklesIcon,
  spreadsheet: Lucide.SheetIcon,
  star: Lucide.StarIcon,
  steps: StepsIcon,
  /** A walkway of the Structure step: its paths, its sheet. */
  walkway: WalkwayIcon,
  /** A walkway's rail along an edge. */
  rail: RailIcon,
  storeys: StoreysIcon,
  sun: Lucide.SunIcon,
  thermometer: Lucide.ThermometerIcon,
  /** A whirl of wind: a storm's or a cyclone's mark. */
  tornado: Lucide.TornadoIcon,
  trash: Lucide.TrashIcon,
  /** A tree: a tree's, a palm's or a bush's mark on the studio's plan. */
  tree: Lucide.TreeDeciduousIcon,
  trim: TrimIcon,
  'trend-down': Lucide.TrendingDownIcon,
  'trend-up': Lucide.TrendingUpIcon,
  /** A turn about a middle: the same arrow as `retry`, named for the shape it is drawn as here. */
  turn: Lucide.RotateCwIcon,
  flip: Lucide.FlipHorizontal2Icon,
  truck: Lucide.TruckIcon,
  undo: Lucide.Undo2Icon,
  /** A plug out of its socket: panels on no string. */
  unplug: Lucide.UnplugIcon,
  upload: Lucide.UploadIcon,
  /** A pole with its wires: a pole's, a light's or a tower's mark on the studio's plan. */
  'utility-pole': Lucide.UtilityPoleIcon,
  user: Lucide.UserIcon,
  'user-minus': Lucide.UserMinusIcon,
  'user-plus': Lucide.UserPlusIcon,
  wallet: Lucide.WalletIcon,
  /** Waves: the sea. */
  waves: Lucide.WavesHorizontalIcon,
  /** Moving air: a vent's or a wind turbine's mark on the studio's plan. */
  wind: Lucide.WindIcon,
  wrench: Lucide.WrenchIcon,
} as const;

/** A glyph's name: a key of `SHELL_GLYPHS`, so a name with no drawing cannot be written. */
export type ShellGlyphName = keyof typeof SHELL_GLYPHS;
