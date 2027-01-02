import { HttpStatus } from '@nestjs/common';
import type { ConnectionChange, Pin, SiteChange } from '@raylinea/contracts';
import {
  type Address,
  addressKeyOf,
  addressProblems,
  isPhone,
  type MarketPack,
} from '@raylinea/domain';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse } from '../../common/errors/refuse';
import type { ConnectionRow, SiteRow } from './customer.repository';

/** A number that no phone of its country has. */
export function checkPhones(
  pack: MarketPack,
  sent: Readonly<Record<string, string | null | undefined>>,
) {
  for (const [field, phone] of Object.entries(sent)) {
    if (phone != null && !isPhone(pack.formats, phone)) {
      refuse('PHONE_UNKNOWN', 'This is no phone number.', { field });
    }
  }
}

const filled = (address: Address): Record<string, string> =>
  Object.fromEntries(
    Object.entries(address).flatMap(([name, value]) => {
      const text = value.trim();
      return text === '' ? [] : [[name, text]];
    }),
  );

/** An address as it is stored, by the form of the market, or a refusal that names every wrong part. */
export function storedAddress(pack: MarketPack, sent: Address): Record<string, string> {
  const address = filled(sent);
  const problems = addressProblems(pack.address, address);
  if (problems.length === 0) return address;
  throw new ContractException(
    'VALIDATION_FAILED',
    'Some fields need attention.',
    HttpStatus.BAD_REQUEST,
    problems.map(({ part, reason }) => ({ path: `address.${part}`, issue: reason })),
  );
}

export const pinColumns = (pin: Pin | null) => ({
  latitude: pin?.latitude ?? null,
  longitude: pin?.longitude ?? null,
  pinKind: pin?.kind ?? null,
});

/** The columns of a house that a person changed. */
export function siteColumns(
  pack: MarketPack,
  { address, pin, roofType }: SiteChange,
): Partial<SiteRow> {
  const stored = address === undefined ? undefined : storedAddress(pack, address);
  return {
    ...(stored === undefined ? {} : { address: stored, addressKey: addressKeyOf(stored) }),
    ...(pin === undefined ? {} : pinColumns(pin)),
    ...(roofType === undefined ? {} : { roofType }),
  };
}

/** The columns of a meter that a person changed. Money is stored as a number of the smallest unit. */
export function connectionColumns({
  isMain: _,
  billAmount,
  ...sent
}: ConnectionChange): Partial<ConnectionRow> {
  const texts = Object.fromEntries(
    Object.entries(sent).map(([name, value]) => [name, value === '' ? null : value]),
  );
  return {
    ...texts,
    ...(billAmount === undefined
      ? {}
      : { billAmount: billAmount === null ? null : Number(billAmount) }),
  };
}
