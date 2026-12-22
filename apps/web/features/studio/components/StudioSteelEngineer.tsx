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
import { frameNameOf } from './steel-frame-name';
import { speed } from './weather-units';

/**
 * More → *For the engineer* (`T-M05-005`, `E25`): the list to check, in groups — the checker's marks
 * first, orange on the steel while it is open — each line a fact and
 * where it comes from, and a tap on it flies to its place. It says nothing is safe or enough; who signs,
 * and printing or sending the papers, are the Result step's (every print and export lives there), so
 * this view only shows the list, with the disclaimer at its foot.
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
function EngineerWeight({
  engineer,
  words,
}: {
  engineer: EngineerScreen;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const said = words.steel.follow.engineer;
  const { weight } = engineer;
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
        fact={said.foot(format.withUnit(Math.round(weight.footKg), 'kg'))}
        from={said.footFrom(weight.feet)}
        onLook={lookOf(engineer)}
      />
      <EngineerLine
        glyph="scales"
        fact={said.load(format.withUnit(Math.round(weight.kgM2), 'kg'))}
        from={said.loadFrom}
        more={weight.panelKg ? null : said.panelKg}
        onLook={lookOf(engineer)}
      />
    </EngineerGroup>
  );
}

export function StudioSteelEngineer({
  engineer,
  words,
  units,
  footRef,
}: {
  engineer: EngineerScreen;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const said = words.steel.follow.engineer;
  const { list } = engineer;
  const limitsOf = (frame: EngineerFrame) =>
    OWN_LIMIT_KEYS.flatMap((key) => {
      const value = limitFigure(frame, key, words, format, units);
      return value === null ? [] : [{ name: words.steel.follow.frames.limit(key), value }];
    });
  const starts = list.starts.length + (list.torqueNm === null ? 0 : 1);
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
          <EngineerGroup head={said.group.frames}>
            {list.frames.map((frame) => (
              <EngineerLine
                key={frame.id}
                glyph="frame-side"
                fact={said.frame(frameNameOf(frame, words), frame.rows)}
                more={said.limits(limitsOf(frame))}
                from={said.frameFrom(frame.rule)}
                tag={frame.own === null ? null : said.company}
                onLook={lookOf(engineer, { kind: 'frame', id: frame.id })}
              />
            ))}
          </EngineerGroup>
          {starts === 0 ? null : (
            <EngineerGroup head={said.group.starts}>
              <EngineerLine
                glyph="info"
                fact={said.starts(starts)}
                more={said.startsNamed(list.starts, list.torqueNm)}
                from={said.startsFrom}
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
