import type { TranslatedText } from '@raylinea/contracts';
import { useState } from 'react';
import { cn } from '../../shadcn/cn';
import { ShellGlyph } from '../AppShell/ShellGlyph';

interface PhotoPictureProps {
  src: string;
  /** What it shows; empty where the control that holds it says so. */
  alt: string;
  /** What stands in its place when it does not come. Left out, the mark alone. */
  broken?: TranslatedText;
  /** It is read only once it is near the window. */
  lazy?: boolean;
  /** All of it in view. Left out, it fills its holder and its edges are cut. */
  whole?: boolean;
}

/** A picture over its holder's grey: it comes in once it is read. One that fails says so. */
export function PhotoPicture({ src, alt, broken, lazy, whole }: PhotoPictureProps) {
  const [here, setHere] = useState(false);
  const [lost, setLost] = useState<string | null>(null);
  // One the server drew may have come, or failed, before React listens.
  const read = (image: HTMLImageElement | null) => {
    if (!image?.complete) return;
    if (image.naturalWidth > 0) setHere(true);
    else setLost(src);
  };
  if (lost === src)
    return (
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-muted p-1 text-center text-xs text-pretty text-muted-foreground">
        <ShellGlyph name="image-off" size="sm" tone="current" />
        {broken}
      </span>
    );
  return (
    <img
      ref={read}
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      decoding="async"
      draggable={false}
      onLoad={() => setHere(true)}
      onError={() => setLost(src)}
      className={cn(
        'absolute inset-0 size-full transition-opacity',
        whole ? 'object-contain' : 'object-cover',
        here ? 'opacity-100' : 'opacity-0',
      )}
    />
  );
}
