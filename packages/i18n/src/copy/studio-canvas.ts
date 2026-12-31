import type { TranslatedText } from '@raylinea/contracts';
import type { NoPictureReason, StepLock, StudioStep } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { shownAsSent } from './assembled';
import { MAP_SURFACE } from './map-surface';
import { designPageWords } from './site-details';
import { studioAfterBuildWords } from './studio-after-build';
import { studioApprovalWords } from './studio-approval';
import { studioBomWords } from './studio-bom';
import { studioDrawingsWords } from './studio-drawings';
import { studioEnergyWords } from './studio-energy';
import { studioFacesWords } from './studio-faces';
import { studioHeightWords } from './studio-height';
import { studioLengthWords } from './studio-length';
import { studioLidarWords } from './studio-lidar';
import { studioLineUpWords } from './studio-line-up';
import { studioMeasureWords } from './studio-measure';
import { studioObjectsWords } from './studio-objects';
import { studioObjectsCopiesWords } from './studio-objects-copies';
import { studioObjectsListWords } from './studio-objects-list';
import { studioPanelsWords } from './studio-panels';
import { studioPaperSetWords } from './studio-paper-set';
import { studioPictureWords } from './studio-picture';
import { studioProposalWords } from './studio-proposal';
import { studioResultWords } from './studio-result';
import { studioRoadWords } from './studio-road';
import { studioRoofWords } from './studio-roof';
import { studioRoofListWords } from './studio-roof-list';
import { studioSheetWords } from './studio-sheet';
import { studioSiteWords } from './studio-site';
import { studioSizeWords } from './studio-size';
import { studioStairsWords } from './studio-stairs';
import { studioSteelWords } from './studio-steel';
import { STEP_NAME } from './studio-step-names';
import { studioSunWords } from './studio-sun';
import { studioWeatherWords } from './studio-weather';
import { studioWiringWords } from './studio-wiring';

export type { BomFigures } from './studio-bom-spec';
export type { CodeWindFigures } from './studio-code-wind';
export { frameKindNamed, frameNameOf } from './studio-steel-frame-named';
export type { NoteFigures } from './studio-steel-said';
export { type StudioWeatherWords, studioWeatherWords } from './studio-weather';
export type { StudioWiringWords } from './studio-wiring';
export {
  type MarketNames,
  marketNamesOf,
  type WiringFigures,
  wiringFiguresOf,
} from './studio-wiring-figures';

type T = Translator['t'];

