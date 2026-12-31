'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type DrawingsFile,
  type DrawingsPlace,
  type ProgramsShown,
  papersOf,
  pressSeenAt,
  type ResultScreen,
  signsOnPapers,
} from '@raylinea/data/react';
import { DRAWING_CODES, type DrawnSheet } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { drawingsTakeOf } from '../hooks/paper-taker';
import { BuiltLine } from './StudioAfterBuildChanges';
import { PaperSaid, paperActOf } from './StudioPaperFile';
import { StudioProgramNumbers } from './StudioProgramNumbers';
import { ResultPageHead } from './StudioResultTabs';
import { Working } from './StudioSteelTile';

type ProgramUse = Exclude<DrawingsFile['use'], 'png' | 'all'>;

const GLYPH: Readonly<Record<ProgramUse, ShellGlyphName>> = {
  dxf: 'drafting-compass',
  pvsyst: 'sun',
  sketchup: 'house',
  viewer: 'layers',
  staad: 'hammer',
};

interface Facts {
  readonly result: Pick<ResultScreen, 'moves' | 'drawings' | 'drawingsPaper' | 'approval'>;
  readonly programs: ProgramsShown;
  /** `null`: they are still drawn. */
  readonly sheets: readonly DrawnSheet[] | null;
  /** Reads the signs again, where they could not be read; `null`: they are read, or on their way. */
  readonly signsAgain: (() => void) | null;
  readonly words: StudioCanvasWords;
  /** Why no file can be asked for now; `null`: it can. */
  readonly off: TranslatedText | null;
}

const IDLE = { kind: 'idle' } as const;
const placeOf = (use: ProgramUse | 'all'): DrawingsPlace => ({ at: 'file', file: { use } });

/** Why the design has nothing for a file; `null`: it has. */
function lackOf(use: ProgramUse, { programs, words }: Facts): TranslatedText | null {
  const { missing, programs: said } = words.drawings;
  if (use === 'dxf') return null;
  if (use === 'pvsyst') return programs.pvsyst.hasPanel ? null : said.noPanel;
  if (use !== 'staad') return programs.model ? null : said.noModel;
  return { bars: null, no_bars: missing.bars, none: said.noSteel }[programs.steel];
}

/** PVsyst wants numbers that no datasheet of the design has: the row opens the page where they are typed. */
function NumbersFirst({
  line,
  facts: { result, programs, words },
}: {
  line: Pick<Parameters<typeof BuiltLine>[0], 'glyph' | 'title'>;
  facts: Facts;
}) {
  const { missing, canType } = programs.pvsyst;
  return (
    <div className="hg-program-row">
      <Pressable className="hg-approval-row" onPress={result.drawings.moves.toNumbers}>
        <BuiltLine
          {...line}
          under={words.drawings.programs.numbers.missing(missing, canType)}
          end={<ShellGlyph name="chevron-right" size="sm" tone="secondary" />}
        />
      </Pressable>
    </div>
  );
}

/** One file: the program that it is for, and what it has. The foot says that a file is on its way, the row that its own failed. */
function ProgramRow({ use, facts }: { use: ProgramUse; facts: Facts }) {
  const { result, programs, sheets, words, off } = facts;
  const { drawingsPaper: paper, drawings } = result;
  const { program, under, type } = words.drawings.programs.row(
    use,
    sheets && papersOf(sheets).length,
  );
  const line = { glyph: GLYPH[use], title: program };
  const lack = lackOf(use, facts);
  if (lack !== null) {
    return (
      <div className="hg-program-row">
        <BuiltLine {...line} under={lack} end={null} />
      </div>
    );
  }
  if (use === 'pvsyst' && programs.pvsyst.missing > 0) {
    return <NumbersFirst line={line} facts={facts} />;
  }
  const { loading, disabled } = paperActOf(paper.file, off)(use);
  const out = pressSeenAt(paper.file, placeOf(use));
  const take = drawingsTakeOf(paper);
  return (
    <div className="hg-program-row">
      <Pressable
        className="hg-approval-row"
        disabled={disabled}
        accessibilityState={{ busy: loading }}
        accessibilityHint={words.drawings.programs.save}
        onPress={() => take({ use })}
      >
        <BuiltLine
          {...line}
          under={under}
          end={
            <span className="hg-program-type">
              {type}
              {loading === true ? (
                <Working now />
              ) : (
                <ShellGlyph name="download" size="md" tone="current" />
              )}
            </span>
          }
        />
      </Pressable>
      <PaperSaid out={out.kind === 'making' ? IDLE : out} words={words} onAgain={take} />
      {use === 'pvsyst' && programs.pvsyst.models.length > 0 && programs.pvsyst.canType ? (
        <Button
          variant="ghost"
          size="md"
          icon={<ShellGlyph name="pencil" size="sm" />}
          onClick={drawings.moves.toNumbers}
        >
          {words.drawings.programs.numbers.change}
        </Button>
      ) : null}
    </div>
  );
}

/** Of which version the files are, once one came, and how its signs stand; `null`: that is still read. */
function fromOf({ result, sheets, signsAgain, words }: Facts): TranslatedText | null {
  const codes = DRAWING_CODES.filter((code) => sheets?.some((sheet) => sheet.code === code));
  const known = codes.length === 0 ? null : signsOnPapers(codes, result.approval);
  const signs = signsAgain === null ? known : 'unread';
  return signs && words.drawings.programs.from(result.drawingsPaper.version, signs);
}

/** *CAD and 3D files*: the design for each program that reads one, and all of them at once. */
export function StudioPrograms(props: Facts) {
  const { result, programs, signsAgain, words, off } = props;
  const { drawingsPaper: paper, drawings, moves } = result;
  const { print, programs: said, tabs } = words.drawings;
  if (programs.page === 'numbers') {
    return (
      <StudioProgramNumbers
        {...{ pvsyst: programs.pvsyst, moves: drawings.moves, words, onClose: moves.closeBom }}
      />
    );
  }
  const from = off ?? fromOf(props);
  const take = drawingsTakeOf(paper);
  const parts = [
    { title: tabs.drawings, uses: ['dxf'] },
    { title: said.model, uses: ['pvsyst', 'sketchup', 'viewer'] },
    { title: said.steel, uses: ['staad'] },
  ] as const;
  return (
    <>
      <ResultPageHead
        title={said.title}
        back={{ label: print.back, go: drawings.moves.toSheets }}
        words={words}
        onClose={moves.closeBom}
      />
      <div className="hg-side-body">
        {parts.map(({ title, uses }) => (
          <section key={title} className="hg-programs" aria-label={title}>
            <h3>{title}</h3>
            {uses.map((use) => (
              <ProgramRow key={use} use={use} facts={props} />
            ))}
          </section>
        ))}
        <span className="hg-result-note" data-tone="info">
          <ShellGlyph name="info" size="md" tone="current" />
          <span className="hg-result-note-said">{said.units}</span>
        </span>
      </div>
      <div className="hg-side-foot hg-programs-foot">
        <PaperSaid
          out={pressSeenAt(paper.file, placeOf('all'))}
          rest={from === null ? null : { words: from, onAgain: off === null ? signsAgain : null }}
          words={words}
          onAgain={take}
        />
        <div className="hg-side-acts">
          <Button
            variant="primary"
            icon={<ShellGlyph name="download" size="md" />}
            {...paperActOf(paper.file, off)('all')}
            onClick={() => take({ use: 'all' })}
          >
            {said.saveAll}
          </Button>
        </div>
      </div>
    </>
  );
}
