const CLIPPING = /(auto|scroll|hidden|clip)/;

/**
 * The nearest box round an element that cuts what runs out of it `along` one way, on the screen; `null`
 * where only the window does. A list or a calendar that opens from a field fits itself inside it.
 */
export function clipBoxOf(element: Element, along: 'overflowX' | 'overflowY'): DOMRect | null {
  let parent = element.parentElement;
  while (parent !== null && parent !== document.body) {
    const computed = window.getComputedStyle(parent);
    if (CLIPPING.test(computed[along])) return parent.getBoundingClientRect();
    parent = parent.parentElement;
  }
  return null;
}
