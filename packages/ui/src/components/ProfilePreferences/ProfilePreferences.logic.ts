import {
  MEASUREMENT_SYSTEMS,
  type MeasurementSystem,
  type NotificationTypeGroup,
  type PushSwitch,
  roleKind,
  UI_LANGUAGES,
  type UiLanguage,
} from '@raylinea/domain';
import { ROLE_KIND_TONE } from '../Chip/Chip.logic';
import type { LoadingBarSize } from '../LoadingBars/LoadingBars.types';
import type { ProfilePreferencesProps, ProfilePreferencesWords } from './ProfilePreferences.types';

/** The web page's own room from which it draws the desktop's cards; below it, the phone's page. */
export const PROFILE_PREFERENCES_WIDE_FROM = 640;

/** The page's shape while the push read is out (`m-loading`): the account, the two controls, push. */
export const PROFILE_PREFERENCES_LOADING: readonly LoadingBarSize[] = [
  'row',
  'row',
  'panel',
  'row',
  'panel',
];

/** A switch's name, and its refusal while its last write was refused. */
export function pushSwitchWords(
  words: ProfilePreferencesWords,
  refused: readonly NotificationTypeGroup[],
  one: PushSwitch,
) {
  return {
    label: words.push.groups[one.group],
    error: refused.includes(one.group) ? words.push.notSaved : undefined,
  };
}

/** The switches the page draws: none until the push read is ready. */
export function pushSwitchesOf(read: ProfilePreferencesProps['read']): readonly PushSwitch[] {
  return read.kind === 'ready' ? read.value : [];
}

/** A role badge's tone is its kind's iris hue, as on Team. */
export function roleBadges(words: ProfilePreferencesWords) {
  return words.roles.badges.map((badge) => ({
    ...badge,
    tone: ROLE_KIND_TONE[roleKind(badge.preset)],
  }));
}

export function unitOptions(words: ProfilePreferencesWords) {
  return MEASUREMENT_SYSTEMS.map((value) => ({ value, label: words.units[value] }));
}

/** A control's value back as the type it was given — the controls speak plain strings. */
export function languageOf(value: string): UiLanguage | null {
  return UI_LANGUAGES.find((language) => language === value) ?? null;
}

export function unitsOf(value: string): MeasurementSystem | null {
  return MEASUREMENT_SYSTEMS.find((system) => system === value) ?? null;
}
