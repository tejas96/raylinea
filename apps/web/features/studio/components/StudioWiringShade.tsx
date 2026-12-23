'use client';
import type { ShadeView } from '@raylinea/data/react';
import {
  type WiringChoice,
  WiringChoices,
  type WiringFacts,
  WiringFailed,
} from './StudioWiringCard';
import { InverterArt, StringDot } from './StudioWiringParts';

type ShadeAct = Parameters<WiringFacts['studio']['wiring']['moves']['shadePut']>[0];

/** Shade pulls a string down (`T-M05-006`, `E04`): an input of its own, on this inverter or with one more, or it stays so. */
export function StudioWiringShade({ facts, shade }: { facts: WiringFacts; shade: ShadeView }) {
  const { say, studio } = facts;
  const { shade: words, bar } = facts.words.wiring;
  const { string, panels, lessPercent, own, more, working, failed } = shade;
  const leave: WiringChoice<ShadeAct> = {
    key: 'leave',
    title: words.leave,
    line: words.leaveWhy(string.nth, say.about(lessPercent)),
    art: <StringDot nth={string.nth} size="lg" />,
  };
  const first: readonly WiringChoice<ShadeAct>[] =
    own !== null
      ? [{ key: 'own', title: words.toInput(own), line: words.toInputWhy, art: <InverterArt /> }]
      : more === null || more.kw === null
        ? []
        : [
            {
              key: 'more',
              title: bar.many(more.count, say.kw(more.kw)),
              line: words.own,
              art: <InverterArt count={more.count} />,
            },
          ];
  return (
    <WiringChoices
      facts={facts}
      part="shade"
      title={words.title(panels, string.nth)}
      choices={[...first, leave]}
      hint={words.line(panels)}
      note={failed ? <WiringFailed facts={facts} /> : null}
      pending={working}
      onClose={studio.wiring.moves.close}
      onChoose={studio.wiring.moves.shadePut}
    />
  );
}
