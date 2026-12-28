import { type ReactNode, useState } from 'react';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button';
import { CardHeader } from '../Card';
import { ProposalPicture } from '../ProposalPicture';
import { type SunView, sunView } from './ProposalBlocks.sun';
import type { ProposalSunBlockProps } from './ProposalBlocks.types';

type Words = ProposalSunBlockProps['words'];

/** The roof from straight above with each panel in the colour of its sun; the page draws the way north over it. */
function SunRoof({ roof, north }: Pick<SunView, 'roof'> & { north: Words['north'] }) {
  return (
    <ProposalPicture {...roof} className="hg-pb-sun-roof">
      <span className="hg-pb-sun-north" aria-hidden="true">
        {north}
      </span>
    </ProposalPicture>
  );
}

/** The figure, what it is of, and the colours the panels have. */
function SunSaid({ view, words }: { view: SunView; words: Words }) {
  return (
    <>
      <p className="hg-pb-sun-figure">
        <b>{view.figure}</b> <span>{words.reaches}</span>
      </p>
      <div className="hg-pb-sun-key">
        <i aria-hidden="true" />
        <span>{view.darkEnd}</span>
        <span>{words.keyTo}</span>
      </div>
    </>
  );
}

function SunRows({ rows }: Pick<SunView, 'rows'>) {
  return (
    <dl className="hg-pb-sun-rows">
      {rows.map(({ name, value }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SunDays({ days }: Pick<SunView, 'days'>) {
  return days.map(({ title, hours }) => (
    <section key={title} className="hg-pb-sun-day">
      <h3>{title}</h3>
      <div className="hg-pb-sun-hours">
        {hours.map(({ picture, source, when, said }) => (
          <figure key={picture}>
            <ProposalPicture {...source} />
            <figcaption>
              <span>{when}</span> <b>{said}</b>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  ));
}

function SunHow({ how, children }: Pick<SunView, 'how'> & { children?: ReactNode }) {
  return (
    <p className="hg-pb-sun-how">
      {how.join(' ')}
      {children}
    </p>
  );
}

/** The sun and the shade on the customer's panels. In the link the hours open under it, or where `onHours` says. */
export function ProposalSunBlock({ mode, sun, words, imagery, onHours }: ProposalSunBlockProps) {
  const [open, setOpen] = useState(false);
  const hours = open && !onHours;
  const view = sunView(sun, words);
  const credit = sun.googleMap ? <span> {imagery}</span> : null;
  const roof = <SunRoof roof={view.roof} north={words.north} />;
  if (mode === 'paper') {
    return (
      <div className="hg-pb hg-pb-sun" data-mode={mode}>
        <div className="hg-pb-sun-top">
          {roof}
          <div>
            <SunSaid view={view} words={words} />
            <SunRows rows={view.rows} />
          </div>
        </div>
        <SunDays days={view.days} />
        <SunHow how={view.how}>{credit}</SunHow>
      </div>
    );
  }
  return (
    <div className="hg-pb hg-pb-sun" data-mode={mode}>
      <div className="hg-pb-sun-top">
        {roof}
        <div>
          <CardHeader title={words.title} face="display" />
          <SunSaid view={view} words={words} />
          <Button
            variant="secondary"
            icon={<ShellGlyph name="sun" />}
            {...(onHours
              ? { onClick: onHours }
              : { expanded: hours, onClick: () => setOpen(!open) })}
          >
            {hours ? words.hide : words.see}
          </Button>
        </div>
      </div>
      {hours ? (
        <>
          <SunRows rows={view.rows} />
          <SunDays days={view.days} />
          <SunHow how={view.how} />
        </>
      ) : null}
      {credit === null ? null : <small className="hg-pb-sun-credit">{credit}</small>}
    </div>
  );
}
