import type { TranslatedText } from '@raylinea/contracts';
import {
  compassWayOf,
  type LidarFoot,
  type LidarHint,
  type LidarStatus,
  type RoofName,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { roofNameWord } from './studio-roof-kinds';
import { compassWord } from './studio-sheet';

type T = Translator['t'];

/**
 * LiDAR's words (LiDAR made simple): its button, head, card and a roof's sheet, the
 * one instruction under the head and the one note at the foot — each short, so it fits one line on
 * a phone.
 */
const LIDAR = {
  lidar: /*i18n*/ { id: 'LiDAR' },
  lidarOff: /*i18n*/ { id: 'Turn LiDAR off' },
  /** The two rows (the LiDAR board): their spoken name, and the phone's sliders tool that opens them. */
  rows: /*i18n*/ { id: 'Compare and Scan height' },
  rowsClose: /*i18n*/ { id: 'Close Compare and Scan height' },
  /** Compare's row: the drawn roofs against the scan; its two ends. */
  compare: /*i18n*/ { id: 'Compare' },
  compareScan: /*i18n*/ { id: 'Scan' },
  compareDrawn: /*i18n*/ { id: 'Drawn' },
  scanHeight: /*i18n*/ { id: 'Scan height' },
  /** Under the Scan height slider (D5): moving the scan moves every shade result worked on it. */
  scanHeightNote: /*i18n*/ { id: 'Shade times and Sunlight change with it.' },
  look: /*i18n*/ { id: 'Look' },
  heights: /*i18n*/ { id: 'Heights' },
  photo: /*i18n*/ { id: 'Photo' },
  offScan: /*i18n*/ { id: 'Off the scan' },
  offAway: /*i18n*/ { id: 'Off the scan: {distance} {way}' },
  offAwayHigh: /*i18n*/ { id: 'Off the scan: {distance} {way}, {height} high' },
  offHigh: /*i18n*/ { id: 'Off the scan: {height} high' },
  far: /*i18n*/ { id: 'Drag the roof onto its building' },
  unclear: /*i18n*/ { id: 'The scan is unclear here' },
  nudge: /*i18n*/ { id: 'Nudge 10 cm' },
  moveRoof: /*i18n*/ { id: 'Move the roof 10 cm' },
  moveBuilding: /*i18n*/ { id: 'Move the building 10 cm' },
  roofUp: /*i18n*/ { id: 'Move the roof up' },
  roofDown: /*i18n*/ { id: 'Move the roof down' },
  roofLeft: /*i18n*/ { id: 'Move the roof left' },
  roofRight: /*i18n*/ { id: 'Move the roof right' },
  buildingUp: /*i18n*/ { id: 'Move the building up' },
  buildingDown: /*i18n*/ { id: 'Move the building down' },
  buildingLeft: /*i18n*/ { id: 'Move the building left' },
  buildingRight: /*i18n*/ { id: 'Move the building right' },
  sloped: /*i18n*/ { id: 'Sloped roof: its height stays as drawn' },
  scanRange: /*i18n*/ { id: 'Scan {low} to {high}' },
  noScanRoof: /*i18n*/ { id: 'No scan roof here' },
  keyHeights: /*i18n*/ { id: 'Height above the street' },
  keySun: /*i18n*/ { id: 'Sun each roof keeps' },
  hintOpen: /*i18n*/ { id: 'Tap your roof to check its height.' },
  hintReader: /*i18n*/ { id: 'Tap your roof to see its height.' },
  hintThings: /*i18n*/ { id: 'Tap a thing to check its size and place.' },
  hintThingsReader: /*i18n*/ { id: 'Tap a thing to see its size.' },
  hintNowDrag: /*i18n*/ { id: 'Now drag.' },
  hintMoving: /*i18n*/ { id: 'Moving {distance}' },
  hintOnScan: /*i18n*/ { id: 'On the scan' },
  footMoved: /*i18n*/ { id: 'Moved {distance}' },
  footPlaced: /*i18n*/ {
    id: '{count, plural, one {# roof stands where the scan sees it} other {# roofs stand where the scan sees them}}',
  },
  hide: /*i18n*/ { id: 'Hide' },
  loading: /*i18n*/ { id: 'Loading the 3D scan…' },
  offlineLine: /*i18n*/ { id: 'You’re offline. LiDAR needs the internet. Your design is safe.' },
  failed: /*i18n*/ { id: 'The 3D scan did not open.' },
  noData: /*i18n*/ { id: 'No height data here' },
  noDataLine: /*i18n*/ { id: 'No 3D scan here. Your heights stay.' },
  cardHeight: /*i18n*/ { id: 'Height from the ground' },
  cardScan: /*i18n*/ { id: 'The scan' },
  cardNoRoof: /*i18n*/ { id: 'No roof here' },
  /** A scan building no roof is drawn on, tapped in LiDAR: its card's title. */
  scanBuilding: /*i18n*/ { id: 'A building on the scan' },
  /** Sunlight on a small device: the street stays uncoloured (S2.6). */
  footRoofsOnly: /*i18n*/ { id: 'This device shows Sunlight on your roofs only' },
  /** A roof's sun a year, before system losses: kWh/kWp is never translated. */
  sunKwh: /*i18n*/ { id: '{kwh} kWh/kWp a year' },
  /**
   * What the yearly figure is (D2): the place's yield at the best tilt, less this roof's shade,
   * before system losses — never the yield of a panel laid on the roof's own plane.
   */
  sunBeforeLosses: /*i18n*/ { id: 'Sun on this roof at the best tilt, before system losses' },
  sunKwhShare: /*i18n*/ { id: '{kwh} kWh/kWp a year · {share}' },
  /** A tap on Sunlight's key (L5): what its number means, for the whole view. */
  sunKeySays: /*i18n*/ { id: 'Sun at the best tilt, before system losses' },
  /** Close pins joined into one mark (L6): a tap zooms in until they part. */
  roofsJoined: /*i18n*/ { id: '{count, plural, one {# roof} other {# roofs}}' },
} as const;

/** The instruction under the head. */
function hintWord(t: T, hint: LidarHint, distance: string): TranslatedText {
  switch (hint.kind) {
    case 'open':
      return t(LIDAR.hintOpen);
    case 'reader':
      return t(LIDAR.hintReader);
    case 'things':
      return t(LIDAR.hintThings);
    case 'things_reader':
      return t(LIDAR.hintThingsReader);
    case 'now_drag':
      return t(LIDAR.hintNowDrag);
    case 'on_scan':
      return t(LIDAR.hintOnScan);
    default:
      return t(LIDAR.hintMoving, { distance });
  }
}

/** LiDAR's words, part of the studio canvas's (`studioCanvasWords`). */
export function studioLidarWords(t: T) {
  return {
    lidar: t(LIDAR.lidar),
    lidarOff: t(LIDAR.lidarOff),
    lidarRows: t(LIDAR.rows),
    lidarRowsClose: t(LIDAR.rowsClose),
    lidarCompare: t(LIDAR.compare),
    lidarCompareScan: t(LIDAR.compareScan),
    lidarCompareDrawn: t(LIDAR.compareDrawn),
    lidarScanHeight: t(LIDAR.scanHeight),
    lidarScanHeightNote: t(LIDAR.scanHeightNote),
    lidarLook: t(LIDAR.look),
    lidarHeights: t(LIDAR.heights),
    lidarPhoto: t(LIDAR.photo),
    /**
     * Where a roof stands against the scan, in one line; `distance` and `height` already formatted
     * in the reader's units.
     */
    lidarStatus: (
      status: LidarStatus,
      distance: (metres: number) => string,
      height: (metres: number) => string,
    ): TranslatedText => {
      if (status.kind === 'unclear') return t(LIDAR.unclear);
      if (status.kind === 'no_scan_roof') return t(LIDAR.noScanRoof);
      if (status.kind === 'beyond_reach') return t(LIDAR.far);
      const { shift, scanHeightM } = status;
      if (shift === null) {
        return scanHeightM === null
          ? t(LIDAR.offScan)
          : t(LIDAR.offHigh, { height: height(scanHeightM) });
      }
      const away = {
        distance: distance(Math.hypot(shift.east, shift.north)),
        way: compassWord(t, compassWayOf(shift)),
      };
      return scanHeightM === null
        ? t(LIDAR.offAway, away)
        : t(LIDAR.offAwayHigh, { ...away, height: height(scanHeightM) });
    },
    lidarRoofName: (name: RoofName) => roofNameWord(t, name),
    lidarSloped: t(LIDAR.sloped),
    lidarScanRange: (low: string, high: string) => t(LIDAR.scanRange, { low, high }),
    lidarNoScanRoof: t(LIDAR.noScanRoof),
    /** The line-up sheet's arrows. */
    lidarNudge: t(LIDAR.nudge),
    /** Row 2 of a roof's sheet in LiDAR: what Move moves, the roof or its whole building. */
    lidarMoveName: (what: 'roof' | 'building') =>
      t(what === 'building' ? LIDAR.moveBuilding : LIDAR.moveRoof),
    /** Its four arrows' names, for the roof or its building. */
    lidarMoveArrows: (what: 'roof' | 'building') =>
      what === 'building'
        ? {
            up: t(LIDAR.buildingUp),
            down: t(LIDAR.buildingDown),
            left: t(LIDAR.buildingLeft),
            right: t(LIDAR.buildingRight),
          }
        : {
            up: t(LIDAR.roofUp),
            down: t(LIDAR.roofDown),
            left: t(LIDAR.roofLeft),
            right: t(LIDAR.roofRight),
          },
    lidarKeyHeights: t(LIDAR.keyHeights),
    lidarKeySun: t(LIDAR.keySun),
    /** The instruction under the head; `distance` is a drag's, already formatted. */
    lidarHint: (hint: LidarHint, distance: string) => hintWord(t, hint, distance),
    /** The foot's line: moved how far, or how many roofs the system placed on the scan. */
    lidarFoot: (foot: LidarFoot, distance: string): TranslatedText =>
      foot.kind === 'moved'
        ? t(LIDAR.footMoved, { distance })
        : foot.kind === 'placed'
          ? t(LIDAR.footPlaced, { count: foot.count })
          : t(LIDAR.footRoofsOnly),
    lidarHide: t(LIDAR.hide),
    lidarLoading: t(LIDAR.loading),
    lidarOfflineLine: t(LIDAR.offlineLine),
    lidarFailed: t(LIDAR.failed),
    lidarNoData: t(LIDAR.noData),
    lidarNoDataLine: t(LIDAR.noDataLine),
    lidarCardHeight: t(LIDAR.cardHeight),
    lidarCardScan: t(LIDAR.cardScan),
    lidarCardNoRoof: t(LIDAR.cardNoRoof),
    lidarScanBuilding: t(LIDAR.scanBuilding),
    /** A roof's sun on its pin, in kWh per kWp a year, `kwh` already formatted. */
    lidarSunKwh: (kwh: string) => t(LIDAR.sunKwh, { kwh }),
    lidarSunBeforeLosses: t(LIDAR.sunBeforeLosses),
    /** What Sunlight's number means, said once for the whole view on a tap on its key. */
    lidarSunKeySays: t(LIDAR.sunKeySays),
    /** A joined mark's words: how many roofs it holds. */
    lidarRoofsJoined: (count: number) => t(LIDAR.roofsJoined, { count }),
    /** The roof sheet's sun: kWh per kWp and the share kept, each already formatted. */
    lidarSunKwhShare: (kwh: string, share: string) => t(LIDAR.sunKwhShare, { kwh, share }),
  };
}
