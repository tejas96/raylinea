import {
  EMPTY_STUDIO_DOCUMENT,
  historyAfter,
  historyOf,
  historyUndone,
  type RoofStepEvent,
  type RoofStepState,
  type StudioDocument,
} from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import {
  historyStep,
  type StudioBackFacts,
  studioBack,
  undoRedoOf,
} from '../../src/react/studio-undo-back';

const IDLE: RoofStepState = { kind: 'idle', roof: null, picked: null, said: null };
const DRAWING: RoofStepState = {
  kind: 'drawing',
  corners: [],
  pointer: null,
  spot: null,
  refused: null,
  magnet: true,
  wiped: null,
};
const PICKED: RoofStepState = { ...IDLE, roof: 0, picked: { roof: 0, corner: 1 } };

/** The facts with nothing open; each row opens what it names. */
function run(open: Partial<StudioBackFacts>) {
  const done: string[] = [];
  const facts: StudioBackFacts = {
    lineUp: 'closed',
    closeLineUp: () => done.push('line-up'),
    road: 'closed',
    roadBack: () => done.push('road'),
    lidar: 'off',
    closeLidar: () => done.push('lidar'),
    rows: false,
    panel: 'none',
    closePanel: () => done.push('panel'),
    picturesOpen: false,
    closePictures: () => done.push('pictures'),
    viewOpen: false,
    closeView: () => done.push('view'),
    sun: 'closed',
    sunHeld: false,
    sunCalendar: false,
    closeSunCalendar: () => done.push('sun calendar'),
    closeSunChart: () => done.push('sun chart'),
    closeSun: () => done.push('sun'),
    sheetOpen: false,
    closeSheet: () => done.push('sheet'),
    stairsPlacing: false,
    stopStairs: () => done.push('stairs'),
    ownPicture: 'none',
    closeOwnPicture: () => done.push('your picture'),
    step: IDLE,
    act: (event: RoofStepEvent) => done.push(event.kind),
    ...open,
  };
  return { handled: studioBack(facts), done };
}

const ROOF: RoofStepState = { ...IDLE, roof: 1 };

describe('the system back closes the top thing open first, in the one order', () => {
  it.each([
    // what is open → handled here, what closed
    [
      'Match a corner, over the line-up sheet',
      { lineUp: 'match', panel: 'roofs' },
      true,
      ['line-up'],
    ],
    [
      'what the pencil opened, over the pictures and a sheet',
      { panel: 'roofs', picturesOpen: true, sheetOpen: true },
      true,
      ['panel'],
    ],
    ['the picker, over a sheet', { panel: 'picker', sheetOpen: true }, true, ['panel']],
    [
      'the road view’s line-up sheet, over Roofs',
      { road: 'lining', panel: 'roofs' },
      true,
      ['road'],
    ],
    ['a roof’s sheet, over the road view', { road: 'open', sheetOpen: true }, true, ['sheet']],
    [
      'the street photo big, over a roof’s sheet it covers',
      { road: 'big', sheetOpen: true },
      true,
      ['road'],
    ],
    ['the road view, over a picked roof', { road: 'open', step: ROOF }, true, ['road']],
    [
      'the pictures, over a sheet and a draft',
      { picturesOpen: true, sheetOpen: true, step: DRAWING },
      true,
      ['pictures'],
    ],
    [
      'the View panel, over a sheet and a draft',
      { viewOpen: true, sheetOpen: true, step: DRAWING },
      true,
      ['view'],
    ],
    ['the View panel, over the sun bar', { viewOpen: true, sun: 'bar' }, true, ['view']],
    [
      'a Your picture card, over a sheet',
      { ownPicture: 'card', sheetOpen: true },
      true,
      ['your picture'],
    ],
    [
      'a file read, over a picked roof',
      { ownPicture: 'reading', step: ROOF },
      true,
      ['your picture'],
    ],
    [
      'the View panel, over a Your picture card',
      { viewOpen: true, ownPicture: 'card' },
      true,
      ['view'],
    ],
    [
      'a roof’s sheet, over the sun bar it covers',
      { sun: 'bar', sheetOpen: true },
      true,
      ['sheet'],
    ],
    ['a roof’s sheet, over the sun chart', { sun: 'chart', sheetOpen: true }, true, ['sheet']],
    ['the sun chart, over its bar', { sun: 'chart' }, true, ['sun chart']],
    [
      'the calendar, over the sun chart and the strip',
      { sun: 'chart', sunCalendar: true },
      true,
      ['sun calendar'],
    ],
    [
      'a roof’s sheet, over the calendar',
      { sun: 'bar', sunCalendar: true, sheetOpen: true },
      true,
      ['sheet'],
    ],
    ['the sun bar, over a draft', { sun: 'bar', step: DRAWING }, true, ['sun']],
    [
      'a roof’s sheet in LiDAR, over the sun bar',
      { lidar: 'on', sun: 'bar', sheetOpen: true },
      true,
      ['sheet'],
    ],
    [
      'the time strip LiDAR holds open on a wide screen is LiDAR’s own: back turns LiDAR off (review #1)',
      { lidar: 'on', sun: 'bar', sunHeld: true },
      true,
      ['lidar'],
    ],
    [
      'the time strip the Sun tool opened in LiDAR on a phone: back closes the strip, LiDAR stays',
      { lidar: 'on', sun: 'bar' },
      true,
      ['sun'],
    ],
    [
      'LiDAR’s rows at a phone’s foot: LiDAR’s own back closes them first',
      { lidar: 'on', rows: true },
      true,
      ['lidar'],
    ],
    [
      'a wide screen: no rows to close, Esc turns LiDAR off over its strip (L23)',
      { lidar: 'on', sun: 'bar', sunHeld: true },
      true,
      ['lidar'],
    ],
    ['LiDAR, over a picked roof', { lidar: 'on', step: ROOF }, true, ['lidar']],
    [
      'placing the stairs, over a picked roof',
      { stairsPlacing: true, step: ROOF },
      true,
      ['stairs'],
    ],
    ['a roof’s sheet, over a draft', { sheetOpen: true, step: DRAWING }, true, ['sheet']],
    ['a drawing in hand', { step: DRAWING }, true, ['cancel']],
    ['a picked corner', { step: PICKED }, true, ['pick_corner']],
    ['a picked roof: it is let go before the studio is left', { step: ROOF }, true, ['let_go']],
    ['nothing: the way back leaves', {}, false, []],
  ] as const)('%s', (_why, open, handled, done) => {
    expect(run(open)).toEqual({ handled, done });
  });
});

