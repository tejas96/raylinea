import type { TranslatedText } from '@raylinea/contracts';
import type { RoadNote, RoadSide } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { LINE_UP_ACT } from './studio-line-up';
import { NORTH_WORD } from './studio-picture';
import { POINT_LETTER } from './studio-sun';

type T = Translator['t'];

/**
 * The road view (part i; board frames 1 to 19): the street photo of the house with the
 * design drawn on it. Its tool and its box's acts, the four sides, the notes of the big view, what
 * it says while a photo is found, when there is none and when it did not load, and the line-up
 * sheet's one line and its arrows. Done, Close, Moved, Back to automatic, Try again, Line up, North
 * and the four points' letters are the studio's own words.
 */
const ROAD = {
  tool: /*i18n*/ { id: 'Road view' },
  close: /*i18n*/ { id: 'Close the street view' },
  big: /*i18n*/ { id: 'Show the street view big' },
  resize: /*i18n*/ { id: 'Resize the street view' },
  designResize: /*i18n*/ { id: 'Resize the design' },
  back: /*i18n*/ { id: 'Back to the design' },
  designBig: /*i18n*/ { id: 'Show the design big' },
  seeFrom: /*i18n*/ { id: 'See it from' },
  east: /*i18n*/ { id: 'East' },
  south: /*i18n*/ { id: 'South' },
  west: /*i18n*/ { id: 'West' },
  sideOff: /*i18n*/ { id: 'No street photo on this side' },
  hint: /*i18n*/ { id: 'Drag the camera to look from another spot, or drag in the photo.' },
  hintPhone: /*i18n*/ { id: 'Drag the camera to look from another spot.' },
  finding: /*i18n*/ { id: 'Finding the street photo that sees this house…' },
  noneTitle: /*i18n*/ { id: 'No street photo of this house' },
  noneHint: /*i18n*/ { id: 'Google has no street photo that sees this house.' },
  failedTitle: /*i18n*/ { id: 'The street photo didn’t load' },
  failedHint: /*i18n*/ { id: 'Check the internet and try again. Your design is safe.' },
  failedLine: /*i18n*/ { id: 'The street photo didn’t load. Your design is safe.' },
  notLinedUp: /*i18n*/ {
    id: 'The design is not on the roof yet. Line it up once for this house.',
  },
  viewOnly: /*i18n*/ { id: 'You can look around. Only the designer can line it up.' },
  ownPicture: /*i18n*/ {
    id: 'This design is on your own picture, so the street view opens big.',
  },
  noHeights: /*i18n*/ {
    id: 'No height data here, so this is the nearest photo. Check that it shows this house.',
  },
  sheetLine: /*i18n*/ { id: 'Drag the line onto the roof’s top edge. Once for this house.' },
  photoLabel: /*i18n*/ { id: 'Google’s street photo of the house, with the design drawn on it' },
  camera: /*i18n*/ { id: 'Move the camera' },
  cameraTurn: /*i18n*/ { id: 'Turn the camera' },
  edgeGrip: /*i18n*/ { id: 'Drag the roof’s edge' },
  nudgeLeft: /*i18n*/ { id: 'Move the design left' },
  nudgeRight: /*i18n*/ { id: 'Move the design right' },
  nudgeUp: /*i18n*/ { id: 'Lift the design' },
  nudgeDown: /*i18n*/ { id: 'Lower the design' },
} as const;

const SIDE = {
  north: NORTH_WORD,
  east: ROAD.east,
  south: ROAD.south,
  west: ROAD.west,
} as const satisfies Record<RoadSide, unknown>;

const SIDE_SHORT = POINT_LETTER satisfies Record<RoadSide, unknown>;

const NOTE = {
  not_lined_up: ROAD.notLinedUp,
  view_only: ROAD.viewOnly,
  own_picture: ROAD.ownPicture,
  no_height_data: ROAD.noHeights,
} as const satisfies Record<NonNullable<RoadNote>, unknown>;

/** The road view's words, part of the studio canvas's (`studioCanvasWords`). */
export function studioRoadWords(t: T) {
  return {
    roadTool: t(ROAD.tool),
    roadClose: t(ROAD.close),
    roadBig: t(ROAD.big),
    /** The grips that size the small boxes: the street photo's, and the small design's. */
    roadResize: t(ROAD.resize),
    roadDesignResize: t(ROAD.designResize),
    roadBack: t(ROAD.back),
    roadDesignBig: t(ROAD.designBig),
    roadSeeFrom: t(ROAD.seeFrom),
    /** A side's name: whole where there is room, its letter on a phone. */
    roadSide: (side: RoadSide, short: boolean): TranslatedText =>
      t((short ? SIDE_SHORT : SIDE)[side]),
    roadSideOff: t(ROAD.sideOff),
    /** The one hint beside the design: the two ways to move the camera where both show. */
    roadHint: (phone: boolean): TranslatedText => t(phone ? ROAD.hintPhone : ROAD.hint),
    roadFinding: t(ROAD.finding),
    roadNoneTitle: t(ROAD.noneTitle),
    roadNoneHint: t(ROAD.noneHint),
    roadFailedTitle: t(ROAD.failedTitle),
    roadFailedHint: t(ROAD.failedHint),
    roadFailedLine: t(ROAD.failedLine),
    /** The big view's one note. */
    roadNote: (note: NonNullable<RoadNote>): TranslatedText => t(NOTE[note]),
    roadLineUp: t(LINE_UP_ACT),
    roadSheetLine: t(ROAD.sheetLine),
    roadPhotoLabel: t(ROAD.photoLabel),
    roadCamera: t(ROAD.camera),
    roadCameraTurn: t(ROAD.cameraTurn),
    roadEdgeGrip: t(ROAD.edgeGrip),
    /** The line-up cross's arrows: across the photo, and the lift. */
    roadNudge: {
      left: t(ROAD.nudgeLeft),
      right: t(ROAD.nudgeRight),
      up: t(ROAD.nudgeUp),
      down: t(ROAD.nudgeDown),
    },
  };
}
