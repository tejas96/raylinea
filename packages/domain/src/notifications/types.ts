/**
 * What the product can tell someone. It GROWS with the slice that raises the notice (Law 9). A
 * readonly tuple, so contracts derives its `z.enum` and the migration mirrors the pgEnum from this
 * one list.
 */
export const NOTIFICATION_TYPES = [
  'join_requested',
  'invite_declined',
  'reinvite_requested',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/**
 * Which read state the centre lists: everything, or only what is still unread. Read
 * state moves one way, so there is no "read only" view to offer — a read item is
 * simply one the reader has already seen.
 */
export const NOTIFICATION_READ_FILTERS = ['all', 'unread'] as const;
