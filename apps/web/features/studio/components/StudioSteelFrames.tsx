'use client';
import type { DesignFrameShown, FramesScreen, OwnFrameShown } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import { frameNameOf, type StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';
import { framesSaidOf, StudioSteelFrameForm } from './StudioSteelFrameForm';
import { StudioSteelFrameLimits } from './StudioSteelFrameLimits';

/**
 * More → *Your own frames*: the design's frames, each kept as the company's
 * with *Keep this frame*, and the company's frames with *Saved*; one opens with this roof's facts beside
 * what was signed, *Use it* and *Ask the engineer*. A company's later signature or archive moves nothing
 * in the design: it keeps its copy, and says when the company signed again.
 */

interface Facts {
  readonly frames: FramesScreen;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  readonly units: MeasurementSystem;
  readonly footRef: Ref<HTMLElement> | null;
}

/** The sheet round a page: its title, its line under it, × and the page's own foot. */
function Sheet({
  facts,
  title,
  line = null,
  part,
  children,
  foot = null,
}: {
  facts: Facts;
  title: string;
  line?: ReactNode;
  part: string;
  children: ReactNode;
  foot?: ReactNode;
}) {
  const { words, frames, footRef } = facts;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-frames"
      data-part={part}
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            {line === null ? null : <span className="hg-panels-line">{line}</span>}
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={frames.moves.back}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-steel-frames-body">{children}</div>
        {foot === null ? null : (
          <div className="hg-panels-foot">
            <span className="hg-panels-acts">{foot}</span>
          </div>
        )}
      </div>
    </section>
  );
}

/** Who signed a company frame, on its day; or that no one has yet. */
function useSigner(frame: OwnFrameShown, words: StudioCanvasWords): string {
  const format = useFormat();
  const said = words.steel.follow.frames;
  return frame.signed === null
    ? said.notSigned
    : said.signedBy(frame.signed.by, format.date(frame.signed.on));
}

function CompanyRow({ frame, facts }: { frame: OwnFrameShown; facts: Facts }) {
  const { words, frames } = facts;
  const signer = useSigner(frame, words);
  return (
    <Pressable
      className="hg-steel-more-item"
      onPress={() => frames.moves.open({ kind: 'frame', id: frame.id })}
    >
      <ShellGlyph
        name={frame.signed === null ? 'document' : 'shield-check'}
        size="md"
        tone="current"
      />
      <span className="hg-steel-more-said">
        <b>{frame.name}</b>
        <span>{signer}</span>
      </span>
      <span className="hg-steel-saved">{words.steel.follow.frames.saved}</span>
      <ShellGlyph name="chevron-right" size="md" tone="current" />
    </Pressable>
  );
}

/** The company's frames as they are read: a line while they come, why they did not, or each one. */
function CompanyRows({ facts }: { facts: Facts }) {
  const { frames, words } = facts;
  const said = words.steel.follow.frames;
  const read = frames.company;
  if (read.kind === 'loading')
    return (
      <p className="hg-steel-frames-said" aria-busy="true">
        {said.reading}
      </p>
    );
  if (read.kind === 'failed')
    return (
      <p className="hg-steel-frames-said" role="alert">
        {said.readFailed}{' '}
        <Button variant="ghost" size="sm" onClick={read.retry}>
          {said.tryAgain}
        </Button>
      </p>
    );
  const company = read.kind === 'ready' ? read.value : [];
  if (company.length === 0) return <p className="hg-steel-frames-said">{said.none}</p>;
  return company.map((frame) => <CompanyRow key={frame.id} frame={frame} facts={facts} />);
}

/** A section's name never breaks across lines: its sizes are read as one. */
const NBSP = '\u00a0';

/** How many rows a frame of the design is on, and its legs' section. */
const rowsOf = (frame: DesignFrameShown, words: StudioCanvasWords) =>
  words.steel.follow.frames.rowsLegs(frame.rows, frame.legs?.replaceAll(' ', NBSP) ?? null);

function ListPage({ facts }: { facts: Facts }) {
  const { frames, words } = facts;
  const said = words.steel.follow.frames;
  return (
    <Sheet facts={facts} title={said.title} part="steel-frames">
      <div className="hg-steel-more-group">
        <h3 className="hg-steel-more-head">{said.inDesign}</h3>
        {frames.design
          .filter((frame) => frame.rows > 0)
          .map((frame) => (
            <div key={frame.id} className="hg-steel-more-item">
              <ShellGlyph name="frame-side" size="md" tone="current" />
              <span className="hg-steel-more-said">
                <b>{frameNameOf(frame, words.steel)}</b>
                <span>{rowsOf(frame, words)}</span>
              </span>
              {frame.own !== null ? (
                <span className="hg-steel-saved">{said.saved}</span>
              ) : frames.editable ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => frames.moves.open({ kind: 'keep', frame: frame.id })}
                >
                  {said.keepThis}
                </Button>
              ) : null}
            </div>
          ))}
      </div>
      <div className="hg-steel-more-group">
        <h3 className="hg-steel-more-head">{said.company}</h3>
        <CompanyRows facts={facts} />
      </div>
      <FramesSaid facts={facts} />
    </Sheet>
  );
}

