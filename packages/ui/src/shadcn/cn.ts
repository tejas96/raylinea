import { createCn } from 'cn/engine';
import tables from '../made/cn-tables';

/** A Base UI part's props with its class as a plain string, which `cn` can join. */
export type Styled<Props> = Omit<Props, 'className'> & { className?: string };

/**
 * Joins classes, the later one winning where two set the same thing. Its tables are made from
 * `tailwind.css` by each build, so it knows our sizes, corners and widths, and the browser works out none.
 */
export const cn = createCn(tables);
