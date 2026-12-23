import { describe, expect, it } from 'vitest';
import { type FocusFacts, focusOf } from '../../src/studio/focus';
import { roadSightAsked, roadViewHasPlace } from '../../src/studio/focus-road';
import { stripHasPlace } from '../../src/studio/focus-strip';

const FACTS: FocusFacts = {
  job: 'looking',
  view: 'top',
  phone: false,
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

describe('the Road view tool (part i; board frame 1)', () => {
  it.each([
    ['in the top view, with a roof', {}, 'shown'],
    ['for a reader too: looking changes nothing', { canEdit: false }, 'shown'],
    ['while the photo stands beside the design on a desktop', { road: 'beside' }, 'shown'],
    ['with Roofs open on a desktop', { job: 'roofs' }, 'shown'],
    ['before a roof stands: the house can be looked at first', { hasRoof: false }, 'shown'],
    ['before a roof stands, on a phone', { hasRoof: false, phone: true }, 'shown'],
    ['before a roof stands, for a reader', { hasRoof: false, canEdit: false }, 'shown'],
    ['where the road view is not offered', { road: null }, 'hidden'],
    ['in the 3D view (board frame 20)', { view: '3d' }, 'shown'],
    ['in a side view', { view: 'north' }, 'hidden'],
    ['in LiDAR', { view: '3d', lidar: true }, 'hidden'],
    [
      'in 3D, beside the design on a phone: the photo’s own × closes it',
      { view: '3d', road: 'beside', phone: true },
      'hidden',
    ],
    [
      'in 3D, with the strip holding a phone’s foot',
      { view: '3d', sunOpen: true, phone: true },
      'hidden',
    ],
    ['while a roof is drawn', { job: 'drawing' }, 'hidden'],
    ['with Roofs open at a phone’s foot', { job: 'roofs', phone: true }, 'hidden'],
    [
      'beside the design on a phone: the photo’s own × closes it',
      { road: 'beside', phone: true },
      'hidden',
    ],
    ['in the big view: the photo’s own × closes it', { road: 'big' }, 'hidden'],
  ] as const)('%s: %s', (_name, facts, road) => {
    expect(partsOf(facts as Partial<FocusFacts>).road).toBe(road);
  });
});

describe('the street photo beside the design (board frame 2)', () => {
  it('leaves a desktop’s tools where they stand', () => {
    expect(partsOf({ road: 'beside' })).toEqual(partsOf({}));
  });

  it('has a phone’s foot alone: the foot’s tools step aside', () => {
    const parts = partsOf({ road: 'beside', phone: true });
    expect(parts).toMatchObject({
      pencil: 'hidden',
      roofs: 'hidden',
      layers: 'hidden',
      zoom: 'hidden',
      lidar: 'hidden',
      undo: 'hidden',
      redo: 'hidden',
      bottomBar: 'hidden',
      road: 'hidden',
    });
    // The head stays: the steps, the picture and the compass are not at the foot.
    expect(parts).toMatchObject({ stepSwitcher: 'shown', pictureChip: 'shown', compass: 'shown' });
  });

  it('gives the foot back when a job starts on a desktop', () => {
    expect(partsOf({ road: 'beside', job: 'drawing' })).toEqual({
      ...partsOf({ job: 'drawing' }),
    });
  });
});

describe('the street photo big (board frame 3)', () => {
  it.each([[false], [true]] as const)('sets every part of the studio aside (phone %s)', (phone) => {
    expect(partsOf({ road: 'big', phone })).toEqual({
      stepSwitcher: 'hidden',
      pictureChip: 'hidden',
      pencil: 'hidden',
      roofs: 'hidden',
      magnet: 'hidden',
      undo: 'hidden',
      redo: 'hidden',
      wipe: 'hidden',
      layers: 'hidden',
      closeThreeD: 'hidden',
      zoom: 'hidden',
      compass: 'hidden',
      otherHandles: 'hidden',
      lengthLabels: 'hidden',
      bottomBar: 'hidden',
      lidar: 'hidden',
      sun: 'hidden',
      road: 'hidden',
      // The photo's own Sun tool and the small design in its corner (board frame 11).
      roadSun: 'shown',
      roadDesign: 'shown',
      sceneSun: 'hidden',
    });
  });

  it('brings the save mark back when saving needs the person', () => {
    expect(partsOf({ road: 'big', saveAsks: true }).stepSwitcher).toBe('mark');
  });
});

describe('the sun over the street photo big (board frame 11)', () => {
  it.each([
    ['big, on a desktop: the tool shows', { road: 'big' }, 'shown', 'shown'],
    ['big, for a reader too', { road: 'big', canEdit: false }, 'shown', 'shown'],
    ['big, on a phone: the tool shows at the foot', { road: 'big', phone: true }, 'shown', 'shown'],
    [
      'the strip open on a desktop: the tool is on, the design stays',
      { road: 'big', sunOpen: true },
      'on',
      'shown',
    ],
    [
      'the strip open on a phone: it has the foot alone, its × closes it',
      { road: 'big', sunOpen: true, phone: true },
      'hidden',
      'hidden',
    ],
    ['beside the design: no sun on the photo', { road: 'beside' }, 'hidden', 'hidden'],
    ['the road view closed', {}, 'hidden', 'hidden'],
    ['before a roof stands', { road: 'big', hasRoof: false }, 'hidden', 'hidden'],
  ] as const)('%s', (_name, facts, roadSun, roadDesign) => {
    const parts = partsOf(facts as Partial<FocusFacts>);
    expect(parts.roadSun).toBe(roadSun);
    expect(parts.roadDesign).toBe(roadDesign);
  });

  it('keeps the studio’s own Sun tool hidden: the photo’s is the one', () => {
    expect(partsOf({ road: 'big', sunOpen: true }).sun).toBe('hidden');
    expect(partsOf({ road: 'big' }).sun).toBe('hidden');
  });
});

describe('where the time strip has a sun to show (board frame 11)', () => {
  it.each([
    ['the 3D view', '3d', 'closed', false, true],
    ['the top view, the road view closed', 'top', 'closed', false, false],
    ['the top view, the photo beside the design', 'top', 'beside', false, false],
    ['the street photo big', 'top', 'big', false, true],
    ['under the street photo’s line-up sheet', 'top', 'big', true, false],
  ] as const)('%s', (_name, view, open, lining, has) => {
    expect(stripHasPlace(view, { open, lining })).toBe(has);
  });
});

describe('the road view in the 3D view (board frames 20 to 22)', () => {
  it.each([
    ['the top view', 'top', false, true],
    ['the 3D view', '3d', false, true],
    ['LiDAR', '3d', true, false],
    ['a side view', 'east', false, false],
  ] as const)('lives in %s: %s', (_name, view, lidar, has) => {
    expect(roadViewHasPlace(view, lidar)).toBe(has);
  });

  it('beside the design on a desktop leaves the 3D view’s tools where they stand', () => {
    expect(partsOf({ view: '3d', road: 'beside' })).toEqual(partsOf({ view: '3d' }));
  });

  it('beside the design on a phone holds the foot alone; the 3D view’s × stays', () => {
    const parts = partsOf({ view: '3d', road: 'beside', phone: true });
    expect(parts).toMatchObject({
      lidar: 'hidden',
      zoom: 'hidden',
      undo: 'hidden',
      roofs: 'hidden',
      bottomBar: 'hidden',
      sun: 'hidden',
      road: 'hidden',
      closeThreeD: 'shown',
    });
  });

  it.each([[false], [true]] as const)(
    'big sets every part of the 3D view aside (phone %s)',
    (phone) => {
      expect(partsOf({ view: '3d', road: 'big', phone })).toEqual(
        partsOf({ view: 'top', road: 'big', phone }),
      );
    },
  );
});

describe('the sun the design’s own scene draws (board frames 11 and 22)', () => {
  it.each([
    ['the top view', { view: 'top' }, 'hidden'],
    ['the top view, the street photo big', { view: 'top', road: 'big' }, 'hidden'],
    ['the 3D view', { view: '3d' }, 'shown'],
    ['the 3D view, the photo beside the design', { view: '3d', road: 'beside' }, 'shown'],
    [
      'the 3D view, the street photo big: the photo shows the sun',
      { view: '3d', road: 'big' },
      'hidden',
    ],
    ['LiDAR', { view: '3d', lidar: true }, 'shown'],
  ] as const)('%s', (_name, facts, sceneSun) => {
    expect(partsOf(facts as Partial<FocusFacts>).sceneSun).toBe(sceneSun);
  });
});

describe('the frame of the house with the photo’s camera (board frame 20)', () => {
  it.each([
    ['3D, beside the design', '3d', 'beside', true],
    ['3D, big', '3d', 'big', true],
    ['3D, closed', '3d', 'closed', false],
    ['the top view keeps its own frame', 'top', 'beside', false],
    ['a side view', 'north', 'beside', false],
  ] as const)('%s', (_name, view, open, asked) => {
    expect(roadSightAsked(view, open)).toBe(asked);
  });
});
