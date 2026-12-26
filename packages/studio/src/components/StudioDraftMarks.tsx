'use client';
import type { DraftView, GroundPoint, MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, useFormat } from '@raylinea/ui';
import { pointText } from './roof-marks-place';
import { StudioLengthLabel } from './StudioLengthLabel';

/**
 * The roof being drawn, in the top view: its corners and edges with their
 * lengths, the ghost corner, the spot under the pointer with the line to it and its live length,
 * and the first corner, which closes the shape. The lines are the marks layer's.
 */
export function StudioDraftMarks({
  draft,
  units,
  words,
  aiming,
  onClose,
  onOverFirst,
}: {
  draft: DraftView;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  /** A finger aims with the loupe, which shows the live length: the page does not. */
  aiming: boolean;
  onClose: () => void;
  /**
   * The pointer came over the first corner's dot, which the map under it does not hear: it is at
   * that corner, so a tap would close and the ghost steps aside.
   */
  onOverFirst: (at: GroundPoint) => void;
}) {
  const format = useFormat();
  const next = draft.ghost ?? draft.spot?.point ?? null;
  // The outline so far, the next corner with it: each length stands on its outer side.
  const ring = [...draft.corners, ...(next === null ? [] : [next])].map(pointText).join('|');
  const last = draft.corners.at(-1);
  const outline = draft.corners.map(pointText).join(';');
  return (
    <>
      <svg className="hg-roof-lines" aria-hidden="true">
        {/* Lines traced that wait for another to meet them: drawn as the draft is. */}
        {draft.loose.map((line) => {
          const pts = line.map(pointText).join(';');
          return (
            <g key={`loose${pts}`}>
              <path className="hg-roof-halo" data-pts={pts} />
              <path className="hg-roof-line" data-pts={pts} />
            </g>
          );
        })}
        <path className="hg-roof-halo" data-pts={outline} />
        <path className="hg-roof-line" data-pts={outline} />
        {draft.stretch !== null ? (
          <>
            <path
              className="hg-roof-halo"
              data-pts={`${pointText(draft.stretch.from)};${pointText(draft.stretch.to)}`}
            />
            <path
              className="hg-roof-stretch"
              data-bad={draft.spotRefusal !== null}
              data-pts={`${pointText(draft.stretch.from)};${pointText(draft.stretch.to)}`}
            />
          </>
        ) : null}
        {/* Follow's path: the shared wall's corners the slim pill's Follow would add. */}
        {draft.follow !== null && last !== undefined && draft.corners[0] !== undefined ? (
          <path
            className="hg-roof-ghost"
            data-pts={[last, ...draft.follow.corners, draft.corners[0]].map(pointText).join(';')}
          />
        ) : null}
        {draft.ghost !== null && last !== undefined && draft.corners[0] !== undefined ? (
          <path
            className="hg-roof-ghost"
            data-pts={`${pointText(last)};${pointText(draft.ghost)};${pointText(draft.corners[0])}`}
          />
        ) : null}
      </svg>
      <div className="hg-roof-on" data-draft="true">
        {draft.loose.flatMap((line) =>
          [line[0], line.at(-1)].map((end) =>
            end === undefined ? null : (
              <span
                key={`loose${line.map(pointText).join(';')}@${pointText(end)}`}
                className="hg-roof-at"
                data-at={pointText(end)}
              >
                <span className="hg-roof-dot" />
              </span>
            ),
          ),
        )}
        {draft.corners.map((corner, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a corner is its place in the draft
            key={`d${i}`}
            className="hg-roof-at"
            data-at={pointText(corner)}
            // The first corner: the lengths being drawn keep off its glow.
            data-start={i === 0 || undefined}
            onPointerEnter={i === 0 && draft.canClose ? () => onOverFirst(corner) : undefined}
          >
            {i === 0 && draft.canClose ? (
              <Pressable
                className="hg-roof-hit"
                accessibilityLabel={words.cornerFirst}
                ripple="none"
                onPress={onClose}
              >
                <span className="hg-roof-dot" data-first="true" data-closing={draft.closing} />
              </Pressable>
            ) : (
              <span className="hg-roof-dot" />
            )}
          </span>
        ))}
        {draft.edges.map((edge, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: an edge is its place in the draft
            key={`e${i}`}
            className="hg-roof-at"
            data-edge={`${pointText(edge.from)}|${pointText(edge.to)}|${ring}`}
          >
            <StudioLengthLabel text={format.roofLength(edge.metres, units, true)} kind="traced" />
          </span>
        ))}
        {draft.ghost !== null ? (
          <span className="hg-roof-at" data-at={pointText(draft.ghost)}>
            <span className="hg-roof-dot" data-ghost="true" />
          </span>
        ) : null}
        {draft.spot !== null ? (
          <span className="hg-roof-at" data-at={pointText(draft.spot.point)}>
            <span className="hg-roof-dot" data-next="true" data-bad={draft.spotRefusal !== null} />
          </span>
        ) : null}
        {draft.stretch !== null && !aiming ? (
          <span
            className="hg-roof-at"
            data-edge={`${pointText(draft.stretch.from)}|${pointText(draft.stretch.to)}|${ring}`}
          >
            <StudioLengthLabel
              text={format.roofLength(draft.stretch.metres, units, true)}
              kind="traced"
              live
            />
          </span>
        ) : null}
      </div>
    </>
  );
}
