'use client';
import type { ChangeSide, PanelCardView, PanelsMoves } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, SegmentedControl, ShellGlyph, Switch, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { panelName } from './panel-name';
import { StudioPanelArt } from './StudioPanelArt';
import { StudioPanelsPlan } from './StudioPanelsPlan';

interface ChangeFacts {
  readonly card: PanelCardView;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords;
}

/** The whole design, as the switch names it: a roof has its own id. */
const EVERY = 'every';
/** A panel's height beside its name, in CSS pixels. */
const ART_PX = 28;

/** Both roofs, or one of them; nothing where the design has one roof alone. */
export function StudioPanelsRoofs({
  card,
  moves,
  words,
  fill = false,
}: ChangeFacts & { readonly fill?: boolean }) {
  const roofs = card.change?.roofs ?? null;
  if (roofs === null) return null;
  return (
    <span className="hg-panels-roofs">
      <SegmentedControl
        value={roofs.on ?? EVERY}
        ariaLabel={words.panel.changeRoofs}
        fill={fill}
        options={[
          { value: EVERY, label: words.panel.everyRoof(roofs.options.length) },
          ...roofs.options.map(({ roof, name }) => ({ value: roof, label: words.sheetRoof(name) })),
        ]}
        onChange={(value) => moves.changeOn(value === EVERY ? null : value)}
      />
    </span>
  );
}

/** The rows a person changed stay (S29): on at the start, and said only where there are some. */
export function StudioPanelsKeep({ card, moves, words, phone }: ChangeFacts & { phone: boolean }) {
  const keeps = card.change?.keeps ?? null;
  if (keeps === null) return null;
  return (
    <Switch checked={keeps.on} onChange={moves.keepRows} label={words.panel.keepRows(phone)} />
  );
}

/** One side of the change: the design from above, its panel, how many and what size. */
function Side({
  side,
  is,
  card,
  words,
}: {
  side: ChangeSide | null;
  is: 'now' | 'next';
} & Omit<ChangeFacts, 'moves'>) {
  const format = useFormat();
  const panel = side?.panel ?? null;
  const name = panel === null ? '' : panelName(format, panel.brand, panel.spec.watt);
  return (
    <figure className="hg-panels-change-side" aria-label={words.panel.changeSide(is, name)}>
      <span className="hg-panels-change-plan">
        <StudioPanelsPlan plan={card.plan} panels={side?.panels ?? []} />
      </span>
      <figcaption className="hg-panels-change-name">
        {panel === null ? (
          <span className="hg-panel-bone" />
        ) : (
          <StudioPanelArt spec={panel.spec} tall={ART_PX} longestMm={panel.spec.lengthMm ?? 0} />
        )}
        <span>
          <b>{name}</b>
          {side === null ? null : (
            <span className="hg-panels-line">
              {words.panel.rowsFigures(side.count, format.number(side.kwp))}
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Change the panel?: now and new, side by side, for every roof or for one; the new
 * panels stand on the roof in glass, and nothing changes before the yes.
 */
export function StudioPanelsChange({
  footRef,
  phone,
  ...facts
}: ChangeFacts & { phone: boolean; footRef: Ref<HTMLElement> | null }) {
  const { card, moves, words } = facts;
  const { change } = card;
  if (change === null) return null;
  const title = words.panel.changeTitle('panel');
  const waits = card.status !== 'laid';
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="change"
      aria-label={title}
    >
      <div className="hg-panels-head">
        <span className="hg-panels-names">
          <span className="hg-panels-title">{waits ? words.panel.placing : title}</span>
        </span>
        <StudioPanelsRoofs {...facts} fill={phone} />
        <IconButton label={words.closeCard} variant="ghost" onClick={moves.keepPanel}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      <div className="hg-panels-change-sides">
        <Side side={change.now} is="now" {...{ card, words }} />
        <ShellGlyph name="arrow-right" size="md" tone="secondary" />
        <Side side={change.next} is="next" {...{ card, words }} />
      </div>
      <div className="hg-panels-foot">
        <span className="hg-panels-line">
          {words.panel.panelBrings(change.mixed, change.fitsOnly).join(' ')}
        </span>
        <span className="hg-panels-acts">
          <Button variant="secondary" size="md" onClick={moves.keepPanel}>
            {words.panel.changeNo}
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={waits || card.count === 0}
            onClick={moves.place}
          >
            {words.panel.changeYes}
          </Button>
        </span>
      </div>
    </section>
  );
}
