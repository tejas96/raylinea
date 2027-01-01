import { type DragEvent as ReactDragEvent, useEffect, useState } from 'react';

const holdsFiles = (data: DataTransfer | null) => data?.types.includes('Files') === true;

/**
 * Files dragged over a place to drop them. A file let go beside it is not opened by the browser, which
 * would leave the page and all that was typed on it.
 */
export function useFileDrag(onDrop: (files: readonly File[]) => void, disabled: boolean) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const hold = (event: DragEvent) => {
      if (!holdsFiles(event.dataTransfer) || event.defaultPrevented) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
    };
    window.addEventListener('dragover', hold);
    window.addEventListener('drop', hold);
    return () => {
      window.removeEventListener('dragover', hold);
      window.removeEventListener('drop', hold);
    };
  }, []);
  const take = (event: ReactDragEvent) => {
    if (disabled || !holdsFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setOver(true);
  };
  return {
    over: over && !disabled,
    zone: {
      onDragEnter: take,
      onDragOver: take,
      onDragLeave: (event: ReactDragEvent<HTMLElement>) => {
        // From one part of the place to another is not out of it.
        const to = event.relatedTarget;
        if (!(to instanceof Node && event.currentTarget.contains(to))) setOver(false);
      },
      onDrop: (event: ReactDragEvent) => {
        if (disabled || !holdsFiles(event.dataTransfer)) return;
        event.preventDefault();
        setOver(false);
        onDrop([...event.dataTransfer.files]);
      },
    },
  };
}
