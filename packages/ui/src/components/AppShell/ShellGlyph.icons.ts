import * as Lucide from './ShellGlyph.lucide';
import { ROOF_GLYPHS, STEEL_GLYPHS } from './ShellGlyph.shapes';

/** An alert's bare mark, for a part that draws its own ring or badge: Lucide draws it only in a circle. */
const AlertMarkIcon = Lucide.createLucideIcon({
  name: 'alert-mark',
  node: [
    ['path', { d: 'M12 8v4', key: 'stem' }],
    ['path', { d: 'M12 16h.01', key: 'point' }],
  ],
});

/** Lucide's tick, its line starting at the short arm: whatever draws it, draws it as a hand does. */
const TickIcon = Lucide.createLucideIcon({
  name: 'check',
  node: [['path', { d: 'm4 12 5 5L20 6', key: 'tick' }]],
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

/**
 * Every icon `packages/ui` draws: Lucide's, and the ones it lacks drawn
 * in its style (24 box, 2 stroke, round ends). Named for the shape, never the product word it
 * stands for — the caller picks which shape means what.
 */
export const SHELL_GLYPHS = {
  ...ROOF_GLYPHS,
  ...STEEL_GLYPHS,
  alert: AlertMarkIcon,
  'alert-circle': Lucide.CircleAlertIcon,
  'alert-triangle': Lucide.TriangleAlertIcon,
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
  cart: Lucide.ShoppingCartIcon,
  chat: Lucide.MessageCircleIcon,
  check: TickIcon,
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
  /** A hammer: the steel, and the Structure step that makes it. */
  hammer: Lucide.HammerIcon,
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
  /** Not locked: it can move. */
  'lock-open': Lucide.LockOpenIcon,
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
  package: Lucide.PackageIcon,
  pair: Lucide.UsersRoundIcon,
  palette: Lucide.PaletteIcon,
  pause: Lucide.PauseIcon,
  play: Lucide.PlayIcon,
  /** A plug with a spark: the AC side of a design. */
  'plug-zap': Lucide.PlugZapIcon,
  pencil: Lucide.PencilIcon,
  people: Lucide.UsersIcon,
  'person-standing': Lucide.PersonStandingIcon,
  phone: Lucide.PhoneIcon,
  pin: Lucide.MapPinIcon,
  'pin-check': Lucide.MapPinCheckIcon,
  plus: Lucide.PlusIcon,
  'plus-circle': Lucide.CirclePlusIcon,
  printer: Lucide.PrinterIcon,
  recentre: Lucide.LocateFixedIcon,
  redo: Lucide.Redo2Icon,
  retry: Lucide.RotateCwIcon,
  ring: Lucide.CircleIcon,
  /** A box pulled at its corner: a size a person can change. */
  resize: Lucide.ScalingIcon,
  /** A plain ruler: Measure, and a note about a distance or a thickness. */
  measure: Lucide.RulerIcon,
  /** A dimension line: the lengths written on the parts or the roofs. */
  sizes: Lucide.RulerDimensionLineIcon,
  rupee: Lucide.IndianRupeeIcon,
  /** A dish on its arm: a satellite dish's mark on the studio's plan. */
  'satellite-dish': Lucide.SatelliteDishIcon,
  scales: Lucide.ScaleIcon,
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
  /** A walkway of the Structure step: its paths, its sheet. */
  /** A walkway's rail along an edge. */
  sun: Lucide.SunIcon,
  thermometer: Lucide.ThermometerIcon,
  /** A whirl of wind: a storm's or a cyclone's mark. */
  tornado: Lucide.TornadoIcon,
  trash: Lucide.TrashIcon,
  /** A tree: a tree's, a palm's or a bush's mark on the studio's plan. */
  tree: Lucide.TreeDeciduousIcon,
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
