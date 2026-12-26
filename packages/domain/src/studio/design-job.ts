/**
 * The job number of a design as the company reads it on its papers, from the counter the server assigns at the
 * design's first version: `0042`, at least four digits. The word before it is each paper's own.
 */
export function designJobOf(sequence: number): string {
  return String(sequence).padStart(4, '0');
}
