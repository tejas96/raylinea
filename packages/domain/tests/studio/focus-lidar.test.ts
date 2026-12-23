import { describe, expect, it } from 'vitest';
import { type FocusFacts, focusOf } from '../../src/studio/focus';
import { FOCUS_JOBS } from '../../src/studio/focus-job';

const FACTS: FocusFacts = {
  job: 'looking',
  view: 'top',
  phone: true,
  canEdit: true,
  hasRoof: true,
  slots: { undo: true, redo: true },
  lidar: false,
  sunOpen: false,
  sunHeld: false,
  lidarFoot: false,
  road: 'closed',
  saveAsks: false,
};
const partsOf = (facts: Partial<FocusFacts>) => focusOf({ ...FACTS, ...facts });

describe('LiDAR keeps only what it needs (board frames 5 and 16)', () => {
  const lidar = {
    stepSwitcher: 'hidden',
    pictureChip: 'hidden',
    pencil: 'hidden',
    roofs: 'hidden',
    magnet: 'hidden',
    wipe: 'hidden',
    undo: 'shown',
    redo: 'shown',
    // Neither the 2D switch nor the LiDAR button: its own × leaves LiDAR.
    layers: 'hidden',
    // Zoom in and Zoom out stay: the one way to zoom that needs no wheel and no second finger.
    zoom: 'shown',
    compass: 'shown',
    otherHandles: 'hidden',
    lengthLabels: 'hidden',
    bottomBar: 'hidden',
    lidar: 'hidden',
    sun: 'shown',
    road: 'hidden',
    roadSun: 'hidden',
    roadDesign: 'hidden',
    sceneSun: 'shown',
    closeThreeD: 'hidden',
  } as const;
  // On a wide screen LiDAR holds the time strip open: its Sun tool has nothing to do.
  const held = { ...lidar, sun: 'hidden' } as const;

  it.each([
    ['looking, on a phone', { job: 'looking', phone: true }, lidar],
    ['a job left open under it', { job: 'sheet', phone: false, sunHeld: true }, held],
    [
      'saving needs the person: its mark comes back',
      { saveAsks: true },
      { ...lidar, stepSwitcher: 'mark' },
    ],
    [
      'before anything changed: no Undo or Redo',
      { slots: { undo: false, redo: false } },
      { ...lidar, undo: 'hidden', redo: 'hidden' },
    ],
    [
      'a reader: Undo and Redo never come',
      { canEdit: false },
      { ...lidar, undo: 'hidden', redo: 'hidden' },
    ],
  ] as const)('%s', (_, facts, parts) => {
    expect(partsOf({ ...facts, view: '3d', lidar: true })).toEqual(parts);
  });

  it('a save mark that is fine stays away; one that needs the person shows off LiDAR too', () => {
    expect(partsOf({ view: '3d', lidar: true }).stepSwitcher).toBe('hidden');
    expect(partsOf({ job: 'drawing', saveAsks: true }).stepSwitcher).toBe('mark');
  });

  it('the LiDAR button waits for a roof, and steps aside in a job', () => {
    expect(partsOf({ hasRoof: false }).lidar).toBe('hidden');
    expect(partsOf({}).lidar).toBe('shown');
    expect(partsOf({ view: '3d' }).lidar).toBe('shown');
    expect(partsOf({ job: 'drawing' }).lidar).toBe('hidden');
  });
});

describe('the 3D view’s head', () => {
  it('the 3D head keeps the save mark and the compass alone, whatever the job', () => {
    for (const job of FOCUS_JOBS) {
      const parts = partsOf({ job, view: '3d' });
      expect([parts.pictureChip, parts.stepSwitcher, parts.compass]).toEqual([
        'hidden',
        'mark',
        'shown',
      ]);
    }
  });
});

/**
 * The one time strip (board frames 2, 13 and 15; the owner's rule for a phone's foot): what a
 * person opens at the foot stands there alone; the other foot controls step aside and come back.
 */
describe('the time strip and the tools (B8, N5)', () => {
  const lidarOn = { view: '3d', lidar: true } as const;

  it.each([
    [
      'a phone, the strip closed: Sun in its column, Zoom at the foot (N5)',
      { phone: true },
      ['shown', 'shown'],
    ],
    [
      'a phone, the strip open: it has the foot alone; Sun stays in the column at the top',
      { phone: true, sunOpen: true },
      ['shown', 'hidden'],
    ],
    [
      'a wide screen: LiDAR holds the strip open, so no Sun tool; Zoom stays beside it',
      { phone: false, sunOpen: true, sunHeld: true },
      ['hidden', 'shown'],
    ],
    [
      'a phone held sideways: nothing holds it, so the Sun tool opens it; Zoom stays',
      { phone: false, sunOpen: true },
      ['shown', 'shown'],
    ],
    [
      'a phone, LiDAR’s rows or its waiting line hold the foot: Zoom steps aside (L25)',
      { phone: true, lidarFoot: true },
      ['shown', 'hidden'],
    ],
  ] as const)('LiDAR on %s', (_, facts, [sun, zoom]) => {
    const parts = partsOf({ ...lidarOn, ...facts });
    expect([parts.sun, parts.zoom]).toEqual([sun, zoom]);
  });

  it('the 3D view on a phone, the strip open: every foot tool steps aside; × of the 3D view stays', () => {
    const parts = partsOf({ view: '3d', phone: true, sunOpen: true });
    expect(parts).toMatchObject({
      roofs: 'hidden',
      pencil: 'hidden',
      undo: 'hidden',
      redo: 'hidden',
      layers: 'hidden',
      lidar: 'hidden',
      zoom: 'hidden',
      // The strip's own × closes it.
      sun: 'hidden',
      road: 'hidden',
      closeThreeD: 'shown',
      compass: 'shown',
      stepSwitcher: 'mark',
    });
  });

  it('the 3D view on a phone, the strip closed: the tools are back', () => {
    const parts = partsOf({ view: '3d', phone: true });
    expect(parts).toMatchObject({ roofs: 'shown', lidar: 'shown', zoom: 'shown', sun: 'shown' });
  });

  it('the 3D view on a wide screen: the tools stay beside the open strip, and Sun closes it', () => {
    const open = partsOf({ view: '3d', phone: false, sunOpen: true });
    expect(open).toEqual(partsOf({ view: '3d', phone: false }));
    expect(open.sun).toBe('shown');
  });

  it('a roof’s sheet over the open strip on a phone: the sheet’s parts, as with the strip closed', () => {
    const facts = { view: '3d', phone: true, job: 'sheet' } as const;
    expect(partsOf({ ...facts, sunOpen: true })).toEqual(partsOf(facts));
  });
});
