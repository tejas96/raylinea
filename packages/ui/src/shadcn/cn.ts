import { createCn } from 'cn/config';

/** A Base UI part's props with its class as a plain string, which `cn` can join. */
export type Styled<Props> = Omit<Props, 'className'> & { className?: string };

/**
 * Joins classes, the later one winning where two set the same thing. It is told the sizes,
 * corners, widths and layers `tailwind.css` adds to Tailwind's own: without them `text-field` reads as a colour, and
 * the next colour drops it.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: ['field', 'reading'],
      radius: ['page'],
      container: ['dialog', 'palette', 'panel', 'panel-wide'],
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
    classGroups: { z: [{ z: ['bar', 'skip', 'over', 'float', 'toast'] }] },
  },
});