const CANVAS = {
  back: /*i18n*/ { id: 'Back' },
  leave: /*i18n*/ { id: 'Leave the design' },
  saved: /*i18n*/ { id: 'Saved' },
  saving: /*i18n*/ { id: 'Saving' },
  offline: /*i18n*/ { id: 'No connection · not saved' },
  offlineGoOn: /*i18n*/ { id: 'No connection. Not saved yet, you can go on.' },
  leaveUnsaved: /*i18n*/ {
    id: 'Your last change is not saved yet. If you leave now, it is lost.',
  },
  failed: /*i18n*/ { id: 'Not saved' },
  tryAgain: /*i18n*/ { id: 'Try again' },
  viewOnly: /*i18n*/ { id: 'View only' },
  editingNow: /*i18n*/ { id: 'View only · {name} is editing' },
  savedFirst: /*i18n*/ { id: '{name} saved at {time}. Your change is not saved.' },
  savedFirstUnknown: /*i18n*/ { id: 'Someone else saved at {time}. Your change is not saved.' },
  openTheirs: /*i18n*/ { id: 'Open theirs' },
  lostChange: /*i18n*/ { id: 'You were signed out. Your last change was not saved.' },
  lostChangeWaits: /*i18n*/ {
    id: 'Your last change was not saved. To use it, first undo your new changes.',
  },
  useIt: /*i18n*/ { id: 'Use it' },
  leaveIt: /*i18n*/ { id: 'Leave it' },
  closed: /*i18n*/ { id: 'This lead is closed. Changes are not saved.' },
  opening: /*i18n*/ { id: 'Opening the studio' },

  changeSite: /*i18n*/ { id: 'Site: change the place and details' },
  siteWaitsForSave: /*i18n*/ {
    id: 'Your last change is not saved yet. Site details open once it is.',
  },
  steps: /*i18n*/ { id: 'Steps' },
  stepNumbered: /*i18n*/ { id: '{number} · {step}' },
  nextStep: /*i18n*/ { id: 'Next step: {step}' },
  previousStep: /*i18n*/ { id: 'Back to {step}' },
  stepDone: /*i18n*/ { id: 'Done' },
  stepsSoFar: /*i18n*/ { id: 'Step {number} of {total}' },
  needsRoof: /*i18n*/ { id: 'Draw a roof first' },

  skyPicture: /*i18n*/ { id: 'Sky picture' },
  yourPicture: /*i18n*/ { id: 'Your picture' },
  noPicture: /*i18n*/ { id: 'No picture' },
  pictureLabel: /*i18n*/ { id: 'Picture: {name}' },
  fromGoogle: /*i18n*/ { id: 'Google' },
  // Google's own name for its credit: never translated (Google's attribution rules).
  googleMaps: /*i18n*/ { id: 'Google Maps' },
  pictureLine: /*i18n*/ { id: '{source} · {detail}' },
  skyLoading: /*i18n*/ { id: 'Loading the sky picture' },
  yourLine: /*i18n*/ { id: 'Photo, drone map or plan, from above' },
  yourComing: /*i18n*/ { id: 'Adding your own picture is coming soon' },
  noLine: /*i18n*/ { id: 'Type the size instead' },
  pictureGuide: /*i18n*/ { id: 'The picture is a guide. Lengths you set are the true size.' },
  pickedNone: /*i18n*/ { id: 'No picture: type the size, or draw on the grid.' },
  notSetUp: /*i18n*/ { id: 'No sky picture is set up yet. Type the size, or draw on the grid.' },
  notAnswered: /*i18n*/ { id: 'The sky picture did not load. Type the size, or draw on the grid.' },
  ownNotAnswered: /*i18n*/ {
    id: 'Your picture did not load. Try again, or draw on the grid.',
  },
  notCovered: /*i18n*/ {
    id: 'There is no sky picture of this place. Type the size, or draw on the grid.',
  },
  pictureUpdated: /*i18n*/ { id: 'Picture updated · check the outline' },
  pictureChecked: /*i18n*/ { id: 'Checked' },

  units: /*i18n*/ { id: 'Measurement units' },
  picture: /*i18n*/ { id: 'Picture' },
  closePicture: /*i18n*/ { id: 'Close Picture' },
  topView: /*i18n*/ { id: 'Top view' },
  threeDView: /*i18n*/ { id: '3D view' },
  closeThreeD: /*i18n*/ { id: 'Close 3D view' },
  lengths: /*i18n*/ { id: 'Lengths' },
  undo: /*i18n*/ { id: 'Undo' },
  redo: /*i18n*/ { id: 'Redo' },
  pin: /*i18n*/ { id: 'Pin' },
  wholeView: /*i18n*/ { id: 'Show all the roofs' },
  /** Why Zoom in is grey: the camera is as near as it comes. */
  zoomInEnd: /*i18n*/ { id: 'Zoomed in as far as it goes' },
  /** Why Zoom out is grey: the camera is as far out as it goes. */
  zoomOutEnd: /*i18n*/ { id: 'Zoomed out as far as it goes' },
  mapKeys: /*i18n*/ { id: 'Map. Arrow keys move it, and plus and minus zoom.' },

  drawRoof: /*i18n*/ { id: 'Draw a roof' },
  noScene: /*i18n*/ { id: 'The 3D view cannot start on this device. Try another browser.' },
} as const;

const STEP_LOCK = {
  needs_roof: CANVAS.needsRoof,
} as const satisfies Record<StepLock, unknown>;

const NO_PICTURE = {
  picked: CANVAS.pickedNone,
  not_set_up: CANVAS.notSetUp,
  not_answered: CANVAS.notAnswered,
  own_not_answered: CANVAS.ownNotAnswered,
  not_covered: CANVAS.notCovered,
} as const satisfies Record<NoPictureReason, unknown>;

