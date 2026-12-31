'use client';
import type { WrittenChange } from '@raylinea/data/react';
import { DRAWING_CODES, SITE_CHANGE_TEXT_MAX, type SiteChange } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Chip, Textarea } from '@raylinea/ui';
import { useEffect, useRef, useState } from 'react';

/** A change as a person writes it. */
export interface ChangeDraft {
  /** The one that is written again; `null`: a new one. */
  readonly was: WrittenChange | null;
  readonly text: string;
  readonly codes: SiteChange['codes'];
}

/**
 * The drawings that a change can be about: those of the design, by their names (none is drawn yet: all), and what it
 * was about before, also where the design has that drawing no more.
 */
export function codesToPick(
  names: ReadonlyMap<string, string>,
  { was, codes: about }: ChangeDraft,
): SiteChange['codes'] {
  const held = [...(was?.codes ?? []), ...about];
  const known = DRAWING_CODES.filter(
    (code) => names.size === 0 || names.has(code) || held.includes(code),
  );
  // One of a newer release stands at the end.
  return [...new Set([...known, ...held])];
}

/** A change on the site that the design cannot show: its words, and the drawings that it is about. */
export function ChangeForm({
  draft,
  codes,
  nameOf,
  busy,
  words,
  onDraft,
  onDone,
  onLeave,
}: {
  draft: ChangeDraft;
  /** The drawings that it can be about (`codesToPick`). */
  codes: SiteChange['codes'];
  /** The name of a drawing; `null` until it is drawn. */
  nameOf: (code: string) => string | null;
  busy: boolean;
  words: StudioCanvasWords['afterBuild'];
  onDraft: (draft: ChangeDraft) => void;
  /** `null`: it is taken out. */
  onDone: (next: SiteChange | null) => void;
  onLeave: () => void;
}) {
  const { was, text, codes: about } = draft;
  const [asked, setAsked] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const toText = () => holder.current?.querySelector('textarea')?.focus();
  useEffect(() => holder.current?.querySelector('textarea')?.focus(), []);
  const missing = text.trim() === '';
  const turn = (code: SiteChange['codes'][number]) => {
    const others = about.filter((each) => each !== code);
    onDraft({ ...draft, codes: others.length < about.length ? others : [...about, code] });
  };
  const save = () => {
    setAsked(true);
    if (missing) toText();
    else onDone({ text: text.trim(), codes: codes.filter((code) => about.includes(code)) });
  };
  const named = codes.flatMap((code) => {
    const name = about.includes(code) ? nameOf(code) : null;
    return name === null ? [] : [`${code} ${name}`];
  });
  return (
    <div ref={holder} className="hg-built-form">
      <Textarea
        label={words.what}
        placeholder={words.example}
        value={text}
        onChange={(to) => onDraft({ ...draft, text: to })}
        rows={2}
        maxLength={SITE_CHANGE_TEXT_MAX}
        {...(asked && missing ? { error: words.needed } : {})}
      />
      <fieldset>
        <legend>{words.about}</legend>
        <span className="hg-built-codes">
          {codes.map((code) => (
            <Chip
              key={code}
              density="pick"
              active={about.includes(code)}
              onClick={() => turn(code)}
            >
              {code}
            </Chip>
          ))}
        </span>
        <p role="status">{named.join(', ')}</p>
      </fieldset>
      <div className="hg-side-acts">
        <Button variant="primary" size="md" loading={busy} onClick={save}>
          {words.save}
        </Button>
        {was === null ? null : (
          <Button variant="ghost" size="md" disabled={busy} onClick={() => onDone(null)}>
            {words.takeOut}
          </Button>
        )}
        <Button variant="ghost" size="md" disabled={busy} onClick={onLeave}>
          {words.cancel}
        </Button>
      </div>
    </div>
  );
}