describe('Undo and Redo name the change they take back or make again', () => {
  const empty = EMPTY_STUDIO_DOCUMENT;
  const roof = {
    id: 'r',
    corners: [
      { east: 0, north: 0 },
      { east: 8, north: 0 },
      { east: 8, north: 6 },
    ],
    edges: ['traced', 'traced', 'traced'],
    tracedOn: 'sky',
    height: null,
  } as const;
  const one: StudioDocument = { ...empty, roofs: [roof] };
  it.each([
    // the history, Undo or Redo → the change named
    ['Undo of a roof drawn', historyAfter(historyOf(empty), one), true, 'roof_added'],
    ['Redo of it', historyUndone(historyAfter(historyOf(empty), one)), false, 'roof_added'],
    ['Undo of a roof deleted', historyAfter(historyOf(one), empty), true, 'roof_deleted'],
  ] as const)('%s', (_why, history, undone, change) => {
    expect(historyStep(history, undone).change).toBe(change);
  });
});

describe('what Undo and Redo can do now', () => {
  const one = historyAfter(historyOf(EMPTY_STUDIO_DOCUMENT), EMPTY_STUDIO_DOCUMENT);
  const none = historyOf(EMPTY_STUDIO_DOCUMENT);
  // Undo and Redo read the step's kind, and while drawing its corners and faces alone.
  const held = (kind: 'sizing' | 'dragging') => ({ kind }) as unknown as RoofStepState;
  const BETWEEN: RoofStepState = { ...DRAWING, faces: 0 };
  const CORNER: RoofStepState = { ...DRAWING, corners: [{ east: 0, north: 0 }] };
  it.each([
    // the step, the history → can undo, can redo
    ['looking, with a past', IDLE, one, true, false],
    ['looking, with nothing done', IDLE, none, false, false],
    ['a length in hand: Undo puts it back', held('sizing'), one, true, false],
    ['a drag in hand: Undo puts it back', held('dragging'), one, true, false],
    [
      'a length in hand, nothing done yet: Undo still puts it back',
      held('sizing'),
      none,
      true,
      false,
    ],
    [
      'a drag in hand, nothing done yet: Undo still puts it back',
      held('dragging'),
      none,
      true,
      false,
    ],
    ['drawing a roof, no corner yet', DRAWING, one, false, false],
    ['drawing a roof, a corner placed', CORNER, none, true, false],
    ['between faces drawn by hand: Undo takes the last face back', BETWEEN, one, true, false],
    [
      'between faces, after an Undo: Redo brings it again',
      BETWEEN,
      historyUndone(one),
      false,
      true,
    ],
  ] as const)('%s', (_why, step, history, canUndo, canRedo) => {
    // Every change here is the Roof step's: the step walks it all.
    const walks = {
      undo: history.past.length > 0,
      redo: history.future.length > 0,
      undoWaitsIn: null,
      redoWaitsIn: null,
    };
    expect(undoRedoOf(true, step, walks)).toEqual({ canUndo, canRedo });
  });

  it.each([
    [
      'with nothing in hand, a change a later step made keeps Undo pressable, to say where',
      'idle',
      true,
    ],
    ['between faces drawn by hand it does not: the drawing in hand stays', 'between', false],
  ] as const)('%s', (_why, at, canUndo) => {
    const walks = {
      undo: false,
      redo: false,
      undoWaitsIn: 'objects',
      redoWaitsIn: 'objects',
    } as const;
    const step = at === 'idle' ? IDLE : BETWEEN;
    expect(undoRedoOf(true, step, walks)).toEqual({ canUndo, canRedo: canUndo });
  });
});
