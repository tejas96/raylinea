'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph } from '@raylinea/ui';
import { type ReactNode, type Ref, useRef, useState } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { StudioDone } from './StudioDone';
import { footUndoOf, StudioFootUndo } from './StudioFootUndo';
import { WiringNote } from './StudioWiringParts';

/** What every part at the foot of the Wiring step reads. */
export interface WiringFacts {
  readonly studio: Pick<
    SteadyStudio,
    'wiring' | 'canUndo' | 'canRedo' | 'moves' | 'units' | 'numberEntry' | 'panels'
  >;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  readonly footRef: Ref<HTMLElement> | null;
  readonly say: WiringFigures;
  /** Site details, where the load on the bill is told; `null` for a reader who may not change it. */
  readonly onSite: (() => void) | null;
}

/** What a card's foot holds: its quiet line, its small acts, and the act it is for. */
export interface WiringCardFoot {
  readonly hint?: TranslatedText | null;
  readonly tools?: ReactNode;
  readonly act?: ReactNode;
}

/**
 * A card at the foot of the Wiring step, one at a time: its title, what it says beside it, ×,
 * and on a phone Undo beside the ×, since a laptop has its own among the tools. A tall one scrolls inside.
 */
export function WiringCard({
  facts,
  part,
  title,
  lead = null,
  sub = null,
  link = null,
  wide = false,
  undo = true,
  busy = false,
  onClose,
  foot = null,
  children,
}: {
  facts: WiringFacts;
  part: string;
  title: TranslatedText;
  /** What stands before the title: a string's dot. */
  lead?: ReactNode;
  sub?: TranslatedText | null;
  /** Where the title's thing belongs, and a press that opens it. */
  link?: {
    readonly label: TranslatedText;
    readonly said: TranslatedText;
    readonly onPress: () => void;
  } | null;
  wide?: boolean;
  /** A card whose acts one Undo takes back. */
  undo?: boolean;
  busy?: boolean;
  onClose: () => void;
  foot?: WiringCardFoot | null;
  children?: ReactNode;
}) {
  const { studio, words, phone, footRef } = facts;
  const back = footUndoOf(studio, words, phone && undo && studio.wiring.editable);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-wiring-card"
      data-part={`wiring-${part}`}
      data-wide={wide}
      aria-label={title}
      aria-busy={busy}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          {lead}
          <span className="hg-panels-names hg-wiring-names">
            <span className="hg-panels-title">{title}</span>
            {sub === null ? null : <span className="hg-panels-line">{sub}</span>}
          </span>
          {link === null ? null : (
            <Pressable
              className="hg-wiring-link"
              accessibilityLabel={link.said}
              onPress={link.onPress}
            >
              <span>{link.label}</span>
              <ShellGlyph name="chevron-right" size="sm" tone="current" />
            </Pressable>
          )}
          {back === null ? null : <StudioFootUndo undo={back} alone />}
          <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        {children}
        {foot === null ? null : (
          <div className="hg-panels-foot hg-wiring-foot">
            {foot.tools == null ? null : <span className="hg-wiring-tools">{foot.tools}</span>}
            {foot.hint == null ? null : <span className="hg-panels-line">{foot.hint}</span>}
            {foot.act == null ? null : <span className="hg-panels-acts">{foot.act}</span>}
          </div>
        )}
      </div>
    </section>
  );
}

/** *Done*: the card closes, and the bar is back. */
export const DoneButton = ({ facts }: { facts: WiringFacts }) => (
  <StudioDone label={facts.words.steel.done} onDone={facts.studio.wiring.moves.rest} />
);

/** One way out of a question: what it does, and what follows from it. */
export interface WiringChoice<Key extends string> {
  readonly key: Key;
  readonly title: TranslatedText;
  readonly line: TranslatedText | null;
  readonly art?: ReactNode;
}

/** The card's button, where it does not simply say the way that is picked; `off`: not yet. */
export interface WiringChoiceAct {
  readonly label: TranslatedText;
  readonly off: boolean;
}

/** The card's one button: it says the way that is picked, or what the card says of it. */
const ChooseButton = ({
  title,
  act,
  pending,
  onClick,
}: {
  title: TranslatedText;
  act: WiringChoiceAct | null;
  pending: boolean;
  onClick: () => void;
}) => (
  <Button
    variant="primary"
    size="md"
    loading={pending}
    disabled={act?.off === true}
    {...{ onClick }}
  >
    {act?.label ?? title}
  </Button>
);

/**
 * A question with a few ways out: the first one is picked, a press picks another, and the card's button says
 * and does the one picked. With `atOnce` none is picked for the person, and a press on a way is the answer.
 * With `onPick` the way picked is `now`: the house shows what it would do.
 */
export function WiringChoices<Key extends string>({
  facts,
  part,
  title,
  choices,
  hint = null,
  note = null,
  pending = false,
  now = null,
  act = null,
  tools = null,
  atOnce = false,
  onPick,
  onClose,
  onChoose,
}: {
  facts: WiringFacts;
  part: string;
  title: TranslatedText;
  choices: readonly WiringChoice<Key>[];
  hint?: TranslatedText | null;
  note?: ReactNode;
  /** The answer is on its way. */
  pending?: boolean;
  /** The one that is picked as the card opens; `null`: the first. */
  now?: Key | null;
  act?: WiringChoiceAct | ((key: Key) => WiringChoiceAct | null) | null;
  /** Acts at the foot's start. */
  tools?: ReactNode;
  atOnce?: boolean;
  onPick?: (key: Key) => void;
  onClose: () => void;
  onChoose: (key: Key) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [asked, setAsked] = useState<Key | null>(now);
  const [first] = choices;
  const at = onPick === undefined ? asked : now;
  // Nothing to pick from: the card says why, and its button waits.
  const picked = choices.find(({ key }) => key === at) ?? (atOnce ? null : (first ?? null));
  const pick = onPick ?? setAsked;
  const press = (key: Key) => {
    pick(key);
    if (atOnce) onChoose(key);
  };
  const walk = radioWalk(
    row,
    choices.map(({ key }) => () => {
      if (!atOnce) pick(key);
    }),
  );
  return (
    <WiringCard
      {...{ facts, part, title, onClose }}
      undo={false}
      busy={pending && first === undefined}
      foot={{
        hint,
        tools,
        act:
          picked === null || atOnce ? null : (
            <ChooseButton
              title={picked.title}
              act={typeof act === 'function' ? act(picked.key) : act}
              pending={pending}
              onClick={() => onChoose(picked.key)}
            />
          ),
      }}
    >
      <div
        ref={row}
        className="hg-wiring-choices"
        role="radiogroup"
        aria-label={title}
        data-count={choices.length}
      >
        {choices.map(({ key, title: name, line, art }, i) => (
          <Pressable
            key={key}
            className="hg-wiring-choice"
            accessibilityRole="radio"
            disabled={atOnce && pending}
            accessibilityState={{ checked: key === picked?.key }}
            focusGroup={{ tabbable: key === (picked ?? first)?.key, onKey: walk(i) }}
            onPress={() => press(key)}
          >
            {art}
            <b>{name}</b>
            {line === null ? null : <small>{line}</small>}
          </Pressable>
        ))}
      </div>
      {note}
    </WiringCard>
  );
}

/** A press or a question could not be worked out: nothing changed, and a tap asks again. */
export function WiringFailed({ facts }: { facts: WiringFacts }) {
  const { words, studio } = facts;
  const { failed, failedWhy } = words.wiring.box.note;
  return (
    <WiringNote tone="amber" title={failed} line={failedWhy} onPress={studio.wiring.moves.retry} />
  );
}
