import type { BrandingSettings, Letterhead } from '../commerce/effective-settings';
import { isHexColour, normaliseHexColour } from '../format/hex-colour';
import { sameContent } from '../format/same-content';
import { type SettingsLastSave, type SettingsStanding, standingOf } from '../tenancy/settings-page';

/**
 * The Branding page's one draft, which both screens render: the saved set
 * opens as text the fields hold, every edit changes the draft alone, and *Save branding* sends the
 * write this module builds. The letterhead is tenant content in the per-language class; the
 * page edits the English slot every language falls back to, and keeps any other language stored.
 */

/** The longest a letterhead's parts may be — the wire's own bounds (`contracts/document-templates.ts`). */
export const LETTERHEAD_LIMITS = { tagline: 120, line: 200, lines: 6 } as const;

/** What the page reads: the branding as stored, and the profile's logo (`D237`). */
export interface BrandingSaved extends BrandingSettings {
  readonly logoFileId: string | null;
}

/** The fields as the person holds them. `brandColour` null is the platform's colour, untouched. */
export interface BrandingDraft {
  readonly brandColour: string | null;
  readonly tagline: string;
  /** The *Lines under your address* field: one line per line of text. */
  readonly lines: string;
  readonly footerNote: string;
  readonly logoFileId: string | null;
}

export type BrandingEdit =
  | { readonly kind: 'colour'; readonly value: string }
  | { readonly kind: 'tagline'; readonly value: string }
  | { readonly kind: 'lines'; readonly value: string }
  | { readonly kind: 'footerNote'; readonly value: string }
  | { readonly kind: 'logoRemoved' }
  | { readonly kind: 'logoStored'; readonly fileId: string };

/** Why a letterhead field cannot be saved as it stands; the field shows it before any save. */
export type LetterheadRefusal = 'too-many-lines' | 'too-long';

export interface BrandingDraftWrite extends BrandingSettings {
  /** Present only when the draft moved the logo: absent keeps the stored one. */
  readonly logoFileId?: string | null;
}

export function brandingDraftOf(saved: BrandingSaved): BrandingDraft {
  return {
    brandColour: saved.brandColour,
    tagline: saved.letterhead?.tagline ?? '',
    lines: (saved.letterhead?.lines ?? []).join('\n'),
    footerNote: saved.letterhead?.footerNote ?? '',
    logoFileId: saved.logoFileId,
  };
}

export function brandingEdit(draft: BrandingDraft, edit: BrandingEdit): BrandingDraft {
  switch (edit.kind) {
    case 'colour':
      return { ...draft, brandColour: edit.value };
    case 'tagline':
      return { ...draft, tagline: edit.value };
    case 'lines':
      return { ...draft, lines: edit.value };
    case 'footerNote':
      return { ...draft, footerNote: edit.value };
    case 'logoRemoved':
      return { ...draft, logoFileId: null };
    case 'logoStored':
      return { ...draft, logoFileId: edit.fileId };
  }
}

/** The field's text as the lines it prints: each trimmed, blank ones dropped. */
export function letterheadLinesOf(text: string): readonly string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/** The lines field's refusal, or null when it can be saved. */
export function letterheadLinesRefusal(text: string): LetterheadRefusal | null {
  const lines = letterheadLinesOf(text);
  if (lines.length > LETTERHEAD_LIMITS.lines) return 'too-many-lines';
  return lines.some((line) => line.length > LETTERHEAD_LIMITS.line) ? 'too-long' : null;
}

/** A one-line field's refusal (*Tagline*, *Note along the foot*), or null. */
export function letterheadFieldRefusal(
  field: 'tagline' | 'footerNote',
  text: string,
): LetterheadRefusal | null {
  const limit = field === 'tagline' ? LETTERHEAD_LIMITS.tagline : LETTERHEAD_LIMITS.line;
  return text.trim().length > limit ? 'too-long' : null;
}

/** The draft can be sent: a colour the derivation reads, and every letterhead field within its bounds. */
export function brandingSendable(draft: BrandingDraft): boolean {
  return (
    (draft.brandColour === null || isHexColour(draft.brandColour)) &&
    letterheadLinesRefusal(draft.lines) === null &&
    letterheadFieldRefusal('tagline', draft.tagline) === null &&
    letterheadFieldRefusal('footerNote', draft.footerNote) === null
  );
}

/** A one-line field as saved: trimmed, and an empty one clears it. */
function fieldOf(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : trimmed;
}

function letterheadOf(saved: BrandingSaved, draft: BrandingDraft): Letterhead | null {
  const stored = saved.letterhead;
  const letterhead: Letterhead = {
    tagline: fieldOf(draft.tagline),
    lines: letterheadLinesOf(draft.lines),
    footerNote: fieldOf(draft.footerNote),
  };
  const empty =
    letterhead.tagline === null && letterhead.lines.length === 0 && letterhead.footerNote === null;
  return empty && stored === null ? null : letterhead;
}

/** The one write *Save branding* sends. */
export function brandingWriteOf(saved: BrandingSaved, draft: BrandingDraft): BrandingDraftWrite {
  const brandColour =
    draft.brandColour === null || !isHexColour(draft.brandColour)
      ? saved.brandColour
      : normaliseHexColour(draft.brandColour);
  const write = { brandColour, letterhead: letterheadOf(saved, draft) };
  return draft.logoFileId === saved.logoFileId ? write : { ...write, logoFileId: draft.logoFileId };
}

/** The draft differs from what is saved — what raises the act bar and asks before leaving. */
export function brandingChanged(saved: BrandingSaved, draft: BrandingDraft): boolean {
  const write = brandingWriteOf(saved, draft);
  if ('logoFileId' in write) return true;
  return (
    write.brandColour !== saved.brandColour || !sameContent(write.letterhead, saved.letterhead)
  );
}

/**
 * The standing line's state: who and when once a save is known; an api that does not say (`changed`
 * absent) reads by what is held, so a company with a colour, a letterhead or a logo is never told
 * nothing is set.
 */
export function brandingStanding(
  saved: BrandingSaved,
  changed: SettingsLastSave | null | undefined,
): SettingsStanding {
  const known = standingOf(changed);
  if (known !== null) return known;
  /* `null` is an api that keeps the last save and has none: only a logo from the profile's door is held. */
  const holdsSomething =
    changed === null
      ? saved.logoFileId !== null
      : saved.brandColour !== null || saved.letterhead !== null || saved.logoFileId !== null;
  return holdsSomething ? { kind: 'saved-unknown' } : { kind: 'never-set' };
}
