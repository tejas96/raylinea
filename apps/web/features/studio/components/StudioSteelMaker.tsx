'use client';
import type { SteelRoofMoves } from '@raylinea/data/react';
import { STEEL_MAKER_FRAMES, STEEL_NAME_MAX, type SteelMakerFrame } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Input, SegmentedControl, ShellGlyph } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { useDoneKeeps } from '../hooks/use-done-keeps';
import {
  Field,
  MakerParts,
  makerStart,
  type Numbers,
  type PartRow,
  partsOf,
} from './StudioSteelMakerParts';

const person = { setBy: 'person' } as const;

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
  const [numbers, setNumbers] = useState(makerStart);
  const [rows, setRows] = useState<readonly PartRow[]>([
    { key: 0, name: '', per: first === 'cable' ? 'anchor' : 'panel', n: 1, anchor: false },
  ]);
  const set = (key: Exclude<keyof Numbers, 'long' | 'short'>) => (value: number) =>
    setNumbers((now) => ({ ...now, [key]: value }));
  const setRange = (key: 'long' | 'short', at: 0 | 1) => (value: number) =>
    setNumbers((now) => {
      const range: [number, number] = [now[key][0], now[key][1]];
      range[at] = value;
      return { ...now, [key]: range };
    });
  const maker = name.trim();
  const keep = () => {
    const parts = partsOf(rows);
    const n = numbers;
    const range = (pair: readonly number[]) =>
      [Math.min(pair[0] ?? 0, pair[1] ?? 0), Math.max(pair[0] ?? 0, pair[1] ?? 0)] as const;
    moves.addMaker(
      ready === 'cable'
        ? {
            ready,
            cable: {
              maker,
              mostDeg: { value: n.mostDeg, ...person },
              kgM2: { value: n.kgM2, ...person },
              anchorGapMm: { value: n.anchorGapMm, ...person },
              parts,
            },
          }
        : {
            ready,
            inRoof: {
              maker,
              leastDeg: { value: n.leastDeg, ...person },
              edgeMm: { value: n.edgeMm, ...person },
              joinMm: { value: n.joinMm, ...person },
              panelMm: { long: range(n.long), short: range(n.short) },
              lowMm: { value: n.lowMm, ...person },
              parts,
            },
          },
    );
  };
  const done = useDoneKeeps(keep);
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
          {ready === 'cable' ? (
            <div className="hg-steel-ask-pair">
              <Field
                label={said.mostDeg}
                value={numbers.mostDeg}
                min={0}
                max={30}
                onSet={set('mostDeg')}
              />
              <Field
                label={said.kgM2}
                value={numbers.kgM2}
                min={0.5}
                max={80}
                onSet={set('kgM2')}
              />
              <Field
                label={said.anchorGap}
                value={numbers.anchorGapMm}
                min={50}
                max={2000}
                onSet={set('anchorGapMm')}
              />
            </div>
          ) : (
            <>
              <div className="hg-steel-ask-pair">
                <Field
                  label={said.leastDeg}
                  value={numbers.leastDeg}
                  min={5}
                  max={75}
                  onSet={set('leastDeg')}
                />
                <Field
                  label={said.edge}
                  value={numbers.edgeMm}
                  min={0}
                  max={1000}
                  onSet={set('edgeMm')}
                />
                <Field
                  label={said.join}
                  value={numbers.joinMm}
                  min={0}
                  max={100}
                  onSet={set('joinMm')}
                />
                <Field
                  label={said.low}
                  value={numbers.lowMm}
                  min={0}
                  max={100}
                  onSet={set('lowMm')}
                />
              </div>
              <div className="hg-steel-ask-pair">
                <Field
                  label={said.long}
                  value={numbers.long[0]}
                  min={300}
                  max={3000}
                  onSet={setRange('long', 0)}
                />
                <Field
                  label={said.long}
                  value={numbers.long[1]}
                  min={300}
                  max={3000}
                  onSet={setRange('long', 1)}
                />
                <Field
                  label={said.short}
                  value={numbers.short[0]}
                  min={300}
                  max={3000}
                  onSet={setRange('short', 0)}
                />
                <Field
                  label={said.short}
                  value={numbers.short[1]}
                  min={300}
                  max={3000}
                  onSet={setRange('short', 1)}
                />
              </div>
            </>
          )}
          <MakerParts rows={rows} setRows={setRows} words={words} />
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
              disabled={!addable || maker === '' || partsOf(rows).length === 0 || adding}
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
