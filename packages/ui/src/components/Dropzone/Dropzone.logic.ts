import type { DropzoneLimits } from './Dropzone.types';

/** Why a file was not added. */
export type Refusal = 'kind' | 'size' | 'count';

const PICTURE = /\.(jpe?g|png|gif|webp|heic|heif|avif|svg)$/i;
const SHEET = /\.(xlsx?|csv|ods)$/i;
const PAPER = /\.(pdf|docx?|odt|txt)$/i;

/**
 * As the browser's own file window reads `accept`: an ending, a kind, or a whole family of kinds, and
 * none is every file. Some systems give a picture of a newer kind no type: its ending tells.
 */
function isAccepted({ name, type }: File, accept: readonly string[]): boolean {
  if (accept.length === 0) return true;
  return accept.some((rule) => {
    if (rule === '*/*') return true;
    if (rule.startsWith('.')) return name.toLowerCase().endsWith(rule.toLowerCase());
    if (rule === 'image/*' && type === '') return PICTURE.test(name);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/** The files that go on, and the ones that do not, each with its reason. */
export function sortFiles(
  files: readonly File[],
  { accept, bytes, files: most }: DropzoneLimits,
  held: number,
) {
  const taken: File[] = [];
  const refused: { file: File; why: Refusal }[] = [];
  for (const file of files) {
    if (!isAccepted(file, accept)) refused.push({ file, why: 'kind' });
    else if (file.size > bytes) refused.push({ file, why: 'size' });
    else if (held + taken.length >= most) refused.push({ file, why: 'count' });
    else taken.push(file);
  }
  return { taken, refused };
}

/** The mark of a file, by the ending of its name. */
export function markOf(name: string) {
  if (PICTURE.test(name)) return 'image';
  if (SHEET.test(name)) return 'spreadsheet';
  return PAPER.test(name) ? 'document' : 'file';
}
