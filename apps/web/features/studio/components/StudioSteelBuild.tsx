'use client';
import type { SteelBuildView, SteelViewMoves } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import { type Ref, useEffect, useRef } from 'react';
import { PartLine, PartRow } from './StudioSteelParts';

type BuildWords = StudioCanvasWords['steel']['views']['build'];
type Format = ReturnType<typeof useFormat>;

/**
 * What a person does in the step: the blocks' days to cure; legs on base plates with their weld, a tube
 * leg's vent and each kind of fixing; else the step's own lines, one for each kind of frame, and how the
 * purlins' sections lie.
 */
function doesOf(build: SteelBuildView, own: BuildWords, format: Format): string[] {
  if (build.step === 'blocks' && build.cureDays !== null)
    return [own.cure(build.cureDays), ...build.does.map(own.does)];
  if (build.step !== 'legs' || build.fixings.length === 0) {
    const sides = build.purlins === null ? null : own.purlins(build.purlins);
    return [...build.does.map(own.does), ...(sides === null ? [] : [sides])];
  }
  return [
    ...(build.weld === null ? [] : [own.welded(build.weld)]),
    ...build.vents.map((one) => own.vents(one.legs, format.withUnit(one.mm, 'mm'))),
    ...build.fixings.map((one) => own.legs(one.cast, one.plates)),
  ];
}

/**
 * The step's own lines: what to do, a leg's height on the clamp of its slots, each torque (a bolt
 * through a tube over its crush sleeve), the coat the blocks cut.
 */
function useBuildLines(build: SteelBuildView, words: StudioCanvasWords): string[] {
  const format = useFormat();
  const own = words.steel.views.build;
  const lines = doesOf(build, own, format);
  if (build.slotted) lines.push(own.slotted);
  for (const one of build.tightens) {
    const nm = one.nm === null ? null : format.withUnit(one.nm, 'Nm');
    lines.push(own.tighten(one.joint, one.sleeved ? own.sleeved(one.bolt) : one.bolt, nm));
  }
  if (build.coatCuts !== null) lines.push(own.coat(build.coatCuts));
  return lines;
}

/**
 * How it is built: the order of work as steps on the 3D, each lighting its own
 * parts in the studio blue over the steps done, the camera on every table whole. It counts each part as
 * Parts does, says what a person does, the days the blocks cure, and the torque of each bolt it
 * tightens from the pack's table. Play steps through by itself; × leaves.
 */
export function StudioSteelBuild({
  build,
  moves,
  words,
  units,
  onBack,
  footRef,
}: {
  build: SteelBuildView;
  moves: SteelViewMoves;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  onBack: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const own = words.steel.views.build;
  const lines = useBuildLines(build, words);
  const { playing } = build;
  const last = build.at >= build.of - 1;
  // Each step reads from its first line, however far the one before was scrolled.
  const page = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new step is what asks
  useEffect(() => {
    page.current?.scrollTo(0, 0);
  }, [build.step]);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-build"
      data-part="steel-build"
      aria-label={own.title}
    >
      <div ref={page} className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-steel-build-head" aria-live="polite">
            <span className="hg-steel-build-of">{own.of(build.at + 1, build.of)}</span>
            <span className="hg-panels-title">{own.titled(build.step, build.does)}</span>
          </span>
          <IconButton label={words.back} variant="ghost" onClick={onBack}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <span className="hg-steel-build-steps" aria-hidden="true">
          {Array.from({ length: build.of }, (_, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a step's place is its key
            <span key={at} className="hg-steel-build-step" data-done={at <= build.at} />
          ))}
        </span>
        <ul className="hg-steel-parts">
          {build.parts.map((line) => (
            <PartRow
              key={`${line.part}|${line.size ?? ''}`}
              {...{ line, units, words: words.steel.parts }}
            />
          ))}
          {build.panels === null ? null : (
            <PartLine name={own.step('panels')} size={null} count={format.number(build.panels)} />
          )}
        </ul>
        {lines.map((line) => (
          <p key={line} className="hg-panels-line">
            {line}
          </p>
        ))}
        <span className="hg-steel-build-acts">
          <IconButton
            label={own.before}
            variant="surface"
            disabled={build.at === 0}
            onClick={() => moves.buildStep(-1)}
          >
            <ShellGlyph name="chevron-left" size="md" />
          </IconButton>
          <IconButton
            label={playing ? own.pause : own.play}
            variant="surface"
            disabled={last && !playing}
            onClick={moves.buildPlay}
          >
            <ShellGlyph name={playing ? 'pause' : 'play'} size="md" />
          </IconButton>
          <IconButton
            label={own.next}
            variant="surface"
            disabled={last}
            onClick={() => moves.buildStep(1)}
          >
            <ShellGlyph name="chevron-right" size="md" />
          </IconButton>
        </span>
      </div>
    </section>
  );
}
