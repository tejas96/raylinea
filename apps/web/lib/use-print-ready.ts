'use client';
import {
  PRINT_READY_ATTRIBUTE,
  PRINT_REFUSED_ATTRIBUTE,
  type PrintRefusal,
} from '@raylinea/contracts/workflows';
import { useEffect } from 'react';

/** A company's logo in its mark, which draws the first letters in its place where it does not load. */
const LOGO = 'img.hg-tenant-mark-logo';
/** Any picture of a proposal: the customer's house, a cover, or one of the platform's. Nothing stands in for it. */
const PROPOSAL_PICTURE = 'img.hg-proposal-picture-file';
const isBroken = ({ complete, naturalWidth }: HTMLImageElement) => complete && naturalWidth === 0;

const refuse = (why: PrintRefusal) =>
  document.documentElement.setAttribute(PRINT_REFUSED_ATTRIBUTE, why);

const anyBroken = (images: string) =>
  [...document.querySelectorAll<HTMLImageElement>(images)].some(isBroken);

/** The letters come a moment after the picture failed: a page printed before that keeps a hole for good. */
async function lettersDrawn(): Promise<void> {
  while (anyBroken(LOGO)) {
    await new Promise(requestAnimationFrame);
  }
}

/**
 * The print page tells the renderer when to print: the document is light whatever the
 * machine prefers, and the root element carries `PRINT_READY_ATTRIBUTE` only once every sheet is
 * drawn, its faces are loaded, its pictures decoded and no logo is a hole — never before, and never
 * for a page that drew nothing. A page whose picture did not load is refused in its place, so the
 * print is tried again and no paper with an empty picture is kept.
 */
export function usePrintReady(drawn: boolean): void {
  useEffect(() => {
    document.documentElement.dataset.theme = 'light';
  }, []);

  useEffect(() => {
    if (!drawn) return;
    let left = false;
    const pictures = [...document.images].map((picture) =>
      picture.complete ? Promise.resolve() : picture.decode().catch(() => undefined),
    );
    void Promise.all([document.fonts.ready, ...pictures])
      .then(lettersDrawn)
      .then(() => {
        if (left) return;
        if (anyBroken(PROPOSAL_PICTURE)) refuse('picture');
        else document.documentElement.setAttribute(PRINT_READY_ATTRIBUTE, '');
      });
    return () => {
      left = true;
      document.documentElement.removeAttribute(PRINT_READY_ATTRIBUTE);
      document.documentElement.removeAttribute(PRINT_REFUSED_ATTRIBUTE);
    };
  }, [drawn]);
}

/**
 * A print page that cannot print its paper whole — a grant expired or not its own, a page of the
 * document this web does not know, a picture that did not come — says so on its root
 * element at once (`PRINT_REFUSED_ATTRIBUTE`), so the renderer fails the print now rather than
 * waiting out its timeout, and no empty page is ever kept as the PDF.
 */
export function usePrintRefused(refused: boolean, why: PrintRefusal = 'document'): void {
  useEffect(() => {
    if (!refused) return;
    refuse(why);
    return () => document.documentElement.removeAttribute(PRINT_REFUSED_ATTRIBUTE);
  }, [refused, why]);
}

/** The page's title is the document's own name, which the PDF carries as its title. */
export function usePrintTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
