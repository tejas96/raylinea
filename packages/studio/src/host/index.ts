/**
 * What an app around the studio mounts and reads. Its own entry, with no screen in it: a page that
 * draws no design (a sign-in) loads none of the studio's 3D code.
 */

export { keptChange, keptInTab } from './kept-for';
export { LeaveGuardProvider } from './leave-guard';
export { inPhoneWebView, tokenFromPhone } from './phone-host';
export { type StudioHost, StudioHostProvider, type StudioMoves } from './studio-host';
