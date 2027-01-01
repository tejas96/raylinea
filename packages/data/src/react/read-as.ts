import { mapRead, type Read } from '@raylinea/domain';

/** What a page read, as its part draws it: a feed's events as the entries of a timeline. */
export function readAs<Value, Drawn>(
  read: Read<Value>,
  draw: (value: Value) => Drawn,
): Read<Drawn> {
  return mapRead(read, draw);
}
