'use client';
import type { PaperSetScreen, PowerCompany } from '@raylinea/data/react';
import { CONNECTION_NUMBER_MAX, type MeasurementSystem, SITE_LOAD_MAX_KW } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Input, Select, Text, useFormat } from '@raylinea/ui';
import { useWiringFigures } from '../hooks/use-wiring-figures';

interface Facts {
  readonly set: PaperSetScreen;
  /** Somebody signed the wiring as it is now. */
  readonly signed: boolean;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
}

/** The power company of the site: one of those that serve its state. */
function Operator({ company, words }: { company: PowerCompany; words: StudioCanvasWords }) {
  const { operator, operators, tell, saving } = company;
  const said = words.paperSet.company;
  const none = operators === null || operators.length === 0;
  const why = operators === null ? said.noState : said.noneListed;
  return (
    <Select
      label={said.operator}
      value={operator ?? undefined}
      placeholder={said.operatorPlaceholder}
      closeLabel={words.closeCard}
      options={[...(operators ?? [])]}
      disabled={none || tell === null || saving.pending}
      helper={none ? why : undefined}
      onChange={(picked) => tell?.operator(picked)}
    />
  );
}

/** The load that the site is allowed: it is the site's own, and is kept there. */
function Load({ company, words }: { company: PowerCompany; words: StudioCanvasWords }) {
  const format = useFormat();
  const { load, tell, saving } = company;
  const said = words.paperSet.company;
  return (
    <Input
      label={said.load}
      type="decimal"
      mono
      value={load.typed}
      disabled={tell === null || saving.pending}
      trailing={
        <Text variant="body-sm" color="secondary" as="span">
          {said.loadUnit}
        </Text>
      }
      error={load.wrong ? said.loadWrong(format.number(SITE_LOAD_MAX_KW)) : undefined}
      commitOnBlur
      onCommit={(typed) => tell?.load(typed)}
      onClear={() => tell?.load(null)}
    />
  );
}

/** What a power company knows the site by, and what it asks for. */
export function PaperSetCompany({ set: { company, choice, moves }, signed, words, units }: Facts) {
  const say = useWiringFigures(units);
  const said = words.paperSet.company;
  const { over, asked, operator, saving, tell } = company;
  const number = (which: keyof typeof said.number) => (
    <Input
      label={said.number[which]}
      mono
      value={choice.connection[which] ?? ''}
      maxLength={CONNECTION_NUMBER_MAX}
      onChange={(typed) => moves.number(which, typed)}
    />
  );
  return (
    <div className="hg-paper-set-company">
      <div>
        <Operator {...{ company, words }} />
        <Load {...{ company, words }} />
        {number('consumer')}
        {number('application')}
      </div>
      {saving.failure === null ? null : (
        <p role="alert" data-tone="warning">
          {words.wiring.meter.notSaved(saving.failure)}
        </p>
      )}
      {signed && tell !== null ? <p>{said.signed}</p> : null}
      <p>{said.onlyHere}</p>
      {over === null ? null : (
        <p role="status" data-tone="warning">
          {said.over(say.kw(over.kw), say.kw(over.loadKw))}
        </p>
      )}
      <p>{asked === null || operator === null ? said.usual : said.asked(operator, asked.source)}</p>
    </div>
  );
}
