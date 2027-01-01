'use client';
import type { AfterBuildShown } from '@raylinea/data/react';
import { DRAWING_STAGES, type DrawingStage, type MeasurementSystem } from '@raylinea/domain';
import { Button, Pressable, SegmentedControl, ShellGlyph } from '@raylinea/ui';
import { useState } from 'react';
import { type ChangesSeen, useChangesTold } from '../hooks/use-changes-told';
import type { ApprovalFacts } from './approval-facts';
import { type AfterBuildFacts, BuiltLine, SiteChanges } from './StudioAfterBuildChanges';
import type { ChangeDraft } from './StudioAfterBuildForm';
import { ApprovalHead, ApprovalNote, SignsNotRead } from './StudioApprovalParts';
import { HandoverRows } from './StudioHandoverPapers';
import { Working } from './StudioSteelTile';

/** The stage on the screen: the one that a person just picked, until it is kept. */
const stageOf = ({ sending }: AfterBuildShown, now: DrawingStage | null): DrawingStage | null =>
  (sending.kind === 'sending' ? sending.stage : null) ?? now;

/** What the choice means for the people who read the drawings. */
function Meaning({ facts: { result, said }, shown, now }: AfterBuildFacts) {
  const words = said.words.afterBuild;
  const { stage, construction, changes, mayChange } = now;
  if (stage !== stageOf(shown, now.stage)) return <p role="status">{null}</p>;
  if (stage === null) return <p role="status">{words.notKnown}</p>;
  if (stage === 'approval') return <p role="status">{words.means}</p>;
  if (construction === null) return <p role="status">{words.noBase}</p>;
  const from = words.from(stage, construction.version, said.format.date(construction.at));
  if (stage === 'as_built' || construction.changed === false) return <p role="status">{from}</p>;
  if (construction.changed === null) {
    return (
      <>
        <p role="status">{from}</p>
        <p className="hg-approval-wait" role="status">
          <Working now />
          {words.reading}
        </p>
      </>
    );
  }
  return (
    <>
      <p role="status">{from}</p>
      <ApprovalNote glyph="alert-triangle" tone="warning">
        {words.changed}
      </ApprovalNote>
      {mayChange ? (
        <div className="hg-built-now">
          {changes.length === 0 ? null : <p>{words.writtenGoes}</p>}
          <Button
            variant="secondary"
            size="md"
            loading={shown.sending.kind === 'sending'}
            onClick={result.afterBuild.moves.sayNow}
          >
            {words.useNow}
          </Button>
        </div>
      ) : null}
    </>
  );
}

function Choice(all: AfterBuildFacts) {
  const { facts, shown, now } = all;
  const { result, said } = facts;
  const words = said.words.afterBuild;
  const stage = stageOf(shown, now.stage);
  return (
    <section className="hg-built-say">
      {now.mayChange ? (
        <SegmentedControl
          fill
          label={words.say}
          value={stage ?? ''}
          options={DRAWING_STAGES.map((each) => ({ value: each, label: words.stage(each) }))}
          onChange={(picked) => {
            const to = DRAWING_STAGES.find((each) => each === picked);
            if (to !== undefined) result.afterBuild.moves.say(to);
          }}
        />
      ) : (
        <p>
          {words.say} <b>{stage === null ? null : words.stage(stage)}</b>
        </p>
      )}
      <Meaning {...all} />
    </section>
  );
}

/** The drawings of the design, by what they are for, and the papers that go with the plant. */
function Papers({ facts, shown, now, seen }: AfterBuildFacts & { seen: ChangesSeen }) {
  const { result, said } = facts;
  const words = said.words.afterBuild;
  const stage = stageOf(shown, now.onSheets);
  const count = seen.drawn?.pages.length ?? null;
  return (
    <section className="hg-built-papers" aria-label={words.papers}>
      <h3>{words.papers}</h3>
      <Pressable className="hg-approval-row" onPress={() => result.drawings.moves.open('drawings')}>
        <BuiltLine
          glyph="measure"
          title={stage === null ? said.words.drawings.tabs.drawings : words.drawings(stage)}
          under={count === null ? '' : words.sheets(count, now.asVersion)}
          end={<ShellGlyph name="chevron-right" size="sm" tone="secondary" />}
        />
      </Pressable>
      <HandoverRows facts={facts} />
    </section>
  );
}

type InHand = Pick<Parameters<typeof SiteChanges>[0], 'units' | 'draft' | 'onDraft'>;

function Body({ units, draft, onDraft, ...all }: AfterBuildFacts & InHand) {
  const { facts, shown, now } = all;
  const { result, said } = facts;
  const words = said.words.afterBuild;
  const seen = useChangesTold(shown);
  const { sending } = shown;
  const trouble = sending.kind === 'failed' ? words.trouble[sending.why] : null;
  return (
    <>
      <div className="hg-side-body">
        <Choice {...all} />
        {stageOf(shown, now.stage) === 'as_built' && now.stage === 'as_built' ? (
          <SiteChanges {...{ ...all, units, seen, draft, onDraft }} />
        ) : null}
        <Papers {...{ ...all, seen }} />
      </div>
      <div className="hg-side-foot">
        <p role="status" data-tone={trouble === null ? undefined : 'danger'}>
          {trouble ?? (now.mayChange ? null : words.readOnly)}
        </p>
        <div className="hg-side-acts">
          <Button variant="secondary" size="md" onClick={() => result.drawings.moves.print('all')}>
            {words.print}
          </Button>
        </div>
      </div>
    </>
  );
}

/** What the drawings are for, what changed on the site since the crew got them, and the papers of the design. */
export function AfterBuild({ facts, units }: { facts: ApprovalFacts; units: MeasurementSystem }) {
  const { result, said } = facts;
  const { shown } = result.afterBuild;
  const words = said.words.afterBuild;
  // Held here: another person may pick another stage while a change is written.
  const [draft, setDraft] = useState<ChangeDraft | null>(null);
  if (shown === null) return null;
  return (
    <>
      <ApprovalHead
        {...{ facts, title: words.title }}
        onBack={() => result.approval.moves.toPage('stands')}
      />
      {shown.said === null || shown.unread !== null ? (
        <div className="hg-side-body">
          <SignsNotRead unread={shown.unread} words={words} again={said.words.tryAgain} />
        </div>
      ) : (
        <Body {...{ facts, shown, units, draft }} now={shown.said} onDraft={setDraft} />
      )}
    </>
  );
}

/** The way to that page, in the window of the signs: what the drawings say now, and that they can go to the crew. */
export function AfterBuildRow({ facts, signed }: { facts: ApprovalFacts; signed: boolean }) {
  const { result, said } = facts;
  const words = said.words.afterBuild;
  const now = result.afterBuild.said;
  const stage = now?.onSheets ?? null;
  // While nobody knows if the design changed since its version for construction, nothing is offered.
  const isKnown = now?.construction?.changed !== null;
  const offers = signed && isKnown && stage === 'approval' && now?.mayChange === true;
  return (
    <Pressable className="hg-approval-row" onPress={() => result.approval.moves.toPage('built')}>
      <BuiltLine
        glyph="clipboard"
        title={words.title}
        under={offers ? words.offer : stage === null ? '' : words.row(stage)}
        end={<ShellGlyph name="chevron-right" size="sm" tone="secondary" />}
      />
    </Pressable>
  );
}