/** What the last send met, said on the page where it was sent from. */
function FramesSaid({ facts }: { facts: Facts }) {
  const line = framesSaidOf(facts.frames.said, facts.words.steel.follow.frames);
  if (line === null) return null;
  return (
    <p className="hg-steel-frames-said" data-warn="true" role="alert">
      {line}
    </p>
  );
}

function FramePage({ frame, facts }: { frame: OwnFrameShown; facts: Facts }) {
  const { frames, words, units } = facts;
  const format = useFormat();
  const said = words.steel.follow.frames;
  const signer = useSigner(frame, words);
  const { editable } = frames;
  return (
    <Sheet
      facts={facts}
      title={frame.name}
      line={signer}
      part="steel-frame"
      foot={
        <>
          <Button variant="ghost" size="md" onClick={frames.moves.engineer}>
            {said.askEngineer}
          </Button>
          {editable ? (
            <Button
              variant="primary"
              size="md"
              disabled={frames.sending}
              onClick={() => frames.moves.use(frame.id)}
            >
              {said.useIt}
            </Button>
          ) : null}
        </>
      }
    >
      {frame.againOn === null ? null : (
        <p className="hg-steel-frames-said">{said.signedAgain(format.date(frame.againOn))}</p>
      )}
      <StudioSteelFrameLimits frame={frame} words={words} units={units} />
      {frame.past === 0 ? null : (
        <p className="hg-steel-frames-said" data-warn="true">
          {said.past(frame.past)}
        </p>
      )}
      <FramesSaid facts={facts} />
      <p className="hg-steel-frames-said">{words.steel.follow.engineer.disclaimer}</p>
      {editable ? (
        <span className="hg-steel-frames-acts">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => frames.moves.open({ kind: 'sign', id: frame.id })}
          >
            {said.addSigner}
          </Button>
          {frame.archivable ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => frames.moves.open({ kind: 'archive', id: frame.id })}
            >
              {said.archive}
            </Button>
          ) : null}
        </span>
      ) : null}
    </Sheet>
  );
}

export function StudioSteelFrames(facts: Facts) {
  const { frames, words } = facts;
  const { page } = frames;
  const said = words.steel.follow.frames;
  const listed = frames.company.kind === 'ready' ? frames.company.value : [];
  const company = (id: string) => listed.find((frame) => frame.id === id);
  if (page.kind === 'keep') {
    const frame = frames.design.find((each) => each.id === page.frame);
    if (frame === undefined) return <ListPage facts={facts} />;
    return (
      <StudioSteelFrameForm
        {...facts}
        title={said.keep.title}
        named
        start={{ name: frameNameOf(frame, words.steel), signed: null, limits: frame.limits }}
        onSend={(typed) => frames.moves.keep(frame.id, typed)}
      />
    );
  }
  const frame = page.kind === 'list' ? undefined : company(page.id);
  if (frame === undefined) return <ListPage facts={facts} />;
  if (page.kind === 'sign') {
    return (
      <StudioSteelFrameForm
        {...facts}
        title={said.keep.signTitle(frame.name)}
        named={false}
        start={{ name: frame.name, signed: frame.signed, limits: frame.limits }}
        onSend={(typed) => frames.moves.sign(frame.id, typed)}
      />
    );
  }
  if (page.kind === 'archive') {
    return (
      <Sheet
        facts={facts}
        title={frame.name}
        part="steel-frame-archive"
        foot={
          <>
            <Button variant="ghost" size="md" onClick={frames.moves.back}>
              {said.keep.notNow}
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={frames.sending}
              onClick={() => frames.moves.archive(frame.id)}
            >
              {said.archive}
            </Button>
          </>
        }
      >
        <p className="hg-steel-frames-said">{said.archiveSure(frame.name)}</p>
        <FramesSaid facts={facts} />
      </Sheet>
    );
  }
  if (page.kind === 'full') {
    const design = page.frames.flatMap((id) => frames.design.find((each) => each.id === id) ?? []);
    return (
      <Sheet facts={facts} title={said.full} line={said.fullWhat} part="steel-frames-full">
        {design.map((each) => (
          <Pressable
            key={each.id}
            className="hg-steel-more-item"
            onPress={() => frames.moves.use(frame.id, each.id)}
          >
            <ShellGlyph name="frame-side" size="md" tone="current" />
            <span className="hg-steel-more-said">
              <b>{said.instead(frameNameOf(each, words.steel))}</b>
              <span>{rowsOf(each, words)}</span>
            </span>
            <ShellGlyph name="chevron-right" size="md" tone="current" />
          </Pressable>
        ))}
      </Sheet>
    );
  }
  return <FramePage frame={frame} facts={facts} />;
}
