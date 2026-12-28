/* The geometry table: every sheet's size, margins and flow come from it. */
import type { PageGeometry, PageGeometryOptions, PageMargin, Paper } from './PagedDocument.types';

/**
 * 96dpi paper, matching @raylinea/theme/print.css. Both orientations are derived. A paper's label
 * is its standard name and size, as the standard writes it in every language.
 */
// biome-ignore lint/plugin/copy-prop-type: the paper's standard name and size, as the standard writes it
export const PAGE_GEOMETRY: Record<Paper, { w: number; h: number; label: string }> = {
  a4: { w: 794, h: 1123, label: 'A4 · 210 × 297 mm' },
  a3: { w: 1123, h: 1587, label: 'A3 · 297 × 420 mm' },
  letter: { w: 816, h: 1056, label: 'Letter · 8.5 × 11 in' },
};

export const FLOW_GAP = 18;
export const COLUMN_GAP = 24;
export const HEAD_H = 30;
export const FOOT_H = 44;

const DEFAULT_MARGIN: PageMargin = { top: 48, right: 48, bottom: 48, left: 48 };

export function pageGeometry({
  paper = 'a4',
  orientation = 'portrait',
  margin = 48,
}: PageGeometryOptions = {}): PageGeometry {
  const p = PAGE_GEOMETRY[paper] ?? PAGE_GEOMETRY.a4;
  const land = orientation === 'landscape';
  const width = land ? p.h : p.w;
  const height = land ? p.w : p.h;
  const m: PageMargin =
    typeof margin === 'number'
      ? { top: margin, right: margin, bottom: margin, left: margin }
      : { ...DEFAULT_MARGIN, ...margin };
  return {
    paper,
    orientation,
    label: p.label,
    width,
    height,
    margin: m,
    contentW: width - m.left - m.right,
    contentH: height - m.top - m.bottom,
    flowH: height - m.top - m.bottom - HEAD_H - FOOT_H,
  };
}
