'use client';
import type { PanelCutView, PanelsMoves } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioPanelsNotice } from './StudioPanelsNotice';

interface CutFacts {
  readonly cut: PanelCutView;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
}

/** The step that can change what is in the way: the thing's own, that of an inverter or a battery, or the roof's. */
function ChangeIt({ cut, moves, words }: CutFacts) {
  const { panel } = words;
  const { thing, stood, roof, why } = cut;
  if (thing !== null) {
    return (
      <Button variant="secondary" size="md" onClick={() => moves.changeAt({ thing: thing.id })}>
        {panel.cutMove(thing.kind)}
      </Button>
    );
  }
  if (stood !== null) {
    return (
      <Button variant="secondary" size="md" onClick={() => moves.changeAt({ stood })}>
        {panel.moveStood[stood.of]}
      </Button>
    );
  }
  const ofRoof = why === 'edge' || why === 'off' || why === 'no_panels';
  if (!ofRoof || roof === null) return null;
  const gap = why === 'edge';
  const at = { roof: roof.id, ...(gap ? { number: 'setback' as const } : {}) };
  return (
    <Button variant="secondary" size="md" onClick={() => moves.changeAt(at)}>
      {gap ? panel.changeEdgeGap : panel.changeInRoof}
    </Button>
  );
}

/**
 * 2 panels no longer fit: the roof or a thing changed after they were placed.
 * The panels stand marked until a person says what to do; the main way out is the one that keeps them.
 */
export function StudioPanelsCut({
  footRef,
  ...facts
}: CutFacts & { readonly footRef: Ref<HTMLElement> | null }) {
  const { cut, moves, words, phone } = facts;
  const { panel } = words;
  const { elsewhere, takes, raises } = cut;
  const isRead = typeof elsewhere === 'number';
  // With no free place anywhere, taking them out is the main way: the main one always stands last.
  const main = elsewhere === 0;
  const takeOut = (
    <Button variant={main ? 'primary' : 'ghost'} size="md" onClick={moves.takeOut}>
      {panel.cutTakeOut(takes)}
    </Button>
  );
  const why = panel.cutWhy(cut.why, cut.thing?.kind ?? null, cut.mixed, cut.roof?.name ?? null);
  const more = cut.mates === 0 ? [] : [panel.matesGo(cut.mates)];
  const free = elsewhere === 0 ? [] : [panel.cutFree(elsewhere)];
  return (
    <StudioPanelsNotice
      title={panel.cutTitle(cut.count)}
      lines={[`${[why, ...more, ...free].join(' ')}`]}
      words={words}
      footRef={footRef}
      onClose={moves.close}
      wide
      act={
        <>
          {main ? null : takeOut}
          {raises ? (
            <Button variant="secondary" size="md" onClick={moves.raiseRows}>
              {panel.cutRaise(phone)}
            </Button>
          ) : null}
          <ChangeIt {...facts} />
          {elsewhere === 'failed' ? (
            <Button variant="primary" size="md" onClick={moves.retry}>
              {panel.retry}
            </Button>
          ) : null}
          {isRead && elsewhere > 0 ? (
            <Button variant="primary" size="md" onClick={moves.placeElsewhere}>
              {panel.cutElsewhere(elsewhere, takes - elsewhere)}
            </Button>
          ) : null}
          {main ? takeOut : null}
        </>
      }
    />
  );
}
