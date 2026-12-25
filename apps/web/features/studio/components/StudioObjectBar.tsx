'use client';
import type { ObjectStands, ObjectsScreen } from '@raylinea/data/react';
import type { MeasurementSystem, ObjectKind } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, landFocusOn, ShellGlyph, useFormat } from '@raylinea/ui';
import { type ReactNode, useRef } from 'react';

/**
 * The picked thing's one small bar (frame 10): its name, where it stands and its size, then Size, Settings, Turn 90°,
 * Copy, Rows, Mirror, Best spot, Lock and Delete — every act shows, nothing is in a menu, each its icon
 * alone, a full 44 px target. Inside LiDAR, Rows, Mirror and Best spot wait for its ×: their pill
 * is the foot's, and LiDAR holds the foot (owner 2026-12-11). It stands beside the thing (owner 2026-12-05: its controls open next
 * to it; `StudioObjectsOverlay`). A found thing still glass offers Remove and Keep. While a kind
 * waits to be placed, the slim pill at the foot names it, with ×.
 */
export function StudioObjectBar({
  objects,
  units,
  editable,
  lidar,
  words,
}: {
  objects: ObjectsScreen;
  units: MeasurementSystem;
  editable: boolean;
  /** LiDAR is on: the acts whose pill holds the foot wait for its ×. */
  lidar: boolean;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const bar = useRef<HTMLFieldSetElement>(null);
  // The copy that fills the design takes Copy away with it: the focus lands on the bar's first act.
  const firstAct = useRef({
    focus: (options?: { preventScroll?: boolean }) =>
      bar.current?.querySelector('button')?.focus(options),
  });
  const { picked, moves, state } = objects;
  if (state.job?.kind === 'placing') {
    return <PlacingPill objects={objects} what={state.job.what} units={units} words={words} />;
  }
  if (picked === null) return null;
  const { stands } = objects;
  const size = words.objectWideTall(
    stands === null ? null : placeWord(stands, words),
    format.roofHeight(picked.width.metres, units),
    format.roofHeight(picked.height.metres, units),
  );
  const name = (
    <span className="hg-studio-object-bar-name">
      {words.objectKind(picked.kind)}
      <span className="hg-studio-object-bar-size">{size}</span>
    </span>
  );
  if (picked.found) {
    return <FoundBar objects={objects} editable={editable} words={words} name={name} />;
  }
  if (!editable) return <span className="hg-studio-object-bar">{name}</span>;
  // The group says the thing's name: a phone shows only its six acts (frame 10), the name unseen.
  return (
    <fieldset
      ref={bar}
      className="hg-studio-object-bar"
      aria-label={words.objectKind(picked.kind)}
      data-acts
    >
      {name}
      <IconButton
        label={words.objectSize}
        pressed={state.panel === 'sheet'}
        onClick={moves.openSheet}
      >
        <ShellGlyph name="ruler" size="md" />
      </IconButton>
      {/* The POC's second sheet: the keep-clear gap and the two switches. */}
      <IconButton
        label={words.objectSettings}
        pressed={state.panel === 'settings'}
        onClick={moves.openSettings}
      >
        <ShellGlyph name="sliders" size="md" />
      </IconButton>
      {/* A quarter turn from beside the thing (owner 2026-12-05); a round thing has no turn. */}
      {picked.turnable ? (
        <IconButton label={words.objectTurnQuarter} onClick={moves.turnQuarter}>
          <ShellGlyph name="turn" size="md" />
        </IconButton>
      ) : null}
      {/* Copy, Rows and Mirror each add things: a full design offers none of them. */}
      {objects.atCap ? null : (
        <>
          <IconButton
            label={words.objectCopy}
            onClick={() => {
              moves.copy();
              landFocusOn(firstAct);
            }}
          >
            <ShellGlyph name="copy" size="md" />
          </IconButton>
          {lidar ? null : (
            <>
              <IconButton
                label={words.objectRows}
                pressed={state.panel === 'rows'}
                onClick={moves.openRows}
              >
                <ShellGlyph name="columns" size="md" />
              </IconButton>
              <IconButton
                label={words.objectMirror}
                pressed={state.job?.kind === 'mirror'}
                onClick={moves.mirror}
              >
                <ShellGlyph name="flip" size="md" />
              </IconButton>
            </>
          )}
        </>
      )}
      {picked.canMove && !lidar ? (
        <IconButton
          label={words.objectBestSpot}
          pressed={state.job?.kind === 'best'}
          onClick={moves.bestSpot}
        >
          <ShellGlyph name="spark" size="md" />
        </IconButton>
      ) : null}
      {/* The POC's Lock: a locked thing stays put on the map; the sheet still sets its numbers. */}
      <IconButton
        label={words.objectLock}
        pressed={picked.locked}
        onClick={() => moves.lock(!picked.locked)}
      >
        <ShellGlyph name="lock" size="md" />
      </IconButton>
      <IconButton label={words.objectDelete} onClick={moves.remove}>
        <ShellGlyph name="trash" size="md" />
      </IconButton>
    </fieldset>
  );
}

/** Where a thing stands, in a word: from above, a roof's edge and the ground below it look alike. */
const placeWord = ({ roof }: ObjectStands, words: StudioCanvasWords) =>
  roof === null ? words.objectsOnGround : words.sheetRoof(roof);

/**
 * The slim pill and its one act (frame 7): the copy waiting is placed where it stands, which the pill
 * says; a neighbour's block stands on the ground alone.
 */
function PlacingPill({
  objects,
  what,
  units,
  words,
}: {
  objects: ObjectsScreen;
  what: ObjectKind;
  units: MeasurementSystem;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const { moves, aimed, aimedBlockM, stands } = objects;
  return (
    <fieldset className="hg-studio-object-bar" aria-label={words.objectsPlacing(what)}>
      <IconButton label={words.objectClose} onClick={moves.stop}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
      {aimed && aimedBlockM === null && stands !== null ? (
        <span className="hg-studio-object-bar-name">{placeWord(stands, words)}</span>
      ) : null}
      <Button
        variant="primary"
        size="sm"
        disabled={!aimed}
        icon={<ShellGlyph name="check" size="sm" />}
        onClick={moves.placeHere}
      >
        {aimedBlockM === null
          ? words.objectsPlaceKind(what)
          : words.objectsAddBuilding(format.roofHeight(aimedBlockM, units))}
      </Button>
    </fieldset>
  );
}

/**
 * A found thing still glass: Remove and Keep. A found stair or lift room is the Roof step's: Go to
 * Roof, never Keep. A full design keeps no more: Keep is put away, Go to Roof stays.
 */
function FoundBar({
  objects,
  editable,
  words,
  name,
}: {
  objects: ObjectsScreen;
  editable: boolean;
  words: StudioCanvasWords;
  name: ReactNode;
}) {
  const { picked, moves } = objects;
  const roofPart = picked?.roofPart === true;
  const offerKeep = roofPart || !objects.atCap;
  return (
    <span className="hg-studio-object-bar">
      {name}
      {editable ? (
        <>
          <Button variant="secondary" size="sm" onClick={moves.removeFound}>
            {words.objectsRemove}
          </Button>
          {offerKeep ? (
            <Button variant="primary" size="sm" onClick={roofPart ? moves.toRoof : moves.keepFound}>
              {roofPart ? words.objectsToRoof : words.objectsKeep}
            </Button>
          ) : null}
        </>
      ) : null}
    </span>
  );
}
