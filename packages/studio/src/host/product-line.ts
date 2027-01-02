'use client';
import { type FrameSaid, readSiteMapMessage } from '@raylinea/contracts';

/** The address of the website that shows this page in its frame; `null` when none does. */
export function productAround(): string | null {
  if (typeof window === 'undefined' || window.parent === window) return null;
  const nearest = window.location.ancestorOrigins?.[0];
  if (nearest !== undefined) return nearest;
  // A browser without that list says who opened the page in the frame.
  return document.referrer === '' ? null : new URL(document.referrer).origin;
}

/**
 * To the product around this page, at its exact address; to nobody where there is none. The browser
 * already refused every website that no product named (`frame-ancestors`).
 */
export function sayToProduct(said: FrameSaid): void {
  const product = productAround();
  if (product !== null) window.parent.postMessage(said, product);
}

/** Hears one kind of the product's messages, and nobody else's. Returns the way to stop listening. */
export function hearProduct<Message>(
  schema: Parameters<typeof readSiteMapMessage<Message>>[0],
  onHeard: (message: Message) => void,
): () => void {
  const product = productAround();
  if (product === null) return () => undefined;
  const heard = ({ source, origin, data }: MessageEvent) => {
    if (source !== window.parent || origin !== product) return;
    const message = readSiteMapMessage(schema, data);
    if (message !== null) onHeard(message);
  };
  window.addEventListener('message', heard);
  return () => window.removeEventListener('message', heard);
}
