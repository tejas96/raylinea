type Circle = { x: number; y: number; radius: number };

/**
 * The logo lies over a dark and a light half. It gets `--cut`: how far from its own left side the
 * dark half ends. The styles paint it white up to there and dark after it.
 */
export function createLogoTone(hero: HTMLElement, logo: HTMLElement | undefined) {
  let left = 0;
  let middle = { x: 0, y: 0 };
  let circle: Circle | undefined;

  function clear() {
    if (!logo) return;
    delete logo.dataset.cut;
    logo.style.removeProperty('--cut');
  }

  return {
    clear,
    measure() {
      if (!logo) return;
      const origin = hero.getBoundingClientRect();
      const box = logo.getBoundingClientRect();
      left = box.left - origin.left;
      middle = { x: left + box.width / 2, y: box.top - origin.top + box.height / 2 };
    },
    setCircle(next: Circle | undefined) {
      circle = next;
    },
    show(line: number) {
      if (!logo) return;
      if (circle && Math.hypot(middle.x - circle.x, middle.y - circle.y) >= circle.radius) {
        delete logo.dataset.cut;
        return;
      }
      logo.dataset.cut = '';
      logo.style.setProperty('--cut', `${line - left}px`);
    },
  };
}
