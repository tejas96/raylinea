'use client';
import type { SignShown } from '@raylinea/data/react';
import { DESIGN_SIGN_KINDS, type DesignSignKind, type StepInHand } from '@raylinea/domain';
import { Button, ShellGlyph } from '@raylinea/ui';
import type { KnownFacts } from './approval-facts';
import { AfterBuildRow } from './StudioAfterBuild';
import { ApprovalAsk } from './StudioApprovalAsk';
import { ApprovalFoot, OldSign, SIGN_GLYPH, SignedCard, WrittenNote } from './StudioApprovalParts';
import { RoofPaperRows } from './StudioRoofPaper';

/** The step that a sign is about. */
const STEP_OF: Readonly<Record<DesignSignKind, StepInHand>> = {
  steel: 'structure',
  electric: 'wiring',
};

/** A design with no steel or no wiring has nothing to sign: it says so, with the way to make it. */
function Empty({ kind, facts: { result, said } }: { kind: DesignSignKind; facts: KnownFacts }) {
  const { approval } = said.words;
  return (
    <div className="hg-approval-empty">
      <p>{approval.empty(kind)}</p>
      <Button
        variant="secondary"
        size="md"
        onClick={() => result.approval.moves.toStep(STEP_OF[kind])}
      >
        {approval.open(STEP_OF[kind])}
      </Button>
    </div>
  );
}

function PrintFoot({ count, facts }: { count: number; facts: KnownFacts }) {
  const { approval } = facts.said.words;
  return (
    <ApprovalFoot facts={facts} hint={approval.names(count)}>
      <Button variant="primary" size="md" onClick={facts.result.approval.moves.print}>
        {facts.said.words.bom.papers.title}
      </Button>
    </ApprovalFoot>
  );
}

function BackTo({
  sign: { kind, line, comesBack },
  facts,
}: {
  sign: SignShown;
  facts: KnownFacts;
}) {
  const { shown, result, said } = facts;
  if (line === null || !shown.mayEdit || !comesBack) return null;
  return (
    <Button
      variant="secondary"
      size="md"
      icon={<ShellGlyph name="undo" size="md" tone="current" />}
      disabled={shown.sending.kind === 'sending'}
      onClick={() => result.approval.moves.toSigned(kind)}
    >
      {said.words.approval.backTo(line.version)}
    </Button>
  );
}

/** The sign in hand, for a person who may sign: given, for an older version, or with nothing to sign yet. */
function Mine({ facts }: { facts: KnownFacts }) {
  const { shown, known, result, said } = facts;
  const sign = known.signs[shown.kind];
  if (sign.empty) {
    return (
      <div className="hg-side-body">
        <Empty kind={shown.kind} facts={facts} />
        <AfterBuildRow {...{ facts, signed: false }} />
      </div>
    );
  }
  if (sign.state !== 'outdated') {
    return (
      <>
        <div className="hg-side-body">
          <SignedCard {...{ sign, facts }} />
          {shown.kind === 'steel' ? <RoofPaperRows facts={facts} /> : null}
          <AfterBuildRow {...{ facts, signed: false }} />
        </div>
        <PrintFoot count={1} facts={facts} />
      </>
    );
  }
  return (
    <>
      <div className="hg-side-body">
        <OldSign {...{ sign, facts }} />
        {shown.kind === 'steel' ? <RoofPaperRows facts={facts} /> : null}
        <AfterBuildRow {...{ facts, signed: false }} />
      </div>
      <ApprovalFoot facts={facts} hint={null}>
        <BackTo {...{ sign, facts }} />
        <Button variant="primary" size="md" onClick={() => result.approval.moves.toPage('list')}>
          {said.words.approval.checkAndSign}
        </Button>
      </ApprovalFoot>
    </>
  );
}

/** A sign as it stands, for a person who may not give it. */
function Theirs({ sign, facts }: { sign: SignShown; facts: KnownFacts }) {
  const { kind, state, empty } = sign;
  const { approval } = facts.said.words;
  if (empty) return <Empty kind={kind} facts={facts} />;
  if (state === 'approved') return <SignedCard {...{ sign, facts }} />;
  if (state === 'outdated') {
    return (
      <section className="hg-approval-old">
        <OldSign {...{ sign, facts }} />
        <BackTo {...{ sign, facts }} />
      </section>
    );
  }
  return (
    <section className="hg-approval-stand">
      <ShellGlyph name={SIGN_GLYPH[kind]} size="md" tone="current" />
      <span className="hg-approval-said">
        <b>{approval.kind(kind)}</b>
        <small>{state === 'taken_back' ? approval.takenBack : approval.checks(kind)}</small>
      </span>
      <span data-tone={state === 'returned' ? 'danger' : 'warning'}>
        {state === 'returned' ? approval.sentBack : approval.notSigned}
      </span>
      {state === 'returned' ? <WrittenNote of={sign.line} facts={facts} /> : null}
    </section>
  );
}

/** Where both signs stand, the roof certificates, and what the drawings are for. */
export function BothSigns({ facts }: { facts: KnownFacts }) {
  return (
    <>
      {DESIGN_SIGN_KINDS.map((kind) => (
        <Theirs key={kind} sign={facts.known.signs[kind]} facts={facts} />
      ))}
      <RoofPaperRows facts={facts} />
      <AfterBuildRow {...{ facts, signed: facts.known.allGiven }} />
    </>
  );
}

/**
 * Where the signs stand. Once both are given they stand together, for everybody. Before that a person who may
 * sign has the one in hand, and any other person both of them, with the ask for what is not signed.
 */
export function ApprovalStands({ facts }: { facts: KnownFacts }) {
  const { shown, known, said } = facts;
  const own = Object.values(known.signs).filter(({ empty }) => !empty);
  if (known.allGiven) {
    return (
      <>
        <div className="hg-side-body">
          <BothSigns facts={facts} />
        </div>
        <PrintFoot count={own.length} facts={facts} />
      </>
    );
  }
  if (shown.maySign) return <Mine facts={facts} />;
  if (own.length === 0) {
    return (
      <div className="hg-side-body">
        <BothSigns facts={facts} />
      </div>
    );
  }
  return (
    <ApprovalAsk facts={facts}>
      <h3>{said.words.approval.ask.checks}</h3>
      <BothSigns facts={facts} />
    </ApprovalAsk>
  );
}

/** Whether both signs stand together on the page, so no one of them is picked. */
export const standTogether = ({ shown, known }: Pick<KnownFacts, 'shown' | 'known'>): boolean =>
  !shown.maySign || known.allGiven;