/** The studio's canvas: its bar, step rail, picture chip, tools and states. */
export function studioCanvasWords(t: T) {
  const objects = studioObjectsWords(t);
  const steel = studioSteelWords(t);
  return {
    /** The studio's title: the site's own name as the company wrote it, else "Design 2". */
    designName: (siteName: string | null, ordinal: number): TranslatedText =>
      siteName === null ? designPageWords(t).named(ordinal) : shownAsSent(siteName),
    back: t(CANVAS.back),
    /** Out of the studio, to the lead or the list the design was opened from. */
    leave: t(CANVAS.leave),
    saved: t(CANVAS.saved),
    saving: t(CANVAS.saving),
    offline: t(CANVAS.offline),
    offlineGoOn: t(CANVAS.offlineGoOn),
    leaveUnsaved: t(CANVAS.leaveUnsaved),
    failed: t(CANVAS.failed),
    tryAgain: t(CANVAS.tryAgain),
    viewOnly: t(CANVAS.viewOnly),
    /** "View only · Priya is editing". */
    editingNow: (name: string) => t(CANVAS.editingNow, { name }),
    /** Who saved first, and when: a name and a time already in the company's own format. */
    savedFirst: (name: string | null, time: string) =>
      name === null || name === ''
        ? t(CANVAS.savedFirstUnknown, { time })
        : t(CANVAS.savedFirst, { name, time }),
    openTheirs: t(CANVAS.openTheirs),
    lostChange: t(CANVAS.lostChange),
    lostChangeWaits: t(CANVAS.lostChangeWaits),
    useIt: t(CANVAS.useIt),
    leaveIt: t(CANVAS.leaveIt),
    closed: t(CANVAS.closed),
    opening: t(CANVAS.opening),
    steps: t(CANVAS.steps),
    step: (step: StudioStep): TranslatedText => t(STEP_NAME[step]),
    /** "2 · Roof": a step with its number on the switcher and in its list. */
    stepNumbered: (number: number, step: StudioStep): TranslatedText =>
      t(CANVAS.stepNumbered, { number, step: t(STEP_NAME[step]) }),
    nextStep: (step: StudioStep): TranslatedText =>
      t(CANVAS.nextStep, { step: t(STEP_NAME[step]) }),
    previousStep: (step: StudioStep): TranslatedText =>
      t(CANVAS.previousStep, { step: t(STEP_NAME[step]) }),
    stepDone: t(CANVAS.stepDone),
    /** "Step 2 of 7": how far the design has come, in words beside the switcher's border. */
    stepsSoFar: (number: number, total: number): TranslatedText =>
      t(CANVAS.stepsSoFar, { number, total }),
    stepLock: (lock: StepLock): TranslatedText => t(STEP_LOCK[lock]),
    /** What a screen reader says for the site step: its word first, then that a press changes it. */
    changeSite: t(CANVAS.changeSite),
    /** Why the site step waits: leaving now would lose a change still on its way. */
    siteWaitsForSave: t(CANVAS.siteWaitsForSave),
    skyPicture: t(CANVAS.skyPicture),
    yourPicture: t(CANVAS.yourPicture),
    noPicture: t(CANVAS.noPicture),
    pictureLabel: (name: string) => t(CANVAS.pictureLabel, { name }),
    /** The provider's name on the chip; one a newer api learned shows as sent. */
    source: (source: string) =>
      source === 'google' || source === 'google_solar' ? t(CANVAS.fromGoogle) : shownAsSent(source),
    /** Google's logo, as a screen reader says it; never translated. */
    googleMaps: t(CANVAS.googleMaps),
    /** The line under the picture's name: who gave it and how sharp it is, as "Google · 30 cm". */
    pictureLine: (source: string, detail: string) => t(CANVAS.pictureLine, { source, detail }),
    skyLoading: t(CANVAS.skyLoading),
    yourLine: t(CANVAS.yourLine),
    yourComing: t(CANVAS.yourComing),
    noLine: t(CANVAS.noLine),
    pictureGuide: t(CANVAS.pictureGuide),
    noPictureWhy: (reason: NoPictureReason): TranslatedText => t(NO_PICTURE[reason]),
    pictureUpdated: t(CANVAS.pictureUpdated),
    pictureChecked: t(CANVAS.pictureChecked),
    /** The name of the metres-or-feet pill in the head. */
    units: t(CANVAS.units),
    /** The picture panel's title, over its three pictures. */
    picture: t(CANVAS.picture),
    closePicture: t(CANVAS.closePicture),
    topView: t(CANVAS.topView),
    threeDView: t(CANVAS.threeDView),
    closeThreeD: t(CANVAS.closeThreeD),
    lengths: t(CANVAS.lengths),
    undo: t(CANVAS.undo),
    redo: t(CANVAS.redo),
    pin: t(CANVAS.pin),
    zoomIn: t(MAP_SURFACE.zoomIn),
    zoomOut: t(MAP_SURFACE.zoomOut),
    zoomInEnd: t(CANVAS.zoomInEnd),
    zoomOutEnd: t(CANVAS.zoomOutEnd),
    wholeView: t(CANVAS.wholeView),
    /** The map's own name for a screen reader, with the keys that move it. */
    mapKeys: t(CANVAS.mapKeys),
    drawRoof: t(CANVAS.drawRoof),
    ...studioRoofWords(t),
    ...studioRoofListWords(t),
    ...studioLengthWords(t),
    ...studioSizeWords(t),
    ...studioSheetWords(t),
    ...studioStairsWords(t),
    ...objects,
    ...studioObjectsListWords(t, objects.objectKind, objects.objectsTab('ground')),
    ...studioObjectsCopiesWords(t),
    ...studioFacesWords(t),
    ...studioHeightWords(t),
    ...studioPictureWords(t),
    ...studioSiteWords(t),
    ...studioLineUpWords(t),
    ...studioRoadWords(t),
    ...studioLidarWords(t),
    ...studioSunWords(t),
    ...studioMeasureWords(t),
    /** The Panels step's own words. */
    panel: studioPanelsWords(t, objects.objectKind),
    /** The Structure step's own words. */
    steel,
    /** The Structure step's weather view. */
    weather: studioWeatherWords(t),
    /** The Wiring step's own words. */
    wiring: studioWiringWords(t),
    /** The Result step's own words, its energy window's, its BOM's, its drawings', its signs' and its proposal's. */
    result: studioResultWords(t),
    energy: studioEnergyWords(t),
    drawings: studioDrawingsWords(t),
    paperSet: studioPaperSetWords(t),
    approval: studioApprovalWords(t),
    afterBuild: studioAfterBuildWords(t),
    proposal: studioProposalWords(t),
    bom: studioBomWords(t, steel),
    noScene: t(CANVAS.noScene),
  };
}

export type StudioCanvasWords = ReturnType<typeof studioCanvasWords>;
