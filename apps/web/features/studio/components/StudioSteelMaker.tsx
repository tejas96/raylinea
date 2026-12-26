'use client';
import type { SteelRoofMoves } from '@raylinea/data/react';
import { STEEL_MAKER_FRAMES, STEEL_NAME_MAX, type SteelMakerFrame } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Input, SegmentedControl, ShellGlyph } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { useDoneKeeps } from '../hooks/use-done-keeps';
import {
  MakerNumbers,
  MakerParts,
  type Numbers,
  type PartRow,
  typedOf,
} from './StudioSteelMakerParts';

/**
 * *Add a maker*: a cable frame's or an in-roof kit's table, typed once from the
 * maker's own sheet and kept as the company's frame for every design to take. The app lays the frame
 * out from it and counts it; it never sizes a cable, an anchor or a kit itself.
 */
export function StudioSteelMaker({
  ready: first,
  adding,
  failed,
  addable,
  moves,
  words,
  onClose,
  footRef,
}: {
  ready: SteelMakerFrame;
  adding: boolean;
  failed: boolean;
  /** The market's pack has the rail a maker's frame stands on; without it nothing can be kept. */
  addable: boolean;
  moves: SteelRoofMoves;
  words: StudioCanvasWords;
  onClose: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const sheets = words.steel.roofs.sheets;
  const said = sheets.maker;
  const [ready, setReady] = useState<SteelMakerFrame>(first);
  const [name, setName] = useState('');
  const [numbers, setNumbers] = useState<Numbers>({});
  const [rows, setRows] = useState<readonly PartRow[]>([
    { key: 0, name: '', per: first === 'cable' ? 'anchor' : 'panel', n: null, anchor: false },
  ]);
  const typed = typedOf(ready, name, numbers, rows);
  const done = useDoneKeeps(() => {
    if (typed !== null) moves.addMaker(typed);
  });
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-maker"
      aria-label={said.title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{said.title}</span>
            <span className="hg-panels-line">{said.from}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-steel-ask-body">
          <SegmentedControl
            ariaLabel={said.title}
            value={ready}
            options={[
              { value: 'cable', label: said.cable },
              { value: 'in_roof', label: said.inRoof },
            ]}
            onChange={(value) =>
              setReady(STEEL_MAKER_FRAMES.find((one) => one === value) ?? 'cable')
            }
          />
          <Input label={said.name} value={name} onChange={setName} maxLength={STEEL_NAME_MAX} />
          <MakerNumbers {...{ ready, numbers, setNumbers, words }} />
          <MakerParts rows={rows} setRows={setRows} words={words} />
          {typed === null ? <p className="hg-steel-ask-quiet">{said.waits}</p> : null}
          {addable ? null : (
            <p className="hg-steel-ask-warn">{words.steel.card.makers.notAddable}</p>
          )}
          {failed ? <p className="hg-steel-ask-warn">{said.failed}</p> : null}
        </div>
        <div className="hg-panels-foot hg-steel-ask-foot">
          <Button variant="ghost" size="md" onClick={onClose}>
            {said.notNow}
          </Button>
          <span className="hg-panels-acts">
            <Button
              variant="primary"
              size="md"
              disabled={!addable || typed === null || adding}
              onClick={done}
            >
              {said.keep}
            </Button>
          </span>
        </div>
      </div>
    </section>
  );
}
