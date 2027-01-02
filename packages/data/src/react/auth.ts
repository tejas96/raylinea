'use client';
import type { Device, SignInHelp } from '@raylinea/contracts';
import { type DeviceName, deviceNameOf, mailMeant, mapRead, type Read } from '@raylinea/domain';
import type { AuthRepository } from '../auth/repository';
import { ownReads, pageReads } from '../cache/keys';
import { type ActionOptions, useAction } from './action';
import { useRepositories, useWindowSeat } from './context';
import { useRead } from './first-read';
import { isLinkOver } from './link';
import { keptUnder, readOf } from './read';
import { useKnownMe } from './seat';
import { useEntry, useWrite } from './write';

/** A device with the names a person knows it by. */
export type NamedDevice = Device & DeviceName;

export const named = (device: Device): NamedDevice => ({
  ...device,
  ...deviceNameOf(device.device),
});

type SignIn = Parameters<AuthRepository['signIn']>[0];
type Entered = Extract<Awaited<ReturnType<AuthRepository['signIn']>>, { kind: 'signedIn' }>;
type SignInAnswer =
  | Entered
  | { readonly kind: 'deviceLimit'; readonly devices: readonly NamedDevice[] };

export function useSignUp() {
  const { auth } = useRepositories();
  return useEntry(auth.signUp);
}

/** Signs in, or answers with the devices to choose from when the company allows no more. */
export function useSignIn(options?: ActionOptions<SignIn, SignInAnswer>) {
  const { auth } = useRepositories();
  const { arrive, waitingCompany } = useWindowSeat();
  return useAction(async (input: SignIn): Promise<SignInAnswer> => {
    const answer = await auth.signIn(input);
    if (answer.kind === 'deviceLimit') return { ...answer, devices: answer.devices.map(named) };
    const { me } = answer;
    const back = waitingCompany(me);
    // When this fails they are in the other company, and the window says so.
    arrive(back === null ? me : await auth.switchCompany(back).catch(() => me));
    return answer;
  }, options);
}

export function useSignOut() {
  const { auth } = useRepositories();
  return useEntry(async ({ everywhere }: { readonly everywhere: boolean }) => {
    await (everywhere ? auth.signOutEverywhere() : auth.signOut());
    return null;
  });
}

export function useSwitchCompany() {
  const { auth } = useRepositories();
  return useEntry(auth.switchCompany);
}

/** What this installation can do for who cannot sign in: whether a mail goes out, and where to write. */
export function useSignInHelp(): Read<SignInHelp> {
  const { auth } = useRepositories();
  return readOf(useRead(keptUnder(pageReads.signInHelp(), auth.help)));
}

/** The address that was most likely meant by one with a slip of the finger in it, or `null`. */
export function useMailMeant(): (typed: string) => string | null {
  return mailMeant;
}

export function useForgot() {
  const { auth } = useRepositories();
  return useAction(auth.forgot);
}

/** Whether the link of a mail still works, before anybody types a new password. */
export function useResetLink(token: string): Read<boolean> {
  const { auth } = useRepositories();
  const query = useRead(
    keptUnder(pageReads.resetLink(token), async () => {
      try {
        return await auth.isResetOpen(token);
      } catch (error) {
        if (isLinkOver(error)) return false;
        throw error;
      }
    }),
  );
  return readOf(query);
}

/** A new password ends every session of its person, also the one of this browser. */
export function useReset() {
  const { auth } = useRepositories();
  return useEntry(auth.reset);
}

/** The same by the code that an owner kept. */
export function useRecover() {
  const { auth } = useRepositories();
  return useEntry(auth.recover);
}

export function useChangePassword() {
  const { auth } = useRepositories();
  return useWrite(auth.changePassword);
}

/** The person's own devices, in whatever company, and in none. */
export function useDevices(): Read<readonly NamedDevice[]> {
  const { auth } = useRepositories();
  const personId = useKnownMe()?.person.id;
  const query = useRead({
    ...keptUnder(ownReads.ownDevices(personId ?? ''), auth.devices),
    enabled: personId !== undefined,
  });
  return mapRead(readOf(query), (devices) => devices.map(named));
}

export function useSignOutDevice() {
  const { auth } = useRepositories();
  return useWrite(auth.signOutDevice, { key: (id) => id });
}

export function useActAs() {
  const { auth } = useRepositories();
  return useEntry(auth.actAs);
}

/** The app as a teammate or a role sees it. Nothing is written while it lasts; `useStopActing` ends it. */
export function useLookAs() {
  const { auth } = useRepositories();
  return useEntry(auth.lookAs);
}

export function useStopActing() {
  const { auth } = useRepositories();
  return useEntry((_: undefined) => auth.stopActing());
}
