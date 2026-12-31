'use client';
import type { ProgramModelAsked, ProgramsMoves, PvsystShown } from '@raylinea/data/react';
import type { ProgramAsked } from '@raylinea/domain';
import { numberFieldWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, NumberField, useFormat } from '@raylinea/ui';
import { typedRefused, useDoneKeeps } from '../hooks/use-done-keeps';
import { FactLine } from './StudioPanelNumbers';
import { ResultPageHead } from './StudioResultTabs';

interface Facts {
  readonly pvsyst: PvsystShown;
  readonly moves: ProgramsMoves;
  readonly words: StudioCanvasWords;
  readonly onClose: () => void;
}

/** A number to type from the maker's datasheet. One that no panel or inverter has is refused, and *Done* waits for it. */
function NumberTyped({
  model,
  ask,
  moves,
  words,
}: Pick<Facts, 'moves' | 'words'> & { model: ProgramModelAsked; ask: ProgramAsked }) {
  const t = useTranslate();
  const { numbers } = words.drawings.programs;
  const { fact, value, min, max, decimals } = ask;
  const { label, unit } = numbers.of(fact);
  return (
    <NumberField
      label={label}
      {...(value === null ? {} : { value })}
      {...(unit === null ? {} : { unit })}
      {...(fact === 'cells' ? { hint: numbers.halfCells, refusalPath: numbers.halfCells } : {})}
      min={min}
      max={max}
      step={10 ** -decimals}
      precision={decimals}
      density="functional"
      steppers={false}
      outOfRange="refuse"
      readAs={(typed) => moves.numberMeant(fact, typed)}
      onRefused={typedRefused}
      words={numberFieldWords(t)}
      onCommit={(typed) => moves.typeNumber(model, fact, typed)}
      onClear={() => moves.typeNumber(model, fact, null)}
    />
  );
}

/** The same numbers for one who may not change the design. */
function NumbersRead({ asks, words }: Pick<Facts, 'words'> & { asks: readonly ProgramAsked[] }) {
  const format = useFormat();
  const { numbers } = words.drawings.programs;
  return (
    <dl className="hg-panel-facts">
      {asks.map(({ fact, value, decimals }) => {
        const { label, unit } = numbers.of(fact);
        return (
          <FactLine key={fact} name={label}>
            {value === null ? (
              <span className="hg-panel-missing">{numbers.notTyped}</span>
            ) : (
              format.withUnit(value, unit ?? '', { maximumFractionDigits: decimals })
            )}
          </FactLine>
        );
      })}
    </dl>
  );
}

/** Behind *CAD and 3D files*: what PVsyst wants of each panel and inverter, and no datasheet of the design has. */
export function StudioProgramNumbers({ pvsyst, moves, words, onClose }: Facts) {
  const { numbers } = words.drawings.programs;
  const done = useDoneKeeps(moves.toPrograms);
  return (
    <>
      <ResultPageHead
        title={numbers.title}
        back={{ label: numbers.back, go: done }}
        words={words}
        onClose={onClose}
      />
      <div className="hg-side-body">
        <p className="hg-program-said">{pvsyst.canType ? numbers.said : numbers.read}</p>
        {pvsyst.models.map((model) => {
          const { id, brand, asks } = model;
          const name = `${brand} ${model.model}`;
          return (
            <section key={id} className="hg-program-model" aria-label={name}>
              <h3>{name}</h3>
              {pvsyst.canType ? (
                <div className="hg-panel-fill">
                  {asks.map((ask) => (
                    <NumberTyped key={ask.fact} {...{ model, ask, moves, words }} />
                  ))}
                </div>
              ) : (
                <NumbersRead asks={asks} words={words} />
              )}
            </section>
          );
        })}
      </div>
      <div className="hg-side-foot">
        <div className="hg-side-acts">
          <Button variant="primary" onClick={done}>
            {numbers.done}
          </Button>
        </div>
      </div>
    </>
  );
}
