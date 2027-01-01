import { createCn } from 'cn/config';

/** A Base UI part's props with its class as a plain string, which `cn` can join. */
export type Styled<Props> = Omit<Props, 'className'> & { className?: string };

/**
 * Joins classes, the later one winning where two set the same thing. It is told the sizes
 * `tailwind.css` adds to Tailwind's own: without them `text-body-sm` reads as a colour, and the next
 * colour drops it.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: ['body-sm', 'body-lg', 'field'],
      spacing: [
        'control-sm',
        'control',
        'control-lg',
        'touch',
        'chip',
        'badge',
        'sidebar',
        'sidebar-icon',
        'nav-row',
        'topbar',
        'page',
        'page-narrow',
      ],
    },
  },
});
