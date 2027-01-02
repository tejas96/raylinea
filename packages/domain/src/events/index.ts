/** The event spine's vocabulary: what can happen, to what, and how a change is written down. */
export {
  ALL_EVENT_TYPES,
  EVENT_AREAS,
  EVENT_TYPES,
  type EventType,
  eventAreaOf,
  eventLineOf,
  eventTypesOf,
  isEventType,
  LOG_FILE_LINES_MAX,
  PROOF_EVENT_TYPES,
  TIMELINE_PARTS_SHOWN,
  timelineTypesOf,
} from './catalogue';
export {
  changesBetween,
  type EventChanges,
  type EventFacts,
  type PlainValue,
  secretNameIn,
  type ValueChange,
  withoutIdentity,
  withoutMoney,
} from './changes';
export {
  EVENT_ACTIONS,
  type EventAction,
  type EventLine,
  SUBJECT_KINDS,
  type SubjectKind,
} from './line';
