'use client';
import type {
  WalkListed,
  WalkOfferGroupView,
  WalkOfferView,
  WalksOffersView,
} from '@raylinea/data/react';
import type { WalkKindName } from '@raylinea/domain';
import {
  Button,
  Checkbox,
  Chip,
  Pressable,
  ShellGlyph,
  useFormat,
  useLoadMore,
} from '@raylinea/ui';
import { useState } from 'react';
import { useFaultSaid } from './StudioSteelWalkChoices';
import type { WalksFacts } from './walks-facts';

/**
 * The rows of the walkways' list: how often people clean, asked once; each path
 * offered with its tick, the free paths and on a big site each kind's paths as one line; the walkways
 * laid, each opening its own sheet, laid out a page at a time as the list scrolls.
 */

/** "How often do people clean, and for how long?", asked once: two short rows of answers. */
export function UseAsk({ offers, facts }: { offers: WalksOffersView; facts: WalksFacts }) {
  const own = facts.words.steel.walks.use;
  const [days, setDays] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const told = offers.use;
  if (told !== null && !asking)
    return (
      <p className="hg-walks-use-told">
        <span>{own.told(told.days, told.hours)}</span>
        <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>
          {own.change}
        </Button>
      </p>
    );
  return (
    <fieldset className="hg-walks-use">
      <legend className="hg-walks-use-ask">{own.ask}</legend>
      <span className="hg-walks-chips">
        {own.days.map((one) => (
          <Chip key={one.days} active={days === one.days} onClick={() => setDays(one.days)}>
            {one.label}
          </Chip>
        ))}
      </span>
      {days === null ? null : (
        <span className="hg-walks-chips">
          {own.hours.map((one) => (
            <Chip
              key={one.hours}
              onClick={() => {
                facts.walks.moves.setUse({ days, hours: one.hours });
                setAsking(false);
                setDays(null);
              }}
            >
              {one.label}
            </Chip>
          ))}
        </span>
      )}
    </fieldset>
  );
}

/** One path offered: where it runs and how long, what it is, and its tick. */
export function OfferRow({ offer, facts }: { offer: WalkOfferView; facts: WalksFacts }) {
  const format = useFormat();
  const own = facts.words.steel.walks;
  const length = format.steelLength(offer.lengthM, facts.units);
  const raised = offer.heightM !== null;
  const title = own.offerTitle(
    {
      why: offer.why,
      rows: offer.rows,
      raised,
      ridge: offer.ridge,
      door: offer.door,
    },
    length,
  );
  const metres = (value: number) => format.steelLength(value, facts.units);
  const what = (() => {
    if (offer.wayIn !== null) return own.wayIn(metres(offer.wayIn.widthM), offer.wayIn.source);
    if (offer.brings > 0 && raised && offer.why !== 'front') return own.brings(offer.brings);
    return own.what(offer.kind, {
      made: own.made(offer.made),
      width: metres(offer.widthM),
      height: metres(offer.heightM ?? 0),
    });
  })();
  return (
    <li className="hg-walks-offer">
      <ShellGlyph name="walkway" size="md" tone="current" />
      <span className="hg-walks-offer-said">
        <b>{title}</b>
        <span className="hg-panels-line">{what}</span>
        {offer.noStairs ? <span className="hg-panels-line">{own.noStairs}</span> : null}
      </span>
      <Checkbox
        checked={offer.ticked}
        ariaLabel={title}
        onChange={() => facts.walks.moves.tick(offer.key)}
      />
    </li>
  );
}

/**
 * Paths said together, with one tick: the free paths, which build nothing and are drawn on the roof;
 * on a big site the walkways of one kind. Those the design has no room for are counted, and why.
 */
export function GroupRow({
  group,
  most,
  facts,
}: {
  group: WalkOfferGroupView;
  most: number;
  facts: WalksFacts;
}) {
  const format = useFormat();
  const own = facts.words.steel.walks;
  const metres = (value: number) => format.steelLength(value, facts.units);
  const count = group.keys.length + group.out;
  const free = group.group === 'free';
  const title = free
    ? own.freeGroup(count, group.between)
    : own.kindGroup(own.kind(group.group as WalkKindName), count);
  const first = group.first;
  const what = free
    ? own.freeWhat(group.narrowM === null ? null : metres(group.narrowM))
    : first === null
      ? null
      : own.what(first.kind, {
          made: own.made(first.made),
          width: metres(first.widthM),
          height: metres(first.heightM ?? 0),
        });
  return (
    <li className="hg-walks-offer">
      <ShellGlyph name="walkway" size="md" tone="current" />
      <span className="hg-walks-offer-said">
        <b>{title}</b>
        {what === null ? null : <span className="hg-panels-line">{what}</span>}
        {group.noStairs > 0 ? (
          <span className="hg-panels-line">{own.noStairsAt(group.noStairs)}</span>
        ) : null}
        {group.out > 0 ? (
          <span className="hg-panels-line">{own.leftOut(group.out, most)}</span>
        ) : null}
      </span>
      {group.keys.length === 0 ? null : (
        <Checkbox
          checked={group.ticked}
          ariaLabel={title}
          onChange={(ticked) => facts.walks.moves.tickAll(group.keys, ticked)}
        />
      )}
    </li>
  );
}

/** A walkway the design has: its number, where it runs and what is wrong with it first; a press opens its own sheet (`K02`). */
function ListedRow({ walk, facts }: { walk: WalkListed; facts: WalksFacts }) {
  const own = facts.words.steel.walks;
  const said = useFaultSaid(facts);
  const title = own.one.title(walk.number);
  const [fault, ...more] = walk.faults;
  return (
    <li className="hg-walks-offer">
      <Pressable
        className="hg-walks-listed"
        accessibilityLabel={fault === undefined ? title : `${title}, ${said(fault)}`}
        onPress={() => facts.walks.moves.pick(walk.id)}
      >
        <ShellGlyph name="walkway" size="md" tone="current" />
        <span className="hg-walks-offer-said">
          <b>{title}</b>
          <span className="hg-panels-line">{own.one.where(walk.said, walk.where)}</span>
          {fault === undefined ? null : (
            <span className="hg-walks-fault">
              <ShellGlyph name="alert-triangle" size="sm" tone="current" />
              <span>{said(fault)}</span>
              {more.length === 0 ? null : <b>+{more.length}</b>}
            </span>
          )}
        </span>
        <ShellGlyph name="chevron-right" size="md" tone="current" />
      </Pressable>
    </li>
  );
}

/** The walkways laid, as many as fill the sheet first and more as it scrolls: a big site has many. */
export function ListedRows({ walks, facts }: { walks: readonly WalkListed[]; facts: WalksFacts }) {
  const [shown, setShown] = useState(LISTED_PAGE);
  const more = walks.length > shown;
  const foot = useLoadMore<HTMLLIElement>(more, () => setShown((now) => now + LISTED_PAGE));
  if (walks.length === 0) return null;
  return (
    <ul className="hg-walks-offers">
      {walks.slice(0, shown).map((walk) => (
        <ListedRow key={walk.id} walk={walk} facts={facts} />
      ))}
      {more ? <li ref={foot} className="hg-walks-more" aria-hidden="true" /> : null}
    </ul>
  );
}
/** The rows a sheet of walkways lays out at a time. */
const LISTED_PAGE = 24;
