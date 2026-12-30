'use client';
import { type EngineerScreen, steelWindTyping } from '@raylinea/data/react';
import {
  type EngineerFrame,
  type MeasurementSystem,
  OWN_LIMIT_KEYS,
  type OwnLimitKey,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, type MarketFormat, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioSteelEngineerFaults } from './StudioSteelEngineerFaults';
import { EngineerGroup, EngineerLine, EngineerNotes, lookOf } from './StudioSteelEngineerLines';
import { EngineerPlace } from './StudioSteelEngineerPlace';
import { EngineerWalks } from './StudioSteelEngineerWalks';
import { engineerStartsSaid } from './steel-engineer-said';
import { frameNameOf } from './steel-frame-name';
import { speed } from './weather-units';

/**
 * More → *For the engineer*: the list to check, in groups — the checker's marks
 * first, orange on the steel while it is open — each line a fact and
 * where it comes from, and a tap on it flies to its place. It says nothing is safe or enough, and
 * nothing is signed, printed or sent here: this view only shows the list, with the disclaimer at its foot.
 */

/** A limit's figure in the reader's format; `null` where the frame's source names none. */
function limitFigure(
  frame: EngineerFrame,
  key: OwnLimitKey,
  words: StudioCanvasWords,
  format: MarketFormat,
  units: MeasurementSystem,
): string | null {
  const { limits } = frame;
  switch (key) {
    case 'edgeStrip':
      return limits.edgeStrip === true ? words.steel.follow.frames.strip(true) : null;
    case 'ground':
      return limits.ground ?? null;
    case 'windMs':
      return limits.windMs === null
        ? null
        : speed({ format }, steelWindTyping.shown(limits.windMs));
    case 'tiltDeg':
      return limits.tiltDeg === undefined ? null : format.roofSlope(limits.tiltDeg, units);
    default: {
      const value = limits[key];
      return value === undefined ? null : format.steelLength(value, units);
    }
  }
}

/** The weight on the roof; before the steel is made it says the weight waits for it. */
export function EngineerWeight({
  engineer,
  words,
}: {
  engineer: EngineerScreen;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const said = words.steel.follow.engineer;
  const { weight } = engineer;
  const kilos = (kg: number) => format.withUnit(Math.round(kg), 'kg');
  if (weight === null) {
    return engineer.made ? null : (
      <EngineerGroup head={said.group.weight}>
        <EngineerLine glyph="scales" fact={said.notMade} from={said.notMadeFrom} />
      </EngineerGroup>
    );
  }
  return (
    <EngineerGroup head={said.group.weight}>
      <EngineerLine
        glyph="scales"
        fact={said.foot(kilos(weight.footKg))}
        from={said.footFrom(weight.feet)}
        onLook={lookOf(engineer)}
      />
      <EngineerLine
        glyph="scales"
        fact={said.load(kilos(weight.kgM2))}
        from={said.loadFrom}
        more={weight.panelKg ? null : said.panelKg}
        onLook={lookOf(engineer)}
      />
      {weight.blocks === null ? null : (
        <EngineerLine
          glyph="scales"
          fact={said.blocks(kilos(weight.blocks.kg), kilos(weight.blocks.mostKg))}
          from={said.blocksFrom}
          onLook={lookOf(engineer)}
        />
      )}
    </EngineerGroup>
  );
}

interface EngineerFacts {
  readonly engineer: EngineerScreen;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
}

/** Each frame in use, with the limits its source names and where they are from. */
export function EngineerFrames({ engineer, words, units }: EngineerFacts) {
  const format = useFormat();
  const said = words.steel.follow.engineer;
  const { list } = engineer;
  const limitsOf = (frame: EngineerFrame) =>
    OWN_LIMIT_KEYS.flatMap((key) => {
      const value = limitFigure(frame, key, words, format, units);
      return value === null ? [] : [{ name: words.steel.follow.frames.limit(key), value }];
    });
  return (
    <EngineerGroup head={said.group.frames}>
      {list.frames.map((frame) => (
        <EngineerLine
          key={frame.id}
          glyph="frame-side"
          fact={said.frame(frameNameOf(frame, words), frame.rows)}
          more={said.limits(limitsOf(frame))}
          from={said.frameFrom(frame, list.code)}
          tag={frame.own === null ? null : said.company}
          onLook={lookOf(engineer, { kind: 'frame', id: frame.id })}
        />
      ))}
    </EngineerGroup>
  );
}

export function StudioSteelEngineer({
  engineer,
  words,
  units,
  footRef,
}: EngineerFacts & { footRef: Ref<HTMLElement> | null }) {
  const said = words.steel.follow.engineer;
  const { list } = engineer;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-engineer"
      data-part="steel-engineer"
      aria-label={said.title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{said.title}</span>
            <span className="hg-panels-line">{said.said}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={engineer.close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-steel-engineer-body">
          <StudioSteelEngineerFaults engineer={engineer} words={words} units={units} />
          <EngineerFrames engineer={engineer} words={words} units={units} />
          {list.starts.length === 0 && list.torqueNm === null ? null : (
            <EngineerGroup head={said.group.starts}>
              <EngineerLine
                glyph="info"
                {...engineerStartsSaid(list.starts, list.torqueNm, words)}
                onLook={lookOf(engineer)}
              />
            </EngineerGroup>
          )}
          <EngineerNotes engineer={engineer} words={words} units={units} />
          <EngineerPlace engineer={engineer} words={words} />
          <EngineerWeight engineer={engineer} words={words} />
          <EngineerWalks engineer={engineer} words={words} units={units} />
        </div>
        <p className="hg-steel-engineer-foot">{said.disclaimer}</p>
      </div>
    </section>
  );
}
