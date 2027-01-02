'use client';
import type { Device } from '@raylinea/contracts';
import { type DeviceName, deviceNameOf, mapRead, type Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import type { AuthRepository } from '../auth/repository';
import { queryKeys } from '../cache/keys';
import { type ActionOptions, useAction } from './action';
import { useRepositories } from './context';
import { readOf } from './read';
import { useEnter, useKnownMe } from './seat';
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
  const enter = useEnter();
  return useAction(async (input: SignIn): Promise<SignInAnswer> => {
    const answer = await auth.signIn(input);
    if (answer.kind === 'deviceLimit') return { ...answer, devices: answer.devices.map(named) };
    enter(answer.me);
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

export function useForgot() {
  const { auth } = useRepositories();
  return useAction(auth.forgot);
}

/** Whether the link of a mail still works, before anybody types a new password. */
export function useResetLink(token: string): Read<boolean> {
  const { auth } = useRepositories();
  const query = useQuery({
    queryKey: ['link', 'reset', token],
    queryFn: () => auth.isResetOpen(token),
  });
  return readOf(query);
}

export function useReset() {
  const { auth } = useRepositories();
  return useAction(auth.reset);
}

export function useChangePassword() {
  const { auth } = useRepositories();
  return useWrite(auth.changePassword);
}

/** The person's own devices, in whatever company, and in none. */
export function useDevices(): Read<readonly NamedDevice[]> {
  const { auth } = useRepositories();
  const personId = useKnownMe()?.person.id;
  const query = useQuery({
    queryKey: queryKeys.own(personId ?? '', 'device'),
    queryFn: ({ signal }) => auth.devices(signal),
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
