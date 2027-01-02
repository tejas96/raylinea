import { NotFoundException } from '@nestjs/common';

/**
 * The one row that a write or a read by id gave, or the shared 404: gone and another company's look the
 * same.
 */
export function foundOne<Row>(rows: readonly Row[]): Row {
  const [row] = rows;
  if (row === undefined) throw new NotFoundException('There is no such record.');
  return row;
}
