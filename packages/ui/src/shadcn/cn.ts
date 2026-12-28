import { createCn } from 'cn/config';

/**
 * Joins classes, the later one winning where two set the same thing. It is told the sizes
 * `tailwind.css` adds to Tailwind's own: without them `text-body-sm` reads as a colour, and the next
 * colour drops it.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: ['body-sm', 'body-lg'],
      spacing: ['control-sm', 'control', 'control-lg', 'touch'],
    },
  },
});
