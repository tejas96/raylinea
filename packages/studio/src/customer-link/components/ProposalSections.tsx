'use client';
import type { CustomerPageScreen, ProposalPageFactsRead } from '@raylinea/data/react';
import type { CustomerProposalWords, proposalDocumentReadWords } from '@raylinea/i18n';
import {
  Button,
  coverPictureOf,
  ProposalEmiBlock,
  ProposalGenerationBlock,
  ProposalHouseBlock,
  ProposalLossesBlock,
  ProposalPartsBlock,
  ProposalPicture,
  ProposalPriceBlock,
  ProposalSavingsBlock,
  ProposalSplitBlock,
  ProposalSunBlock,
  ProposalTermsBlock,
  ProposalTimelineBlock,
  ProvenanceTier,
  ShellGlyph,
  useFormat,
} from '@raylinea/ui';
import { PageCard } from './CustomerFrame';

type Snapshot = NonNullable<CustomerPageScreen['snapshot']>;
type BlockWords = ReturnType<typeof proposalDocumentReadWords>['blocks'];

/** The hero: the cover picture, a greeting, and the three figures a homeowner decides on. */
export function ProposalHero({
  snapshot,
  facts,
  taxName,
  words,
  onHouse3d,
}: {
  snapshot: Snapshot;
  facts: ProposalPageFactsRead;
  taxName: string;
  words: CustomerProposalWords;
  /** Opens the house in 3D; `null` where there is none, or the device cannot draw it. */
  onHouse3d: (() => void) | null;
}) {
  const format = useFormat();
  const { money, savings, fields } = snapshot;
  const house = facts.house?.onCover ? facts.house : null;
  const size = fields.system.capacityKw;
  const years = savings?.paybackYears ?? null;
  return (
    <ProposalPicture
      className="hg-cust-hero"
      shade="cover"
      {...coverPictureOf({ snapshot, facts })}
      {...(house && { wideSrc: house.whole })}
    >
      {house?.googleMap ? (
        <small className="hg-cust-hero-credit" data-start={onHouse3d ? '' : undefined}>
          {words.house.imagery}
        </small>
      ) : null}
      {onHouse3d && (
        <Button
          variant="secondary"
          className="hg-cust-hero-3d"
          icon={<ShellGlyph name="turn" />}
          onClick={onHouse3d}
        >
          {words.house3d.see}
        </Button>
      )}
      <div className="hg-cust-hero-words">
        <span>{words.hello}</span>
        <h1>{words.title(size === null ? null : format.number(size))}</h1>
      </div>
      <dl className="hg-cust-hero-glass">
        <div>
          <dd>{format.moneyPlain(money.figures.payable.value)}</dd>
          <dt>{money.taxes.length === 0 ? words.hero.yourPrice : words.hero.withTax(taxName)}</dt>
          <HeroTier tier={money.figures.payable.tier} />
        </div>
        {savings === null ? null : (
          <div>
            <dd>{format.moneyPlain(savings.figures.monthly.value)}</dd>
            <dt>{words.hero.savedMonth}</dt>
            <HeroTier tier={savings.figures.monthly.tier} />
          </div>
        )}
        {years === null ? null : (
          <div>
            <dd>
              {words.hero.paybackValue(
                format.number(years, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
              )}
            </dd>
            <dt>{words.hero.payback}</dt>
          </div>
        )}
      </dl>
    </ProposalPicture>
  );
}

/** A money figure's tier on the glass, under its label; a duration carries none. */
function HeroTier({ tier }: { tier: Snapshot['money']['figures']['payable']['tier'] }) {
  return (
    <dd className="hg-cust-hero-tier">
      <ProvenanceTier tier={tier} />
    </dd>
  );
}

/** The months, and under them where the sun's energy goes, for the year of a design that says it. */
function YearBlocks({
  generation,
  tier,
  blocks,
}: {
  generation: NonNullable<Snapshot['generation']>;
  tier: ProposalPageFactsRead['generationTier'];
  blocks: BlockWords;
}) {
  const { losses, yearlyKwh } = generation;
  return (
    <>
      <ProposalGenerationBlock
        mode="link"
        generation={generation}
        tier={tier}
        words={blocks.generation}
      />
      {losses && (
        <ProposalLossesBlock
          mode="link"
          losses={losses}
          yearlyKwh={yearlyKwh}
          words={blocks.losses}
        />
      )}
    </>
  );
}

/**
 * The proposal's cards, each drawn by the document's own part in its `link` voice — so a
 * figure, its tier, its source label and its disclosure line are the PDF's, to the word.
 * A card whose fact the version does not hold is left out; nothing prints a placeholder.
 */
export function ProposalCards({
  snapshot,
  categories,
  logoSrc,
  blocks,
  facts,
  words,
  onSunHours,
}: {
  snapshot: Snapshot;
  categories: CustomerPageScreen['categories'];
  logoSrc: string | null;
  blocks: BlockWords;
  facts: ProposalPageFactsRead;
  words: CustomerProposalWords;
  /** Where the sun is moved over the house; `null`: the card opens its own pictures of the hours. */
  onSunHours: (() => void) | null;
}) {
  const { money, savings, generation, emi, fields, deal } = snapshot;
  /* A page the company switched off is left out here as in the document; the price
     and the terms always print. */
  const prints = (page: Snapshot['pages'][number]) => snapshot.pages.includes(page);
  return (
    <>
      <PageCard glass section="price">
        <ProposalPriceBlock mode="link" money={money} words={blocks.price} />
      </PageCard>
      {savings === null || !prints('savings') ? null : (
        <PageCard section="savings">
          <ProposalSavingsBlock
            mode="link"
            savings={savings}
            money={money}
            monthlyBill={deal.monthlyBill}
            words={blocks.savings}
          />
        </PageCard>
      )}
      {generation === null || !prints('generation') ? null : (
        <PageCard section="generation">
          <YearBlocks generation={generation} tier={facts.generationTier} blocks={blocks} />
        </PageCard>
      )}
      {prints('system') ? (
        <PageCard title={words.cards.parts} section="parts">
          {facts.house && (
            <ProposalHouseBlock mode="link" house={facts.house} words={words.house} />
          )}
          <ProposalPartsBlock
            mode="link"
            categories={categories}
            components={fields.components}
            extras={snapshot.design?.extras ?? []}
            words={blocks.parts}
          />
          {facts.house?.googleMap ? (
            <small className="hg-cust-credit">{words.house.imagery}</small>
          ) : null}
        </PageCard>
      ) : null}
      {facts.sun === undefined || !prints('shade') ? null : (
        <PageCard>
          <ProposalSunBlock
            mode="link"
            sun={facts.sun}
            words={words.sun}
            imagery={words.house.imagery}
            onHours={onSunHours}
          />
        </PageCard>
      )}
      <PageCard section="payment">
        <ProposalSplitBlock
          mode="link"
          tranches={fields.payment.tranches}
          amounts={money.tranches}
          words={blocks.split}
        />
      </PageCard>
      {emi === null ? null : (
        <PageCard title={words.cards.emi}>
          <ProposalEmiBlock mode="link" emi={emi} savings={savings} words={blocks.emi} />
        </PageCard>
      )}
      {fields.timeline.length === 0 || !prints('timeline') ? null : (
        <PageCard title={words.cards.timeline} section="timeline">
          <ProposalTimelineBlock mode="link" phases={fields.timeline} words={blocks.timeline} />
        </PageCard>
      )}
      <PageCard title={words.cards.terms} section="terms">
        <ProposalTermsBlock
          mode="link"
          terms={fields.terms}
          {...(logoSrc === null ? {} : { logoSrc })}
          words={blocks.terms}
        />
      </PageCard>
    </>
  );
}
