'use client';
import type { WalksOffersView } from '@raylinea/data/react';
import { Button, Checkbox, IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import { StudioSteelWalkBars } from './StudioSteelWalkBars';
import { StudioSteelWalkOne } from './StudioSteelWalkOne';
import { GroupRow, ListedRows, OfferRow, UseAsk } from './StudioSteelWalkRows';
import type { WalksFacts } from './walks-facts';

/**
 * The walkways at the foot of the Structure step (`T-M05-005`): the paths offered (`K01`, `K03`,
 * `K04`, `E26`), from More with the walkways already laid listed first, each opening its own sheet; one
 * walkway's choices (`K02`), drawing one, and its ends and corners (`K07`). An offer has ×, which means
 * *not now*; a sheet that changes the steel has *Undo* and *Done*.
 */

export function StudioSteelWalks(facts: WalksFacts) {
  const { walks } = facts;
  const open = walks.open;
  if (open === null) return null;
  if (open.kind === 'one' && walks.one !== null)
    return <StudioSteelWalkOne {...facts} one={walks.one} />;
  if (
    (open.kind === 'draw' || open.kind === 'shape') &&
    (walks.drawing !== null || walks.shape !== null)
  )
    return <StudioSteelWalkBars {...facts} />;
  if (walks.offers !== null) return <OffersSheet {...facts} offers={walks.offers} />;
  if (open.kind === 'offers' && walks.waiting !== null)
    return <WaitingSheet {...facts} waiting={walks.waiting} />;
  return null;
}

/**
 * The offers sheet while its list is not in: rows that wait, or that it could not be worked out, with
 * *Try again*. The sheet stands from the first frame, so More's tap is answered at once.
 */
function WaitingSheet({
  waiting,
  ...facts
}: WalksFacts & { waiting: NonNullable<WalksFacts['walks']['waiting']> }) {
  const { walks, words, footRef } = facts;
  const own = words.steel.walks;
  const title = own.title('floor', false);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-walks-sheet"
      data-part="steel-walks"
      aria-label={title}
      aria-busy={waiting === 'asking'}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={walks.moves.close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        {waiting === 'asking' ? (
          <ul className="hg-walks-offers" aria-label={own.asking}>
            {WAITING_ROWS.map((row) => (
              <li key={row} className="hg-walks-waiting hg-skeleton" />
            ))}
          </ul>
        ) : (
          <div className="hg-walks-failed" role="alert">
            <span className="hg-panels-line">{own.failed}</span>
            <Button variant="secondary" size="md" onClick={waiting.failed}>
              {words.tryAgain}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
const WAITING_ROWS = [0, 1, 2] as const;

function OffersSheet({ offers, ...facts }: WalksFacts & { offers: WalksOffersView }) {
  const { walks, words, footRef } = facts;
  const own = words.steel.walks;
  const format = useFormat();
  const title = own.title(offers.look, offers.walks.length > 0);
  const reach = format.steelLength(offers.reachM, facts.units);
  const raised = offers.raised;
  const note = own.note(offers.look, offers.reach, reach);
  const warn = offers.look === 'sheet' || offers.look === 'tiles' || offers.look === 'fragile';
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-walks-sheet"
      data-part="steel-walks"
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            {offers.none ? null : (
              <span className="hg-panels-line">{own.paths(offers.found, offers.wayIn)}</span>
            )}
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={walks.moves.close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-walks-scroll">
          {offers.failed === null ? null : (
            <div className="hg-walks-failed" role="alert">
              <span className="hg-panels-line">{own.failedAgain}</span>
              <Button variant="secondary" size="md" onClick={offers.failed}>
                {words.tryAgain}
              </Button>
            </div>
          )}
          <ListedRows walks={offers.walks} facts={facts} />
          <UseAsk offers={offers} facts={facts} />
          {offers.none ? <p className="hg-panels-line">{own.none}</p> : null}
          <ul className="hg-walks-offers">
            {offers.lines.map((line) =>
              line.kind === 'one' ? (
                <OfferRow key={line.offer.key} offer={line.offer} facts={facts} />
              ) : (
                <GroupRow
                  key={line.group.group}
                  group={line.group}
                  most={offers.most}
                  facts={facts}
                />
              ),
            )}
            {raised === null ? null : (
              <>
                <li className="hg-walks-offer">
                  <ShellGlyph name="rail" size="md" tone="current" />
                  <span className="hg-walks-offer-said">
                    <b>{own.rails}</b>
                    <span className="hg-panels-line">{own.railsWhat}</span>
                  </span>
                  <Checkbox
                    checked={raised.rails}
                    ariaLabel={own.rails}
                    onChange={walks.moves.raisedRails}
                  />
                </li>
                <li className="hg-walks-offer">
                  <ShellGlyph name="steps" size="md" tone="current" />
                  <span className="hg-walks-offer-said">
                    <b>{own.up(raised.up === 'stairs')}</b>
                    <span className="hg-panels-line">{own.upWhy(raised.up === 'stairs')}</span>
                  </span>
                  <Checkbox
                    checked={raised.up === 'stairs'}
                    ariaLabel={own.up(true)}
                    onChange={(stairs) => walks.moves.raisedUp(stairs ? 'stairs' : 'ladder')}
                  />
                </li>
              </>
            )}
          </ul>
          {note === null ? null : (
            <p className="hg-walks-note" data-warn={warn}>
              {warn ? <ShellGlyph name="alert-triangle" size="sm" tone="current" /> : null}
              <span>{note}</span>
            </p>
          )}
          {offers.noRule ? <p className="hg-walks-note">{own.noRule}</p> : null}
        </div>
        <div className="hg-panels-foot">
          {offers.first ? (
            <Button variant="ghost" size="md" onClick={walks.moves.notNow}>
              {own.notNow}
            </Button>
          ) : (
            <Button variant="ghost" size="md" disabled={offers.full} onClick={walks.moves.draw}>
              {own.draw}
            </Button>
          )}
          <span className="hg-panels-acts">
            {/* With nothing left to add, the walkways laid stand listed: Done closes the list. */}
            {offers.ticked === 0 && offers.walks.length > 0 ? (
              <Button variant="primary" size="md" onClick={walks.moves.close}>
                {words.steel.done}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                // A list of a moment before waits for the newer one, or for *Try again* above it.
                disabled={offers.ticked === 0 || offers.refreshing || offers.failed !== null}
                aria-busy={offers.refreshing}
                onClick={walks.moves.addTicked}
              >
                {own.add(offers.ticked, offers.look)}
              </Button>
            )}
          </span>
        </div>
      </div>
    </section>
  );
}
