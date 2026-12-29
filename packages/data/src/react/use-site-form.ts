'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  DESIGN_MOUNTS,
  type DesignMount,
  type SiteForm,
  type SiteFormEvent,
  type SiteSeen,
  type StudioSite,
  SUPPLY_PHASES,
  sameSiteSeen,
  siteFormOf,
  siteFormRebased,
  siteFormStep,
  type UtilityDirectory,
} from '@raylinea/domain';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Draft {
  readonly designId: string;
  /** The form as it opened, or as it was last saved: what `changed` is measured against. */
  readonly opened: SiteForm;
  readonly form: SiteForm;
  /** The read `opened` came from, as the server gave it: a save carries it back. */
  readonly seen: SiteSeen;
}

/** The site and the mount exactly as the read gave them. */
export const siteSeenOf = (detail: DesignDetail): SiteSeen => ({
  ...detail.site,
  mount: detail.design.mount,
});

/** The form a read opens. */
const formOf = (detail: DesignDetail): SiteForm =>
  siteFormOf(siteOf(detail.site), mountOf(detail.design.mount), detail.subject.customerName);

/** The site as domain reads it: a supply phase this build does not know is no phase given. */
export function siteOf(site: DesignDetail['site']): StudioSite {
  return {
    ...site,
    supplyPhase: SUPPLY_PHASES.find((phase) => phase === site.supplyPhase) ?? null,
  };
}

/** Where the panels go; a kind a newer server learned opens as a roof, the first of the two. */
export function mountOf(mount: string): DesignMount {
  return DESIGN_MOUNTS.find((known) => known === mount) ?? 'roof';
}

/** The facts a save would write, as one comparable text. */
const factsOf = (form: SiteForm): string =>
  JSON.stringify([
    form.name,
    form.mount,
    form.address,
    form.pin,
    form.area,
    form.utilityOperator,
    form.supplyPhase,
    form.sanctionedLoad,
  ]);

export interface SiteFormHeld {
  /** The form, or `null` until the design's first read opened it. */
  readonly form: SiteForm | null;
  /** The form as it stands NOW, read from the hold itself — before any redraw. */
  now(): SiteForm | null;
  /** One step, as domain decides it; answers the form it left, or `null` with no form open. */
  step(event: SiteFormEvent): SiteForm | null;
  /** The read the form stands on, for the save to carry; `null` with no form open. */
  seen(): SiteSeen | null;
  /**
   * The save landed: what was SENT is what the site holds — a change made since still stands apart
   * — and its answer is the read the next save stands on.
   */
  saved(sent: SiteForm, answer: DesignDetail): void;
  /** Drops what was typed: the form is again as it opened, or as it was last saved. */
  discard(): void;
  /** A fact of the form differs from what the site holds. */
  readonly changed: boolean;
}

/**
 * The Site details form over one design. It opens from the design's first read, and every change is
 * domain's `siteFormStep`. A later read whose site differs — someone else saved it — moves the form
 * onto it, keeping each fact the person changed (domain's `siteFormRebased`): never what they typed.
 */
export function useSiteForm(
  designId: string,
  detail: DesignDetail | undefined,
  directory: UtilityDirectory,
): SiteFormHeld {
  const [draft, setDraft] = useState<Draft | null>(null);
  const latest = useRef(draft);
  useLayoutEffect(() => {
    latest.current = draft;
  }, [draft]);
  useEffect(() => {
    if (detail === undefined) return;
    const seen = siteSeenOf(detail);
    const before = latest.current?.designId === designId ? latest.current : null;
    if (before !== null && sameSiteSeen(before.seen, seen)) return;
    const newer = formOf(detail);
    const form = before === null ? newer : siteFormRebased(before.opened, before.form, newer);
    latest.current = { designId, opened: newer, form, seen };
    setDraft(latest.current);
  }, [detail, designId]);

  const held = (): Draft | null => (latest.current?.designId === designId ? latest.current : null);
  const open = draft?.designId === designId ? draft : null;
  return {
    form: open?.form ?? null,
    now: () => held()?.form ?? null,
    step: (event) => {
      const before = held();
      if (before === null) return null;
      const next = siteFormStep(before.form, event, directory);
      if (next !== before.form) {
        latest.current = { ...before, form: next };
        setDraft(latest.current);
      }
      return next;
    },
    seen: () => held()?.seen ?? null,
    saved: (sent, answer) => {
      const before = held();
      if (before === null) return;
      latest.current = { ...before, opened: sent, seen: siteSeenOf(answer) };
      setDraft(latest.current);
    },
    discard: () => {
      const before = held();
      if (before === null) return;
      latest.current = { ...before, form: before.opened };
      setDraft(latest.current);
    },
    changed: open !== null && factsOf(open.form) !== factsOf(open.opened),
  };
}
