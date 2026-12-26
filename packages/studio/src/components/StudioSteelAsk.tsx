'use client';
import {
  CABLE_ANCHORS,
  type ReadyAsk,
  ROOF_MATERIALS,
  STEEL_PANEL_FRAME_START_MM,
  TAKES_WEIGHTS,
} from '@raylinea/domain';
import { Button, IconButton, Input, ShellGlyph, useFormat } from '@raylinea/ui';
import { type ReactNode, type Ref, useState } from 'react';
import { StudioDone } from './StudioDone';
import {
  type AskFacts,
  Beams,
  Choice,
  ClampRange,
  FrameHeight,
  Layers,
} from './StudioSteelAskParts';
import { Purlins, Rafters, Ribs } from './StudioSteelAskSheet';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';

/** The answers a question's sheet writes once, with its own button, not as each number moves. */
const ANSWERED_BY_BUTTON: ReadonlySet<ReadyAsk> = new Set(['asbestos', 'like']);

/** The question's own body. */
function Body(facts: AskFacts & { lab: string; onLab: (n: string) => void }) {
  const { ask, moves, words } = facts;
  const said = words.steel.roofs.sheets;
  const roofs = words.steel.roofs;
  switch (ask.ask) {
    case 'purlins':
    case 'purlin_kind':
      return <Purlins {...facts} />;
    case 'ribs':
    case 'rib_wide':
    case 'sheet_mm':
      return <Ribs {...facts} seams={false} />;
    case 'seams':
      return <Ribs {...facts} seams />;
    case 'rafters':
      return <Rafters {...facts} />;
    case 'slab_mm':
    case 'tile_mm':
    case 'coba_mm':
      return <Layers {...facts} />;
    case 'beams':
      return <Beams {...facts} />;
    case 'clamp_range':
      return <ClampRange {...facts} />;
    case 'frame_mm':
      return <FrameHeight {...facts} />;
    case 'takes_weights':
      return (
        <>
          <Choice
            values={TAKES_WEIGHTS}
            now={ask.floor?.takesWeights}
            wordOf={said.weights}
            onPick={(takesWeights) => moves.answer({ takesWeights })}
          />
          <p className="hg-steel-ask-quiet">{said.weightsWhy}</p>
        </>
      );
    case 'cable_anchor':
      return (
        <Choice
          values={CABLE_ANCHORS}
          now={ask.floor?.cableAnchor}
          wordOf={said.pull}
          onPick={(cableAnchor) => moves.answer({ cableAnchor })}
        />
      );
    case 'like':
      return (
        <>
          <Choice
            values={ROOF_MATERIALS.filter((material) => material !== 'other')}
            now={undefined}
            wordOf={roofs.material}
            onPick={moves.like}
          />
          <p className="hg-steel-ask-quiet">{said.likeWhy}</p>
        </>
      );
    case 'asbestos':
      return (
        <>
          <Input label={said.lab} value={facts.lab} onChange={facts.onLab} maxLength={40} />
          <p className="hg-steel-ask-quiet">{said.labWhy}</p>
        </>
      );
    case 'tiles_hold':
      return <p className="hg-steel-ask-quiet">{said.tilesHold}</p>;
    case 'solid_board':
      return <p className="hg-steel-ask-quiet">{said.solidBoard}</p>;
    case 'maker_letter':
      return <p className="hg-steel-ask-quiet">{said.makerLetter}</p>;
    case 'maker':
      return null;
  }
}

/**
 * A question of the card: its title, its own
 * numbers or choices, and at its foot *Undo* and *Done*. Each number released is one change, said of
 * every roof of its kind; *Done* also says a ribs number or a frame height shown and not answered yet,
 * as it stands; × means not now. The beams, a lab paper and what a roof is like are said with their own
 * button.
 */
export function StudioSteelAsk({
  ask,
  moves,
  words,
  units,
  canUndo,
  onUndo,
  onClose,
  footRef,
}: AskFacts & {
  canUndo: boolean;
  onUndo: () => void;
  onClose: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const said = words.steel.roofs.sheets;
  const [lab, setLab] = useState(ask.floor?.labNumber ?? '');
  const purlins = ask.ask === 'purlins' || ask.ask === 'purlin_kind';
  const title = purlins
    ? said.purlinsTitle(
        format.steelLength(ask.floor?.lowBars?.every.metres ?? ask.starts.purlinsM, units),
      )
    : words.steel.roofs.ask(ask.ask);
  // *Done* says the numbers the sheet shows and the roof had no answer for: a value already right is
  // kept with this one tap, never a nudge of its slider (`R15`, `R19`).
  const done = () => {
    if (ask.shown !== null) moves.answer(ask.shown);
    // The frame height shown and not said yet is kept as it stands, as a ribs number is.
    if (ask.ask === 'frame_mm' && ask.frameMm === null) moves.frameMm(STEEL_PANEL_FRAME_START_MM);
    onClose();
  };
  let act: ReactNode = <StudioDone label={words.steel.done} onDone={done} />;
  if (ask.ask === 'beams') {
    act = (
      <>
        <Button variant="ghost" size="md" onClick={onClose}>
          {said.beamsUnknown}
        </Button>
        <StudioDone label={words.steel.taps.start('beams')} onDone={() => moves.openTap('beams')} />
      </>
    );
  }
  if (ask.ask === 'asbestos') {
    act = (
      <Button
        variant="primary"
        size="md"
        disabled={lab.trim() === ''}
        onClick={() => moves.labPaper(lab.trim())}
      >
        {words.steel.roofs.labPaper}
      </Button>
    );
  }
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-ask"
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            {ask.roofs.length === 0 ? null : (
              <span className="hg-panels-line">{words.steel.roofs.roofNames(ask.roofs)}</span>
            )}
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-steel-ask-body">
          <Body {...{ ask, moves, words, units, lab, onLab: setLab }} />
        </div>
        <StudioSteelPartFoot
          kind="ask"
          undo={!ANSWERED_BY_BUTTON.has(ask.ask)}
          extra={act}
          {...{ canUndo, words, onUndo }}
          onDone={null}
        />
      </div>
    </section>
  );
}
