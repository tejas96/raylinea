'use client';
import type { ObjectsScreen } from '@raylinea/data/react';
import { type MeasurementSystem, OBJECT_TABS, OBJECTS_MAX } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Chip, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRadioPanel } from '../hooks/use-radio-panel';
import { StudioObjectsList } from './StudioObjectsList';
import { StudioPanelHead } from './StudioPanelHead';

/**
 * The Objects step's left column (frames 2 and 6): + over the Objects list with its
 * count. + opens the list of kinds as small pictures in three tabs, the last used first; on a phone
 * it takes the foot alone; Change kind opens the same list by its own name. A reader sees the list, never +.
 */
export function StudioObjectsTools({
  objects,
  units,
  editable,
  words,
  foot,
}: {
  objects: ObjectsScreen;
  units: MeasurementSystem;
  editable: boolean;
  words: StudioCanvasWords;
  /** On a phone, the canvas's foot, where a panel opens; `null` beside its button. */
  foot: HTMLElement | null;
}) {
  const format = useFormat();
  const { state, moves, count } = objects;
  const addAt = useRef<HTMLSpanElement>(null);
  const listAt = useRef<HTMLSpanElement>(null);
  // Only in the Objects step: the Roof step keeps its own column.
  if (!objects.here) return null;
  return (
    <>
      {editable ? (
        <span ref={addAt} className="hg-studio-view-opener hg-studio-objects-add">
          <IconButton
            label={words.objectsAdd}
            pressed={state.panel === 'kinds'}
            onClick={() => (state.panel === 'kinds' ? moves.closePanel() : moves.openKinds())}
            // With the design full it rests, and says so.
            {...(objects.atCap ? { disabled: true, disabledReason: words.objectsFull } : {})}
          >
            <ShellGlyph name="plus" size="md" />
          </IconButton>
          <ObjectKinds objects={objects} words={words} opener={addAt} foot={foot} />
        </span>
      ) : null}
      <span ref={listAt} className="hg-studio-view-opener hg-studio-roofs-button">
        <IconButton
          label={
            objects.atCap ? words.objectsFullCount(count, OBJECTS_MAX) : words.objectsCount(count)
          }
          pressed={state.panel === 'list'}
          onClick={() => (state.panel === 'list' ? moves.closePanel() : moves.openList())}
        >
          {/* Shapes, never the 3D switch's box: the two stand in the same column. */}
          <ShellGlyph name="shapes" size="md" />
        </IconButton>
        {count > 0 ? (
          <span className="hg-studio-roofs-count" aria-hidden>
            {format.number(count)}
          </span>
        ) : null}
        <StudioObjectsList
          objects={objects}
          units={units}
          words={words}
          opener={listAt}
          foot={foot}
        />
      </span>
      {/* The POC's view tools: Hide and the roofs' edge lengths; neither changes the design. */}
      <IconButton label={words.objectsHide} pressed={state.hidden} onClick={moves.toggleHidden}>
        <ShellGlyph name={state.hidden ? 'eye-off' : 'eye'} size="md" />
      </IconButton>
      <IconButton
        label={words.objectsLengths}
        pressed={state.lengths}
        onClick={moves.toggleLengths}
      >
        <ShellGlyph name="sizes" size="md" />
      </IconButton>
    </>
  );
}

/**
 * The + list: the kinds of one tab as small pictures of the real models, the last used first. A
 * water tank asks first where it stands (owner 2026-12-05): its three types, with ‹ back.
 */
function ObjectKinds({
  objects,
  words,
  opener,
  foot,
}: {
  objects: ObjectsScreen;
  words: StudioCanvasWords;
  opener: React.RefObject<HTMLElement | null>;
  foot: HTMLElement | null;
}) {
  const { state, moves } = objects;
  const open = state.panel === 'kinds';
  const asking = state.types;
  const panel = useRef<HTMLDivElement>(null);
  const title = useId();
  useRadioPanel(panel, open, moves.closePanel, opener, '.hg-studio-objects-add');
  // The tile pressed is gone when the list asks the type, or goes back: the title takes the focus.
  const asked = useRef(asking);
  useEffect(() => {
    if (asked.current === asking) return;
    asked.current = asking;
    document.getElementById(title)?.focus();
  }, [asking, title]);
  if (!open) return null;
  const { kinds, changing } = objects;
  const list = changing ? words.objectsChangeKind : words.objectsAdd;
  const body = (
    <div
      ref={panel}
      className="hg-studio-glass hg-studio-view-panel hg-studio-object-kinds"
      data-at={foot === null ? 'beside' : 'foot'}
      data-side-room={foot === null && changing ? '' : undefined}
      role="dialog"
      aria-labelledby={title}
    >
      <div className="hg-objects-list-top">
        <StudioPanelHead
          id={title}
          title={asking === null ? list : words.objectKind(asking)}
          closeLabel={words.objectClose}
          onClose={moves.closePanel}
          {...(asking === null
            ? {}
            : { back: { label: words.objectsBack, onBack: moves.backToKinds } })}
        />
        {asking === null ? (
          <fieldset className="hg-studio-kind-chips" aria-label={list}>
            {OBJECT_TABS.map((tab) => (
              <Chip
                key={tab}
                density="pick"
                active={state.tab === tab}
                onClick={() => moves.tab(tab)}
              >
                {words.objectsTab(tab)}
              </Chip>
            ))}
          </fieldset>
        ) : (
          <p className="hg-studio-object-ask">{words.objectStandsOn}</p>
        )}
      </div>
      <div className="hg-studio-object-grid">
        {kinds.map((kind) => (
          // Change kind keeps the found thing as the kind pressed; else it waits to be placed.
          <Pressable
            key={kind}
            className="hg-studio-object-tile"
            onPress={() => moves.chooseKind(kind)}
          >
            {kind.startsWith('other_') ? (
              <span className="hg-studio-object-thumb" data-plain>
                <ShellGlyph name={kind === 'other_round' ? 'ring' : 'box'} size="lg" />
              </span>
            ) : (
              // biome-ignore lint/performance/noImgElement: a 6 KB tile of the studio's own, loaded lazily; no optimiser round trip.
              <img
                className="hg-studio-object-thumb"
                src={`/studio/objects/thumbs/${kind}.jpg`}
                alt=""
                loading="lazy"
              />
            )}
            <span className="hg-studio-object-name">
              {asking === null ? words.objectKind(kind) : words.objectTypeName(kind)}
            </span>
          </Pressable>
        ))}
      </div>
    </div>
  );
  return foot === null ? body : createPortal(body, foot);
}
