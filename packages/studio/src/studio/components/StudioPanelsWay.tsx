'use client';
import type { PanelsMoves, ShutView, WayUpShown, WayView } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioPanelsNote } from './StudioPanelsNote';

interface WayFacts {
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  readonly footRef: Ref<HTMLElement> | null;
}

/** What the line says: the roof waits for a tap, the way is looked for, or what it opens. */
function saidOf(
  said: WayUpShown['said'],
  words: StudioCanvasWords['panel'],
  phone: boolean,
): { readonly line: string; readonly look: 'asks' | 'good' | 'warns' } {
  if (said === 'tap') return { line: words.wayUpTap(phone), look: 'asks' };
  if (said === 'looking') return { line: words.wayUpLooking, look: 'asks' };
  return said.shut === 0
    ? { line: words.wayUpReached, look: 'good' }
    : { line: words.wayUpShut(said.shut), look: 'warns' };
}

const GLYPH = { asks: 'person-standing', good: 'check', warns: 'alert-triangle' } as const;

/**
 * Show where people come up: the card steps aside, one tap on the roof sets the
 * place, another moves it, and Done ends it.
 */
export function StudioPanelsWayUp({
  wayUp,
  moves,
  words,
  phone,
  footRef,
}: WayFacts & { wayUp: WayUpShown }) {
  const { line, look } = saidOf(wayUp.said, words.panel, phone);
  const shown = wayUp.said !== 'tap';
  return (
    <StudioPanelsNote
      title={words.panel.wayUpTitle}
      glyph={GLYPH[look]}
      look={look}
      line={line}
      under={shown ? words.panel.wayUpMove : null}
      act={
        shown ? (
          <Button variant="primary" size="md" onClick={moves.close}>
            {words.panel.wayUpDone}
          </Button>
        ) : null
      }
      close={words.closeCard}
      onClose={moves.close}
      footRef={footRef}
    />
  );
}

/** What nobody can reach, in one line. */
export function shutLine(
  { shut, things }: ShutView,
  words: StudioCanvasWords['panel'],
  phone: boolean,
): string {
  if (shut > 0) return words.wayUpShut(shut);
  const [thing, ...others] = things;
  return thing !== undefined && others.length === 0
    ? words.wayThing(thing, phone)
    : words.wayThings(things.length);
}

/** The one act beside the line: it opens the way, or shows where the way starts. */
function WayAct({ way, moves, words }: Pick<WayFacts, 'moves' | 'words'> & { way: WayView }) {
  const { panel } = words;
  const { opens } = way;
  const shut = way.shut + way.things.length > 0;
  if (shut && opens === null) return null;
  if (opens?.kind === 'apart') {
    return (
      <Button variant="secondary" size="md" onClick={moves.clearWay}>
        {panel.wayApart}
      </Button>
    );
  }
  if (opens !== null) {
    // In the colour the panels it takes out are marked with, beside those nobody can reach.
    const mark = <span className="hg-panels-goes-mark" aria-hidden />;
    return (
      <Button variant="secondary" size="md" icon={mark} onClick={moves.clearWay}>
        {panel.wayTakeOut(opens.count)}
      </Button>
    );
  }
  return (
    <Button variant="secondary" size="md" onClick={moves.openWayUp}>
      {way.noWayUp.length > 0 ? panel.wayUpShow : panel.wayChange}
    </Button>
  );
}

/** What the line says of the way as it stands. */
function wayLine(way: WayView, words: StudioCanvasWords['panel'], phone: boolean) {
  if (way.looking) return { line: words.wayUpLooking, look: 'asks' } as const;
  if (way.shut + way.things.length > 0) {
    return { line: shutLine(way, words, phone), look: 'warns' } as const;
  }
  if (way.noWayUp.length > 0) return { line: words.wayUpWhy(way.noWayUp), look: 'asks' } as const;
  return { line: words.wayReached(phone), look: 'good' } as const;
}

/**
 * Can a person reach it?: the floor a person gets to lies green on the roof. Where
 * rows stand too close, the panels nobody reaches are marked, by another colour those that one act takes out
 * to open the way.
 */
export function StudioPanelsWay({
  way,
  moves,
  words,
  phone,
  footRef,
}: WayFacts & { way: WayView }) {
  const { panel } = words;
  const { line, look } = wayLine(way, panel, phone);
  return (
    <StudioPanelsNote
      title={panel.wayTitle}
      glyph={GLYPH[look]}
      look={look}
      line={line}
      under={way.shut > 0 && !way.looking && !phone ? panel.wayTooClose : null}
      act={way.looking ? null : <WayAct {...{ way, moves, words }} />}
      close={words.closeCard}
      onClose={moves.close}
      footRef={footRef}
    />
  );
}
