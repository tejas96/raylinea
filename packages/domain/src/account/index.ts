/** One person's login: how it is named, its password, and how long links and sessions live. */
export { type DeviceName, deviceNameOf } from './device';
export { emailOf, type Login, loginOf } from './login';
export { mailMeant } from './mail-slips';
export {
  DELETION_WAIT_MS,
  INVITE_LINK_LIFE_MS,
  LOOKS,
  type Look,
  MENU_LOOKS,
  type MenuLook,
  PASSWORD_MAX,
  PASSWORD_MIN,
  PERSON_NAME_MAX,
  RESET_LINK_LIFE_MS,
  SESSION_LIFE_MS,
  SESSION_MARK_EVERY_MS,
  TRIES_BY_ACCOUNT,
  TRIES_BY_ADDRESS,
  TRY_WINDOW_MS,
  waitAfterTries,
} from './rules';
