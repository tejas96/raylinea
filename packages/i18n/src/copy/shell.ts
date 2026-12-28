/**
 * Every word the shell shows, authored once (Law 11)
 * in three languages. The export's frames are the source; where they name a person
 * the shell cannot read yet (the manager) or a control with nothing behind it ("Contact your
 * admin"), the words differ. Values in braces are the screen's to fill.
 */
export const SHELL = {
  signOut: /*i18n*/ { id: 'Sign out' },

  keepsFailing: /*i18n*/ {
    id: 'Try again. If it keeps failing, tell your admin what you were doing.',
  },

  /** An overlay's close button: a name a screen reader speaks, never drawn. */
  close: /*i18n*/ { id: 'Close' },

  accessRemoved: /*i18n*/ { id: 'Your access was removed' },
  nothingLost: /*i18n*/ {
    id: 'Nothing you captured on this device is lost. Ask your admin to restore your access, or sign in with another account.',
  },
  signInWithAnother: /*i18n*/ { id: 'Sign in with another account' },

  comingLater: /*i18n*/ { id: 'This screen arrives in a later update.' },

  notFound: /*i18n*/ { id: 'This page does not exist' },
  goToSignIn: /*i18n*/ { id: 'Go to sign in' },
  goToHome: /*i18n*/ { id: 'Go to home' },
} as const;
