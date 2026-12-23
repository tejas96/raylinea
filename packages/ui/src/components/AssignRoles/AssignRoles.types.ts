import type { TranslatedText } from '@raylinea/contracts';
import type { Read, RolePreset } from '@raylinea/domain';
import type { TeamConfirmWords } from '../MemberCard/MemberCard.types';
import type { OverlayStatus } from '../Sheet/Sheet.types';

/**
 * **Assign Roles**: the twelve presets one person may hold, ticked and
 * cleared, with one live sentence above *Save roles* saying what the ticks give them. It opens in
 * `EditorSurface` — the sheet at 375, the side panel at 1536 — over the Team page. The decisions
 * are `@raylinea/domain`'s and every word is the caller's (`@raylinea/i18n`'s).
 */
export interface AssignRolesProps {
  open: boolean;
  onClose: () => void;
  /**
   * A save that takes presets away, asking first (`m-confirm`, `d-confirm`): the confirm stands
   * over the editor, which Escape, the backdrop, the drag and Back leave alone until it is answered.
   * Null while none asks.
   */
  removal?: AssignRolesRemoval | null;
  /** The person, as the tapped row carries them; `phone` is already formatted for the market. */
  person: { readonly name: string; readonly status: OverlayStatus; readonly phone: string };
  words: AssignRolesWordsProp;
  /**
   * The twelve presets in F2's order, each with its words and, when it cannot be cleared, why —
   * read with the Team list. Until they are, the rows' own skeleton draws under the head the
   * tapped row carried, with no grant card and no Save (`m-loading`, `d-loading`).
   */
  read: Read<readonly AssignRolesRow[]>;
  /** Every preset ticked now. */
  picked: readonly RolePreset[];
  /** The whole new set, once one preset is ticked or cleared. */
  onPick: (picked: readonly RolePreset[]) => void;
  /** The grant line: `grantLine(picked).speakers`, and their sentence in parts. */
  grant: AssignRolesGrant;
  /** Why *Save roles* is off — nothing changed, or nothing ticked — or null when it may run. */
  saveOffReason: TranslatedText | null;
  saving: boolean;
  onSave: () => void;
  /**
   * The round *Roles reference* button at the right of *Presets*: the screen steps
   * the editor aside, keeping the ticks, and opens the reference.
   */
  onReference: () => void;
  /** Why the last save did not land, over the grant card (`m-error`); null when it did. */
  refusal?: AssignRolesRefusalProp | null;
}

export interface AssignRolesRefusalProp {
  /** Null when no one can say the save failed — it may have landed. */
  readonly title: TranslatedText | null;
  readonly body: TranslatedText;
}

export interface AssignRolesRow {
  readonly value: RolePreset;
  readonly title: TranslatedText;
  readonly description: TranslatedText;
  /** The row is held and cannot be cleared — the reason, on its own line under the description. */
  readonly lockReason: TranslatedText | null;
}

export interface AssignRolesGrant {
  readonly speakers: readonly RolePreset[];
  /** The sentence; a `strong` part is a capability, set in bold. */
  readonly parts: readonly { readonly text: string; readonly strong: boolean }[];
}

export interface AssignRolesWordsProp {
  readonly overline: TranslatedText;
  /** The list's heading, in the head, and the group's spoken name. */
  readonly presets: TranslatedText;
  /** The round button's name, *Roles reference*. */
  readonly reference: TranslatedText;
  /** *Every change is recorded under your name — roles before and after.* */
  readonly recorded: TranslatedText;
  /** The grant card's overline and its region's name. */
  readonly gives: TranslatedText;
  readonly save: TranslatedText;
  readonly close: TranslatedText;
  /** The skeleton's spoken name — *Loading Vikram's presets*. */
  readonly loading: TranslatedText;
}

/** The removal's confirm: its words, *Remove role* and *Cancel*. */
export interface AssignRolesRemoval {
  words: TeamConfirmWords;
  onGo: () => void;
  onLeave: () => void;
}
