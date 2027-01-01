'use client';
import { type RefObject, useEffect, useState } from 'react';

/** A finger held on a tool this long asks what it is, in milliseconds. */
const HELD_MS = 450;
/** Nearer a side than this, in CSS pixels, a name starts or ends with its tool, so it stays on screen. */
const SIDE_PX = 96;
/** With less room than this over it, the name stands under its tool. */
const TOP_PX = 44;

/** A tool's name, and the tool's own box inside the studio. */
export interface ToolName {
  readonly word: string;
  readonly box: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly at: 'start' | 'middle' | 'end';
  readonly isBelow: boolean;
  /** A held finger asked: the name shows at once. */
  readonly isHeld: boolean;
}

/** The round tool under a pointer. One that rests and says why has its own bubble, never its name too. */
const toolOf = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element
    ? target.closest<HTMLElement>('.hg-icon-button[aria-label]:not([aria-disabled="true"]:enabled)')
    : null;

function nameOf(tool: HTMLElement, within: HTMLElement, isHeld: boolean): ToolName | null {
  const word = tool.getAttribute('aria-label');
  if (word === null || !tool.isConnected) return null;
  const all = within.getBoundingClientRect();
  const own = tool.getBoundingClientRect();
  const x = own.left - all.left;
  const middle = x + own.width / 2;
  return {
    word,
    box: { x, y: own.top - all.top, w: own.width, h: own.height },
    at: middle < SIDE_PX ? 'start' : middle > all.width - SIDE_PX ? 'end' : 'middle',
    isBelow: own.top - all.top < TOP_PX,
    isHeld,
  };
}

/**
 * The name of the round tool a mouse rests on, the keyboard stands on or a finger is held on; `null` with
 * none. A finger held for the name presses nothing as it lifts.
 */
export function useToolNames(within: RefObject<HTMLElement | null>): ToolName | null {
  const [name, setName] = useState<ToolName | null>(null);
  useEffect(() => {
    const root = within.current;
    if (root === null) return;
    let timer = 0;
    let tool: HTMLElement | null = null;
    let isAsked = false;
    const say = (next: HTMLElement | null, isHeld = false) => {
      window.clearTimeout(timer);
      tool = next;
      setName(next === null ? null : nameOf(next, root, isHeld));
    };
    /** The name goes; the tool a mouse pressed stays silent until the mouse leaves it. */
    const quiet = () => {
      window.clearTimeout(timer);
      setName(null);
    };
    const on: { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void } = {
      pointerover: (event) => {
        const next = toolOf(event.target);
        if (event.pointerType === 'mouse' && next !== tool) say(next);
      },
      pointerleave: () => say(null),
      pointerdown: (event) => {
        quiet();
        isAsked = false;
        const pressed = toolOf(event.target);
        if (event.pointerType === 'mouse' || pressed === null) return;
        timer = window.setTimeout(() => {
          isAsked = true;
          say(pressed, true);
        }, HELD_MS);
      },
      pointerup: quiet,
      pointercancel: quiet,
      click: (event) => {
        if (!isAsked) return;
        isAsked = false;
        event.preventDefault();
        event.stopPropagation();
      },
      focusin: (event) => {
        const next = toolOf(event.target);
        if (next?.matches(':focus-visible') === true) say(next);
      },
      focusout: () => say(null),
      keydown: (event) => {
        if (event.key !== 'Tab') quiet();
      },
    };
    const heard = Object.entries(on) as [string, EventListener][];
    for (const [type, listener] of heard) root.addEventListener(type, listener, true);
    return () => {
      window.clearTimeout(timer);
      for (const [type, listener] of heard) root.removeEventListener(type, listener, true);
    };
  }, [within]);
  return name;
}
