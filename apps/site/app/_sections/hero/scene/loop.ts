import { clamp } from './maths';

/** Draws only while the target is on the screen. The browser itself stops a hidden tab. */
export function createLoop(target: Element, draw: (seconds: number, now: number) => void) {
  let frame = 0;
  let previous = 0;
  let wanted = false;
  let visible = true;

  function tick(now: number) {
    // A long pause must not make the story jump.
    const seconds = clamp((now - previous) / 1000, 0, 0.05);
    previous = now;
    frame = requestAnimationFrame(tick);
    draw(seconds, now);
  }

  function update() {
    const run = wanted && visible;
    if (run && !frame) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  const observer = new IntersectionObserver((entries) => {
    // Several can come at once. The last one is true now.
    visible = entries.at(-1)?.isIntersecting ?? true;
    update();
  });
  observer.observe(target);

  return {
    run(on: boolean) {
      wanted = on;
      update();
    },
    dispose() {
      wanted = false;
      update();
      observer.disconnect();
    },
  };
}
