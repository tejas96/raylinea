import type { TranslatedText } from '@raylinea/contracts';
import { usePageSize } from '../../utils/page-size';
import { useFormat } from '../MarketProvider/market-context';
import { PaperSheet } from '../ProposalPages/PaperSheet';
import { paperFrameOf } from '../ProposalPages/PaperSheet.frame';
import type { RoofCertificateProps } from './RoofCertificate.types';

type Groups = RoofCertificateProps['paper']['groups'];

/** The most that stands over the engineer's place, at its full thousand letters, and the most roofs on a page alone. */
const GROUPS_OVER_SIGN = 6;
const ROOFS_A_PAGE = 8;

/** One page; a building with more roofs has them on pages before it, and what is of the whole building on the last. */
function pagesOf(groups: Groups): readonly Groups[] {
  if (groups.length <= GROUPS_OVER_SIGN) return [groups];
  const roofs = groups.slice(0, -1);
  const pages = Array.from({ length: Math.ceil(roofs.length / ROOFS_A_PAGE) }, (_, at) =>
    roofs.slice(at * ROOFS_A_PAGE, (at + 1) * ROOFS_A_PAGE),
  );
  return [...pages, groups.slice(-1)];
}

/** Whose house it is, then what each of these roofs is and carries, as the design says it. */
function Facts({
  paper: { project, site, house },
  groups,
  words,
}: RoofCertificateProps & { groups: Groups }) {
  const which = house.of > 1 ? words.houseOf(house) : null;
  return (
    <>
      <p className="hg-rc-house">
        <span>{words.house}</span>
        <b>{[project, site, which].filter(Boolean).join(', ')}</b>
      </p>
      <div className="hg-rc-facts">
        {groups.map(({ title, facts }) => (
          <section key={title}>
            {title === null ? null : <h3>{title}</h3>}
            <dl>
              {facts.map(({ name, says, warns }) => (
                <div className="hg-rc-fact" key={name} data-tone={warns ? 'warning' : undefined}>
                  <dt>{name}</dt>
                  <dd>{says}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}

/** A place on the paper with its name; with nothing in it a pen fills it. */
function Field({ name, says }: { name: TranslatedText; says: string | null }) {
  return (
    <div className="hg-rc-field">
      <dt>{name}</dt>
      <dd>{says}</dd>
    </div>
  );
}

/** The place where an engineer says if the roof can carry it, by name. Where they wrote nothing it is empty, for a pen. */
function EngineerPlace({ paper: { words: said, signer }, words }: RoofCertificateProps) {
  return (
    <>
      <section className="hg-rc-words">
        <h3>{words.words}</h3>
        <p>{said}</p>
      </section>
      <dl className="hg-rc-signer">
        <Field name={words.name} says={signer.name} />
        <Field name={words.qualification} says={signer.qualification} />
        <Field name={words.licence} says={signer.licence} />
        <Field name={words.day} says={null} />
        <Field name={words.stamp} says={null} />
      </dl>
    </>
  );
}

/**
 * The roof certificate of one building as it prints: what the design says of its roofs, and under the last of it the
 * engineer's place.
 */
export function RoofCertificate({ paper, words }: RoofCertificateProps) {
  usePageSize({ paper: 'a4', orientation: 'portrait' });
  const format = useFormat();
  const { house, groups, notes, day, madeBy } = paper;
  const title = words.titleOf(house);
  const frame = paperFrameOf(paper, {
    head: [words.issued(paper), words.madeOn(madeBy, format.date(day))],
    madeWith: words.madeWith,
  });
  return (
    <div className="hg-pp-print">
      {pagesOf(groups).map((part, at, { length: count }) => (
        <div className="hg-pp-sheet hg-er hg-rc" key={part[0]?.title}>
          <PaperSheet
            {...frame}
            {...{ page: 'roof', title, label: title }}
            place={{ number: at + 1, count }}
          >
            <Facts {...{ paper, words, groups: part }} />
            {at + 1 === count ? (
              <>
                <p className="hg-er-notes">{notes.join(' ')}</p>
                <EngineerPlace {...{ paper, words }} />
              </>
            ) : null}
          </PaperSheet>
        </div>
      ))}
    </div>
  );
}
