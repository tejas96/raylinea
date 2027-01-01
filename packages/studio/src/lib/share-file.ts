'use client';

/** Whether this browser hands a file of this type to the device's own share sheet: many can not. */
export function sharesFiles(type: string): boolean {
  if (typeof navigator.canShare !== 'function') return false;
  return navigator.canShare({ files: [new File([], 'file', { type })] });
}

/**
 * Opens the share sheet with the file. `false`: the browser opens it only right at a press, and the last one is
 * too long ago. A sheet that the person closes again is an answer, and no failure.
 */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (error) {
    const { name } = error as DOMException;
    if (name === 'AbortError') return true;
    if (name === 'NotAllowedError') return false;
    throw error;
  }
}
