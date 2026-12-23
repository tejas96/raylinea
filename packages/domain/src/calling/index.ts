/**
 * `pack.calling-rules` and the rules that read it: whether a market may dial
 * outbound at all, what a tenant may narrow a floor to, and when a scheduled message goes. The
 * India instance is `IN_CALLING_RULES`.
 *
 * The compliance gate itself is sales' and is not here. This package supplies what it enforces.
 */
export type { BillingNoticeText, BillingNoticeTexts } from './billing-notice-texts';
export { IN_BILLING_NOTICE_TEXTS } from './billing-notice-texts';
export type { ClockTime } from './clock-time';
export { CLOCK_TIME_PATTERN, clockTime, clockTimeHhmm, clockTimeOfMinutes } from './clock-time';
export type {
  CallerLineSeries,
  CallingRulesPack,
  CallingWindow,
  Floor,
  MessagingRuleset,
  MessagingWindow,
  NoVoiceRuleset,
  PlatformMessageKind,
  RulesetItem,
  SenderRegistration,
  TenantDefault,
  TrafficClass,
  VoiceRuleset,
} from './pack';
export {
  callingWindow,
  floor,
  IN_CALLING_RULES,
  NO_WINDOW,
  PLATFORM_MESSAGE_KINDS,
  TRAFFIC_CLASSES,
  tenantDefault,
} from './pack';
export { billingNoticeMessage, platformMessage } from './platform-message';
export { isCallerLineAllowed } from './routing';
export { isOutboundVoiceAvailable } from './voice';
export type { LawfulSendTime } from './window';
export { isWithinFloor, lawfulSendTime, windowInForce } from './window';
