'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type PanelsLine,
  type PanelsTotal,
  panelsLineOf,
  type SteadyStudio,
} from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { type ReactNode, useCallback, useRef } from 'react';
import { useFocusBack } from '../hooks/use-focus-back';
import { panelName } from './panel-name';
import { BarSaid } from './StudioBarPlace';
import { StudioPanelArt } from './StudioPanelArt';
import { shutLine } from './StudioPanelsWay';

/** The panel's height in the pill, in CSS pixels. */
const ART_PX = 28;

interface PillFacts {
  readonly studio: Pick<SteadyStudio, 'panels' | 'editing' | 'moves'>;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
}

/** A year's energy of the design's panels, or that it is on its way. */
function PillEnergy({ total, words, phone }: Omit<PillFacts, 'studio'> & { total: PanelsTotal }) {
  const format = useFormat();
  const { kwh, energyComing } = total;
  const { panel } = words;
  if (kwh === null) {
    return (
      <span className="hg-panels-pill-energy" data-coming={energyComing}>
        {energyComing ? panel.pillWorking : panel.pillUnknown}
      </span>
    );
  }
  const shown = format.number(kwh);
  return (
    <span className="hg-panels-pill-energy" data-coming={energyComing} aria-live="polite">
      {phone ? panel.energy(shown, false) : panel.pillEnergy(shown)}
    </span>
  );
}

/** Nothing placed, a roof drawn since with nothing on it, panels that no longer fit: one line and its act. */
function AskPill({
  words,
  line,
  act,
  onPlace,
  onLeave,
  leave = words.panel.leaveEmpty,
  warns = false,
}: {
  line: string;
  act: TranslatedText;
  onPlace: (() => void) | null;
  onLeave: (() => void) | null;
  /** What its × says. */
  leave?: TranslatedText;
  /** It waits for an answer, with the warning's own sign. */
  warns?: boolean;
  words: StudioCanvasWords;
}) {
  return (
    <span className="hg-panels-pill hg-panels-none" data-warns={warns}>
      <ShellGlyph name={warns ? 'alert-triangle' : 'solar-panel'} size="md" tone="current" />
      <span>{line}</span>
      {onPlace === null ? null : (
        <Button variant="primary" size="md" onClick={onPlace}>
          {act}
        </Button>
      )}
      {onLeave === null ? null : (
        <IconButton label={leave} variant="ghost" onClick={onLeave}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      )}
    </span>
  );
}

/** The design's panels in one line: which panel, how many, what size and what they make; on a laptop, then the way on. */
function TotalPill({ studio, words, phone }: PillFacts) {
  const format = useFormat();
  const { total, moves } = studio.panels;
  const { panel, count, kwp } = total;
  const editable = studio.editing.kind === 'editor';
  const named = panel === null ? '' : panelName(format, panel.brand, panel.spec.watt);
  const watt = panel?.spec.watt ?? null;
  const model: ReactNode =
    panel === null ? null : (
      <>
        <StudioPanelArt spec={panel.spec} tall={ART_PX} longestMm={panel.spec.lengthMm ?? 0} />
        <span>{phone && watt !== null ? format.withUnit(watt, 'W') : named}</span>
      </>
    );
  const energy = <PillEnergy total={total} words={words} phone={phone} />;
  const made = (
    <>
      <span className="hg-panels-pill-count">
        <b>{words.panel.panels(count)}</b>
        <span>{format.withUnit(kwp, 'kWp')}</span>
      </span>
      {phone ? energy : null}
    </>
  );
  return (
    <span className="hg-panels-pill">
      {editable ? (
        <Pressable
          className="hg-panels-pill-part"
          accessibilityLabel={words.panel.changePanel(named)}
          onPress={moves.openPicker}
        >
          {model}
          <ShellGlyph name="chevron" size="sm" tone="current" />
        </Pressable>
      ) : (
        <span className="hg-panels-pill-part">{model}</span>
      )}
      <span className="hg-panels-pill-rule" />
      {editable ? (
        <Pressable
          className="hg-panels-pill-part"
          accessibilityLabel={words.panel.openLayout(words.panel.panels(count))}
          onPress={moves.changeLayout}
        >
          <span className="hg-panels-pill-total">{made}</span>
          <ShellGlyph name="chevron" size="sm" tone="current" />
        </Pressable>
      ) : (
        <span className="hg-panels-pill-part hg-panels-pill-total">{made}</span>
      )}
      {phone ? null : (
        <>
          <span className="hg-panels-pill-rule" />
          {energy}
        </>
      )}
      {editable && !phone ? <PanelsNext studio={studio} words={words} /> : null}
    </span>
  );
}

