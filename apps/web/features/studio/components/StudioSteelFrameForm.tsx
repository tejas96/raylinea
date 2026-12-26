'use client';
import type { FramesScreen, FrameTyped } from '@raylinea/data/react';
import { type MeasurementSystem, STEEL_NAME_MAX, type SteelLimits } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Input, ShellGlyph } from '@raylinea/ui';
import { type Ref, useRef, useState } from 'react';
import { useDoneKeeps } from '../hooks/use-done-keeps';
import { FrameField, NUMBER_LIMITS, type NumberLimit, type Typing } from './StudioSteelFrameField';
import { LimitFields, SignerFields } from './StudioSteelFrameFields';

/** A field a phone types in alone. */
type Typed = NonNullable<Typing['on']>;

/** What a frame may wait for before it can be kept, as the words name it. */
type FrameWaits = Parameters<StudioCanvasWords['steel']['follow']['frames']['keep']['waits']>[0];

/**
 * Who signed, as typed: the three together, `signed: null` with none typed, or what the rest still
 * waits for. Only an approver says who signed.
 */
function signerOf(approver: boolean, typedBy: string, typedNumber: string, on: string | null) {
  const by = typedBy.trim();
  const number = typedNumber.trim();
  if (!approver || (by === '' && number === '' && on === null)) return { signed: null };
  if (by === '') return { waits: 'by' } as const;
  if (number === '') return { waits: 'number' } as const;
  return on === null ? ({ waits: 'on' } as const) : { signed: { by, number, on } };
}

/** The first thing the frame waits for before it can be kept; `null` once it can. */
function waitsFor(
  name: string,
  signer: ReturnType<typeof signerOf>,
  wrong: readonly NumberLimit[],
): FrameWaits | null {
  if (name.trim() === '') return 'name';
  return signer.waits ?? (wrong.length === 0 ? null : 'wrong');
}

/** What the last send met, in words; `null` with nothing to say. Every sheet of the frames says it. */
export function framesSaidOf(
  said: FramesScreen['said'],
  words: StudioCanvasWords['steel']['follow']['frames'],
): string | null {
  switch (said) {
    case 'conflict':
      return words.conflict;
    case 'signed':
      return words.signedStays;
    case 'failed':
      return words.failed;
    case 'no_rows':
      return words.noRows;
    case 'gone':
      return words.gone;
    case 'unlinked':
      return words.unlinked;
    case null:
      return null;
  }
}

/**
 * A company frame's name, who signed it and up to what: typed from the engineer's
 * paper, every limit a field of its own, never a chip. Who may not approve designs keeps the frame with
 * no signer, and the sheet says an approver adds who signed. On a phone a tap on a field shrinks the
 * sheet to that one field over the keyboard, with *Next*, then *Done* after the last (`E37`).
 */
export function StudioSteelFrameForm({
  frames,
  words,
  phone,
  units,
  title,
  start,
  named,
  footRef,
  onSend,
}: {
  frames: FramesScreen;
  words: StudioCanvasWords;
  phone: boolean;
  units: MeasurementSystem;
  title: string;
  /** What the fields start from: the frame's own limits, name and signer. */
  start: FrameTyped;
  /** The name may be typed: a frame kept anew. */
  named: boolean;
  footRef: Ref<HTMLElement> | null;
  onSend: (typed: FrameTyped) => void;
}) {
  const said = words.steel.follow.frames;
  const { keep } = said;
  const { approver } = frames;
  const [name, setName] = useState(start.name);
  const [by, setBy] = useState(start.signed?.by ?? '');
  const [number, setNumber] = useState(start.signed?.number ?? '');
  const [on, setOn] = useState<string | null>(start.signed?.on ?? null);
  const [limits, setLimits] = useState<SteelLimits>(start.limits);
  // The limits whose field holds a text that is no length: the frame waits for them.
  const [wrong, setWrong] = useState<readonly NumberLimit[]>([]);
  const onWrong = (key: NumberLimit, is: boolean) =>
    setWrong((now) => [...now.filter((each) => each !== key), ...(is ? [key] : [])]);
  const [typed, setTyped] = useState<Typed | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  const signer = signerOf(approver, by, number, on);
  const signed = signer.signed ?? null;
  const waits = waitsFor(name, signer, wrong);
  const order: readonly Typed[] = [
    ...(named ? (['name'] as const) : []),
    ...(approver ? (['by', 'number'] as const) : []),
    ...NUMBER_LIMITS,
    ...(frames.land === null ? (['ground'] as const) : []),
  ];
  const typing: Typing = {
    on: typed,
    order,
    phone,
    set: setTyped,
    holder,
    words: { next: keep.next, done: keep.done },
  };
  const send = () =>
    onSend({
      name: name.trim(),
      signed,
      limits: signed === null ? limits : { ...limits, source: 'engineer' },
    });
  const done = useDoneKeeps(send);
  const refused = framesSaidOf(frames.said, said);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-frame-form"
      data-part="steel-frame-form"
      data-typing={typed !== null}
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={frames.moves.back}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div ref={holder} className="hg-steel-frame-fields">
          {named ? (
            <FrameField
              field="name"
              label={keep.name}
              typing={typing}
              kept={{ value: name, set: setName }}
            >
              <Input label={keep.name} value={name} onChange={setName} maxLength={STEEL_NAME_MAX} />
            </FrameField>
          ) : null}
          {approver ? (
            <SignerFields {...{ typing, words, by, setBy, number, setNumber, on, setOn }} />
          ) : (
            <p className="hg-steel-frame-said">{said.approverAdds}</p>
          )}
          <h3 className="hg-steel-more-head">{keep.limits}</h3>
          <LimitFields
            {...{ limits, setLimits, onWrong, typing, words, units, land: frames.land }}
          />
          {refused === null ? null : (
            <p className="hg-steel-frame-said" data-warn="true" role="alert">
              {refused}
            </p>
          )}
        </div>
        <div className="hg-panels-foot">
          {/* Why the frame cannot be kept yet: the first thing it waits for. */}
          {waits === null ? null : <p className="hg-steel-frame-said">{keep.waits(waits)}</p>}
          <span className="hg-panels-acts">
            <Button variant="ghost" size="md" onClick={frames.moves.back}>
              {keep.notNow}
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={waits !== null || frames.sending}
              onClick={done}
            >
              {named ? keep.keep : keep.save}
            </Button>
          </span>
        </div>
      </div>
    </section>
  );
}
