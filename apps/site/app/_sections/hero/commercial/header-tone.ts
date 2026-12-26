type Circle = { x: number; y: number; radius: number };
type Mark = { part: HTMLElement; left: number; x: number; y: number };

/**
 * The logo and the globe lie over a dark and a light half. Each gets `--cut`: how far from its own
 * left side the dark half ends. The styles paint it white up to there and dark after it.
 */
export function createHeaderTone(hero: HTMLElement) {
  let marks: Mark[] = [];
  let circle: Circle | undefined;

  function measure() {
    const origin = hero.getBoundingClientRect();
    marks = [...hero.querySelectorAll<HTMLElement>('[data-header-mark]')].map((part) => {
      const box = part.getBoundingClientRect();
      const left = box.left - origin.left;
      return { part, left, x: left + box.width / 2, y: box.top - origin.top + box.height / 2 };
    });
  }

  return {
    measure,
    clear() {
      for (const { part } of marks) {
        delete part.dataset.cut;
        part.style.removeProperty('--cut');
      }
    },
    setCircle(next: Circle | undefined) {
      circle = next;
    },
    show(line: number) {
      // The header makes a new globe when the screen becomes wide.
      if (marks.some(({ part }) => !part.isConnected)) measure();
      for (const { part, left, x, y } of marks) {
        if (circle && Math.hypot(x - circle.x, y - circle.y) >= circle.radius) {
          delete part.dataset.cut;
        } else {
          part.dataset.cut = '';
          part.style.setProperty('--cut', `${line - left}px`);
        }
      }
    },
  };
}