interface NextFacts {
  readonly studio: Pick<PillFacts['studio'], 'moves'>;
  readonly words: StudioCanvasWords;
}

/** The way on to the next step. */
function PanelsNext({ studio, words }: NextFacts) {
  return (
    <Button variant="primary" size="md" onClick={() => studio.moves.toStep('structure')}>
      {words.wiring.next(words.step('structure'))}
    </Button>
  );
}

/** The way on, on a phone: the pill has no room beside its numbers, so it ends the tools' upper row. */
export function PanelsPhoneNext(facts: NextFacts) {
  return (
    <span className="hg-panels-next">
      <PanelsNext {...facts} />
    </span>
  );
}

/** Panels that no longer fit wait for an answer; one over an inverter or a battery names it, with the way to move that. */
function CutPill({ studio, words }: Omit<PillFacts, 'phone'>) {
  const { moves, cutCount, cutStood } = studio.panels;
  const { panel } = words;
  if (cutStood === null) {
    return (
      <AskPill
        line={panel.cutTitle(cutCount)}
        act={panel.cutLook}
        onPlace={moves.openCut}
        onLeave={null}
        warns
        words={words}
      />
    );
  }
  return (
    <BarSaid
      glyph={<ShellGlyph name="alert-triangle" size="md" tone="current" />}
      line={panel.cutOn[cutStood.of].title}
      under={panel.cutOn[cutStood.of].line}
      tone="danger"
      acts={
        <Button variant="primary" size="md" onClick={() => moves.changeAt({ stood: cutStood })}>
          {panel.moveStood[cutStood.of]}
        </Button>
      }
    />
  );
}

/**
 * The foot of the Panels step at rest: the design's panels in one line, else the
 * way to the first ones. Each part opens what changes it.
 */
export function StudioPanelsPill({ studio, words, phone }: PillFacts) {
  const { total, moves, footOpen, shut } = studio.panels;
  const editable = studio.editing.kind === 'editor';
  const opener = useRef<HTMLSpanElement>(null);
  useFocusBack(
    footOpen,
    useCallback(() => opener.current?.querySelector('button') ?? null, []),
  );
  const { empty } = total;
  const pills: Record<PanelsLine, () => ReactNode> = {
    none: () => (
      <AskPill
        line={words.panel.none}
        act={words.panel.pillPlace}
        onPlace={editable ? () => moves.openCard() : null}
        onLeave={null}
        words={words}
      />
    ),
    cut: () => <CutPill studio={studio} words={words} />,
    shut: () => (
      <AskPill
        line={shutLine(shut, words.panel, phone)}
        act={words.panel.cutLook}
        onPlace={moves.openWay}
        onLeave={moves.leaveShut}
        leave={words.closeCard}
        warns
        words={words}
      />
    ),
    empty: () =>
      empty === null ? null : (
        <AskPill
          line={words.panel.roofEmpty(empty.name)}
          act={words.panel.pillPlace}
          onPlace={() => moves.openCard(empty.roof)}
          onLeave={() => moves.leaveEmpty(empty.roof)}
          words={words}
        />
      ),
    total: () => <TotalPill studio={studio} words={words} phone={phone} />,
  };
  return <span ref={opener}>{pills[panelsLineOf(studio.panels, editable)]()}</span>;
}
