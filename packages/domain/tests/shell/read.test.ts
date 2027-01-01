import { describe, expect, it } from 'vitest';
import { mapRead, type Read } from '../../src/shell/read';

const loading: Read<number> = { kind: 'loading' };
const empty: Read<number> = { kind: 'empty' };
const ready = (value: number): Read<number> => ({ kind: 'ready', value });

describe('mapRead', () => {
  it.each([
    { name: 'ready maps its value', read: ready(2), out: { kind: 'ready', value: 4 } },
    { name: 'loading passes', read: loading, out: { kind: 'loading' } },
    { name: 'empty passes', read: empty, out: { kind: 'empty' } },
  ])('mapRead: $name', ({ read, out }) => {
    expect(mapRead(read, (value) => value * 2)).toEqual(out);
  });
});
