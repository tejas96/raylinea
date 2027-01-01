'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SteelOwnSize } from '@raylinea/data/react';
import type { LegShape } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Input } from '@raylinea/ui';
import { useState } from 'react';

/** The shapes whose section has a lip a person types. */
const LIPPED: readonly LegShape[] = ['c', 'z', 'strut'];

/** *Your own size*: four numbers and the weight a metre, from the maker's table. */
export function OwnSize({
  shape,
  words,
  onUse,
}: {
  shape: LegShape;
  words: StudioCanvasWords['steel']['hand'];
  onUse: (typed: SteelOwnSize) => boolean;
}) {
  const [typed, setTyped] = useState({ h: '', b: '', lip: '', t: '', kgM: '' });
  const [wrong, setWrong] = useState(false);
  const pipe = shape === 'pipe';
  const lipped = LIPPED.includes(shape);
  const field = (key: keyof typeof typed, label: TranslatedText) => (
    <Input
      key={key}
      label={label}
      type="decimal"
      density="functional"
      value={typed[key]}
      onChange={(value) => {
        setTyped((now) => ({ ...now, [key]: value }));
        setWrong(false);
      }}
    />
  );
  return (
    <div className="hg-steel-own">
      {field('h', pipe ? words.ownField.across : words.ownField.h)}
      {pipe ? null : field('b', words.ownField.b)}
      {lipped ? field('lip', words.ownField.lip) : null}
      {field('t', words.ownField.t)}
      {field('kgM', words.ownField.kgM)}
      {wrong ? <p className="hg-steel-height-under">{words.ownWrong}</p> : null}
      <span className="hg-steel-own-use">
        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            const used = onUse({
              ...typed,
              shape,
              b: pipe ? null : typed.b,
              lip: lipped ? typed.lip : null,
            });
            setWrong(!used);
          }}
        >
          {words.useOwn}
        </Button>
      </span>
    </div>
  );
}
