import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { ReadFrameWords } from '../ReadFrame/ReadFrame.types';

/** One thing that is counted, by its own name. */
export interface ChartSeries<Key extends string> {
  readonly key: Key;
  readonly label: TranslatedText;
}

/** One stretch of time and what was counted in it. */
export interface ChartColumn<Key extends string> {
  readonly key: string;
  // biome-ignore lint/plugin/copy-prop-type: a fact — a month's short name, as the market writes it
  readonly label: string;
  /** In full, over its figures: *December 2026, so far*. */
  // biome-ignore lint/plugin/copy-prop-type: a fact — a month's name, as the market writes it
  readonly title: string;
  /** None is below zero. A zero is a figure and draws no bar. */
  readonly values: Readonly<Record<Key, number>>;
  /** Not over yet, so it is drawn faint: its low bar is no bad month. */
  readonly running?: boolean;
}

/** How a figure is written: short beside the grid, whole where it is read. */
export interface ChartWrite {
  readonly short: (value: number) => string;
  readonly full: (value: number) => string;
}

/**
 * **What came in each month.** A bar for each, never a line between them: a line draws money that
 * nobody received. The first series is what the chart is about; a second one stands beside it, quiet,
 * to compare with. A pointer, a finger or the arrow keys read a column's figures, and a screen reader
 * gets them as a table.
 */
export interface ColumnChartProps<Key extends string> {
  /** What the chart shows. Its spoken name. */
  readonly label: TranslatedText;
  readonly columns: Read<readonly ChartColumn<Key>[]>;
  readonly series: readonly [ChartSeries<Key>] | readonly [ChartSeries<Key>, ChartSeries<Key>];
  /** What a column stands for, over the spoken table's first one: *Month*. */
  readonly by: TranslatedText;
  readonly write: ChartWrite;
  /** It counts whole things, so no line stands between two of them. */
  readonly whole?: boolean;
  readonly empty: ReactNode;
  readonly words: ReadFrameWords;
}
