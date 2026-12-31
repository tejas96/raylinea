'use client';
import type { SignLineShown } from '@raylinea/data/react';
import { Button, Checkbox, Pressable, ShellGlyph } from '@raylinea/ui';
import { useState } from 'react';
import { signLineSaid } from '../approval-said';
import type { ApprovalFacts, KnownFacts } from './approval-facts';
import { AfterBuildRow } from './StudioAfterBuild';
import { ApprovalFoot, WrittenNote } from './StudioApprovalParts';
import { RoofPaperRows } from './StudioRoofPaper';
import { EngineerFrames, EngineerWeight } from './StudioSteelEngineer';
import { EngineerPlace } from './StudioSteelEngineerPlace';
import { EngineerWalks } from './StudioSteelEngineerWalks';
import { Working } from './StudioSteelTile';
import { lead } from './StudioWiringChecks';
import { WiringRow } from './StudioWiringParts';
import { checkGlyph } from './wiring-check-glyph';

/**
 * One thing to check. Only the box ticks it: a press on its words goes to its place, so nobody ticks what they
 * only wanted to see.
 */
function LineRow({ line, facts }: { line: SignLineShown; facts: ApprovalFacts }) {
  const { result, said } = facts;
  const { words } = said;
  const { moves } = result.approval;
  const { title, line: under, tone } = signLineSaid(line.said, said);
  const told = (
    <>
      {tone === null ? null : (
        <span className="hg-approval-fault" data-tone={tone}>
          <ShellGlyph name="alert-triangle" size="md" tone="current" />
        </span>
      )}
      <span className="hg-approval-said">
        <b>{title}</b>
        {under === '' ? null : <small>{under}</small>}
      </span>
      {line.things.length === 0 ? null : <ShellGlyph name="pin" size="md" tone="current" />}
    </>
  );
  return (
    <li className="hg-approval-line">
      <Checkbox
        ariaLabel={words.approval.checked(title)}
        checked={line.ticked}
        onChange={() => moves.tick(line.key)}
      />
      {line.things.length === 0 ? (
        <span className="hg-approval-look">{told}</span>
      ) : (
        <Pressable className="hg-approval-look" onPress={() => moves.look(line)}>
          {told}
        </Pressable>
      )}
      {line.said.of === 'unread' ? (
        <Button variant="ghost" size="md" onClick={line.said.retry}>
          {words.tryAgain}
        </Button>
      ) : null}
    </li>
  );
}

/** The facts nobody has to tick, as the steps before say them: closed until a person wants them. */
function PlainFacts({ facts }: { facts: ApprovalFacts }) {
  const { shown, said } = facts;
  const { words, units, say } = said;
  const { approval } = words;
  const { kind, steel: engineer, electric } = shown;
  const [open, setOpen] = useState(false);
  if (kind === 'steel' ? engineer === null : electric.length === 0) return null;
  return (
    <div className="hg-approval-facts">
      <Pressable
        className="hg-approval-fold"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
      >
        <ShellGlyph name={open ? 'chevron' : 'chevron-right'} size="sm" tone="current" />
        <span className="hg-approval-said">
          <b>{approval.facts}</b>
          <small>{approval.factsWhy(kind)}</small>
        </span>
      </Pressable>
      {!open ? null : kind === 'steel' && engineer !== null ? (
        <div className="hg-approval-steel">
          <EngineerFrames {...{ engineer, words, units }} />
          <EngineerPlace {...{ engineer, words }} />
          <EngineerWeight {...{ engineer, words }} />
          <EngineerWalks {...{ engineer, words, units }} />
        </div>
      ) : (
        <ul className="hg-wiring-list">
          {electric.map(({ check, tone }, i) => (
            <WiringRow
              // biome-ignore lint/suspicious/noArrayIndexKey: two checks of one kind differ only by their place in the list
              key={`${check.kind}:${i}`}
              lead={lead(checkGlyph(check.kind))}
              tone={tone}
              {...words.wiring.checks.said(check, say)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/** What to check before a sign: each line has its tick, and the sign waits for the last one. */
export function ApprovalList({ facts }: { facts: KnownFacts }) {
  const { shown, known, result, said } = facts;
  const { kind, lists, sending, me } = shown;
  const { ask } = known;
  const askedMe = ask?.to.userId === me.userId;
  const { approval } = said.words;
  const { moves } = result.approval;
  const { lines, left, coming } = lists[kind];
  const sign = known.signs[kind];
  return (
    <>
      <div className="hg-side-body">
        <WrittenNote
          of={sign.state === 'returned' ? sign.line : askedMe ? ask : null}
          facts={facts}
        />
        {lines.length === 0 && !coming ? (
          <p className="hg-approval-none">
            <b>{approval.noLines}</b> {approval.noLinesWhy}
          </p>
        ) : (
          <ul className="hg-approval-lines">
            {lines.map((line) => (
              <LineRow key={line.key} {...{ line, facts }} />
            ))}
          </ul>
        )}
        {coming ? (
          <p className="hg-approval-wait" role="status">
            <Working now />
            {approval.listComing}
          </p>
        ) : null}
        <PlainFacts key={kind} facts={facts} />
        {kind === 'steel' ? <RoofPaperRows facts={facts} /> : null}
        <AfterBuildRow {...{ facts, signed: false }} />
        {known.signers.length === 0 ? null : (
          <div className="hg-approval-another">
            <Pressable className="hg-studio-link" onPress={() => moves.toPage('ask')}>
              {approval.ask.another}
            </Pressable>
            <p role="status">
              {ask === null || askedMe
                ? null
                : approval.ask.asked(ask.to.name, said.format.date(ask.at))}
            </p>
          </div>
        )}
      </div>
      <ApprovalFoot facts={facts} hint={left > 0 ? approval.left(left) : approval.asItIs}>
        <Button
          variant="secondary"
          size="md"
          disabled={sending.kind === 'sending'}
          onClick={() => moves.toPage('back')}
        >
          {approval.sendBack}
        </Button>
        <Button
          variant="primary"
          size="md"
          disabled={left > 0 || coming}
          onClick={() => moves.toPage('sign')}
        >
          {approval.sign(kind)}
        </Button>
      </ApprovalFoot>
    </>
  );
}
