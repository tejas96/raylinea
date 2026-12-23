'use client';
import type { FramesScreen, FrameTyped } from '@raylinea/data/react';
import { type MeasurementSystem, STEEL_NAME_MAX, type SteelLimits } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Input, ShellGlyph } from '@raylinea/ui';
import { type Ref, useRef, useState } from 'react';
import { FrameField, NUMBER_LIMITS, type Typing } from './StudioSteelFrameField';
import { LimitFields, SignerFields } from './StudioSteelFrameFields';

/** A field a phone types in alone. */
type Typed = NonNullable<Typing['on']>;

/**
 * A company frame's name, who signed it and up to what: typed from the engineer's
 * paper, every limit a field of its own, never a chip. Who may not approve designs keeps the frame with
 * no signer, and the sheet says an approver adds who signed. On a phone a tap on a field shrinks the
 * sheet to that one field over the keyboard, with *Next*, then *Done* after the last (`E37`).
 */

/**
 * Who signed, as typed: the three together, `null` with none typed, or `half` while some wait for the
 * rest. Only an approver says who signed.
 */
function signerOf(approver: boolean, by: string, number: string, on: string | null) {
  const typed = [by.trim(), number.trim(), on ?? ''];
  if (!approver || typed.every((one) => one === '')) return null;
  if (on === null || typed.some((one) => one === '')) return 'half';
  return { by: by.trim(), number: number.trim(), on };
}

/** Why the last send did not save, in words; `null` with nothing to say. */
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
  const [typed, setTyped] = useState<Typed | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  const signer = signerOf(approver, by, number, on);
  const signed = signer === 'half' ? null : signer;
  const ready = name.trim() !== '' && signer !== 'half' && !frames.sending;
  const order: readonly Typed[] = [
    ...(named ? (['name'] as const) : []),
    ...(approver ? (['by', 'number'] as const) : []),
    ...NUMBER_LIMITS,
    'ground',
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
          <LimitFields {...{ limits, setLimits, typing, words, units }} />
          {refused === null ? null : (
            <p className="hg-steel-frame-said" data-warn="true" role="alert">
              {refused}
            </p>
          )}
        </div>
        <div className="hg-panels-foot">
          <span className="hg-panels-acts">
            <Button variant="ghost" size="md" onClick={frames.moves.back}>
              {keep.notNow}
            </Button>
            <Button variant="primary" size="md" disabled={!ready} onClick={send}>
              {named ? keep.keep : keep.save}
            </Button>
          </span>
        </div>
      </div>
    </section>
  );
}
