'use client';
import type { SteelScreen, StudioScreen } from '@raylinea/data/react';
import type { StructureFoot } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { Ref } from 'react';
import { StudioSteelBuild } from './StudioSteelBuild';
import { StudioSteelParts } from './StudioSteelParts';
import { StudioSteelPlan } from './StudioSteelPlan';
import { SteelViewPill } from './StudioSteelViewPill';
import { StudioSteelWalk } from './StudioSteelWalk';

type ViewsStudio = Pick<StudioScreen, 'steel' | 'editing' | 'units'>;

const VIEWS: ReadonlySet<StructureFoot['kind']> = new Set(['parts', 'plan', 'build', 'walk']);

/** A view of the steel stands at the foot, or what the customer sees: neither has the step's marks or taps. */
export const steelViewOpen = ({ foot, views }: Pick<SteelScreen, 'foot' | 'views'>): boolean =>
  views.customer || (foot !== null && VIEWS.has(foot.kind));

/**
 * The foot of the view of the steel that stands open: Parts, the leg plan, how it is built, or the walk.
 * A view the maker has not answered yet says it is making the steel and leaves by *Back* all the same.
 */
export function StudioSteelViews({
  studio,
  words,
  phone,
  footRef,
}: {
  studio: ViewsStudio;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const { foot, views, moves } = studio.steel;
  const onBack = moves.close;
  const waiting = (
    <SteelViewPill part="steel-view" title={words.steel.making} {...{ words, onBack, footRef }} />
  );
  switch (foot?.kind) {
    case 'parts':
      return (
        <StudioSteelParts
          parts={views.parts}
          units={studio.units}
          {...{ words, footRef }}
          onClose={onBack}
        />
      );
    case 'plan':
      if (views.plan === 'none')
        return (
          <SteelViewPill
            part="steel-view"
            title={words.steel.views.plan.none}
            {...{ words, onBack, footRef }}
          />
        );
      return views.plan === null ? (
        waiting
      ) : (
        <StudioSteelPlan plan={views.plan} moves={views.moves} {...{ words, onBack, footRef }} />
      );
    case 'build':
      return views.build === null ? (
        waiting
      ) : (
        <StudioSteelBuild
          build={views.build}
          moves={views.moves}
          units={studio.units}
          {...{ words, onBack, footRef }}
        />
      );
    case 'walk':
      return views.walk === null ? (
        waiting
      ) : (
        <StudioSteelWalk
          walk={views.walk}
          moves={views.moves}
          units={studio.units}
          editable={studio.editing.kind === 'editor'}
          {...{ words, phone, onBack, footRef }}
        />
      );
    default:
      return null;
  }
}
