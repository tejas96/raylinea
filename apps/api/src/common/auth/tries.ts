import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  SENDS_BY_LINK,
  TRIES_BY_ACCOUNT,
  TRIES_BY_ADDRESS,
  TRY_WINDOW_MS,
  waitAfterTries,
} from '@raylinea/domain';
import { ContractException } from '../errors/contract-exception';
import { hashSecret } from './secrets';
import { TriesAdminRepository } from './tries.admin.repository';

const SECOND_MS = 1_000;

export interface Try {
  /** What is tried: counted apart from every other act. */
  readonly act: 'signIn' | 'signUp' | 'forgot' | 'recover' | 'password' | 'support' | 'paper';
  /** The login or the person it is about. */
  readonly account: string;
  readonly address: string | null;
}

/** The limit on guesses at the door, by account and by address. */
@Injectable()
export class TryLimit {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(TriesAdminRepository) private readonly tries: TriesAdminRepository) {}

  /** Counts this try in, or refuses with the time to wait when there were too many: known account or not. */
  async take({ act, account, address }: Try): Promise<void> {
    const now = Date.now();
    const limits =
      act === 'paper'
        ? { account: SENDS_BY_LINK, address: SENDS_BY_LINK }
        : { account: TRIES_BY_ACCOUNT, address: TRIES_BY_ADDRESS };
    const [byAccount, byAddress] = await this.tries.take(
      { act, accountHash: hashSecret(account), addressHash: hashSecret(address ?? '') },
      { since: new Date(now - TRY_WINDOW_MS), now: new Date(now), limits },
    );
    const wait = Math.max(
      waitAfterTries(byAccount, limits.account, now),
      waitAfterTries(byAddress, limits.address, now),
    );
    if (wait === 0) return;
    throw new ContractException(
      'RATE_LIMITED',
      'Too many tries. Wait a little and try again.',
      HttpStatus.TOO_MANY_REQUESTS,
      undefined,
      { waitSeconds: Math.ceil(wait / SECOND_MS) },
    );
  }

  async forget({ act, account }: Try): Promise<void> {
    await this.tries.forget(act, hashSecret(account));
  }

  async clear(): Promise<void> {
    await this.tries.forgetBefore(new Date(Date.now() - TRY_WINDOW_MS));
  }
}
