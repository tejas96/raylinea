import type { EventLine } from './line';

/** Sign-in, the company itself, its people, its roles and its files. */
export const COMPANY_EVENTS = {
  'auth.signedIn': { action: 'signIn', subject: 'member' },
  'auth.signedOut': { action: 'signIn', subject: 'member' },
  'auth.signedOutEverywhere': { action: 'signIn', subject: 'member' },
  'auth.deviceSignedOut': { action: 'signIn', subject: 'member' },
  'auth.passwordChanged': { action: 'update', subject: 'member' },
  'auth.passwordReset': { action: 'update', subject: 'member' },
  'auth.actingStarted': { action: 'signIn', subject: 'member' },
  'auth.actingStopped': { action: 'signIn', subject: 'member' },
  'auth.lookedAs': { action: 'signIn', subject: 'member' },
  'auth.refused': { action: 'refuse', subject: 'member' },

  'company.created': { action: 'create', subject: 'company' },
  'company.changed': { action: 'update', subject: 'company' },
  'company.marketChanged': { action: 'update', subject: 'company' },
  'company.numbersChanged': { action: 'update', subject: 'company' },
  'company.downloadAsked': { action: 'export', subject: 'company' },
  'company.downloadReady': { action: 'export', subject: 'company' },
  'company.deletionAsked': { action: 'delete', subject: 'company' },
  'company.deletionCancelled': { action: 'update', subject: 'company' },

  'team.invited': { action: 'create', subject: 'invitation' },
  'team.inviteRenewed': { action: 'update', subject: 'invitation' },
  'team.inviteRevoked': { action: 'delete', subject: 'invitation' },
  'team.inviteExpired': { action: 'other', subject: 'invitation' },
  'team.joined': { action: 'create', subject: 'member' },
  'team.roleGiven': { action: 'update', subject: 'member' },
  'team.switchedOff': { action: 'update', subject: 'member' },
  'team.switchedOn': { action: 'update', subject: 'member' },
  'team.resetLinkMade': { action: 'other', subject: 'member' },
  'team.passwordSet': { action: 'update', subject: 'member' },
  'team.signedOut': { action: 'signIn', subject: 'member' },
  'team.ownerChanged': { action: 'update', subject: 'member' },
  'team.detailsChanged': { action: 'update', subject: 'member' },

  'role.created': { action: 'create', subject: 'role' },
  'role.changed': { action: 'update', subject: 'role' },
  'role.reset': { action: 'update', subject: 'role' },
  'role.deleted': { action: 'delete', subject: 'role' },

  'file.added': { action: 'create', subject: 'file' },
  'log.exported': { action: 'export', subject: 'company' },
  'log.cleared': { action: 'delete', subject: 'company' },
} as const satisfies Readonly<Record<string, EventLine>>;
