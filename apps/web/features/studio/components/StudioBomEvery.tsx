'use client';
import type { BomActs, BomShown } from '@raylinea/data/react';
import type { ShownLine } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Checkbox, Pressable } from '@raylinea/ui';

/** A card says it under its last field, below what is in sight: it goes there once, as it is said. */
const inSight = (said: HTMLElement | null) => said?.scrollIntoView({ block: 'nearest' });

/** Why a change of what new designs have is not saved. */
export function BomItemsSaid({
  items: { trouble, again: send },
  words: { card },
  again,
}: {
  items: BomShown['items'];
  words: StudioCanvasWords['bom']['money'];
  again: StudioCanvasWords['tryAgain'];
}) {
  if (trouble === null) return null;
  if (trouble === 'full') {
    return (
      <span role="alert" ref={inSight}>
        {card.everyFull}
      </span>
    );
  }
  return (
    <span role="alert" ref={inSight}>
      {card.everyFailed}{' '}
      <Pressable className="hg-studio-link" onPress={send}>
        {again}
      </Pressable>
    </span>
  );
}

/** The tick on an item of a person's own: every new design has it from its start. */
export function BomInEvery({
  line,
  list,
  words,
  acts,
}: {
  line: ShownLine;
  list: Pick<BomShown, 'items'>;
  words: StudioCanvasWords;
  acts: Pick<BomActs, 'setEvery'>;
}) {
  const { card } = words.bom.money;
  const { own } = line;
  if (own === null) return null;
  const { every } = list.items;
  if (every.kind === 'failed') {
    return (
      <p role="alert">
        {card.everyUnread}{' '}
        <Pressable className="hg-studio-link" onPress={every.retry}>
          {words.tryAgain}
        </Pressable>
      </p>
    );
  }
  return (
    <div className="hg-bom-field">
      <Checkbox
        label={card.every}
        checked={every.kind === 'ready' && every.value(own)}
        disabled={every.kind !== 'ready'}
        onChange={(on) => {
          const { id: _id, ...item } = own;
          acts.setEvery(item, on);
        }}
      />
      <BomItemsSaid items={list.items} words={words.bom.money} again={words.tryAgain} />
    </div>
  );
}
