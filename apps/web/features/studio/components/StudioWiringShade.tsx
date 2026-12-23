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

/**
 * Shade pulls a string down (`T-M05-006`, `E04`): an input of its own, on this inverter or with one more, a
 * small part under each panel in shade, or it stays so.
 */
export function StudioWiringShade({ facts, shade }: { facts: WiringFacts; shade: ShadeView }) {
  const { say, studio } = facts;
  const { shade: words, bar, part } = facts.words.wiring;
  const { string, panels, lessPercent, own, more, parts, working, failed } = shade;
  const leave: WiringChoice<ShadeAct> = {
    key: 'leave',
    title: words.leave,
    line: words.leaveWhy(string.nth, say.about(lessPercent)),
    art: <StringDot nth={string.nth} size="lg" />,
  };
  const choices: WiringChoice<ShadeAct>[] = [];
  if (own !== null) {
    choices.push({
      ...{ key: 'own', title: words.toInput(own), line: words.toInputWhy, art: <InverterArt /> },
    });
  }
  if (parts !== null) {
    choices.push({ key: 'parts', title: part.count(parts.count), line: part.why });
  }
  if (own === null && more !== null && more.kw !== null) {
    choices.push({
      key: 'more',
      title: bar.many(more.count, say.kw(more.kw), say),
      line: words.own,
      art: <InverterArt count={more.count} />,
    });
  }
  choices.push(leave);
  return (
    <WiringChoices
      facts={facts}
      part="shade"
      title={words.title(panels, string.nth)}
      choices={choices}
      hint={words.line(panels)}
      note={failed ? <WiringFailed facts={facts} /> : null}
      pending={working}
      act={(key) =>
        key === 'parts' && parts !== null ? { label: part.add(parts.count), off: false } : null
      }
      onClose={studio.wiring.moves.close}
      onChoose={studio.wiring.moves.shadePut}
    />
  );
}
