import { expect, test } from '@playwright/experimental-ct-react';
import type { Locator } from '@playwright/test';
import { COMPANY_SIGNUP, createTranslator } from '@raylinea/i18n';
import { LoadingBars } from '@raylinea/ui';
import { bottomOf, settledBox } from '../support/layout';
import { resolvedColour, resolvedLength, resolvedShadow } from '../support/token';

/** The light band passing over a part while the read is out: its own layer, a transform. */
function shimmerOf(part: Locator): Promise<string> {
  return part.evaluate((node) => getComputedStyle(node, '::after').animationName);
}

/**
 * The bars a list shows while its record loads: one bar per part, an
 * open part's height or a closed one's, in a region that says it is busy and what it is loading.
 * The name is borrowed: the bars have no word of their own.
 */
const en = await createTranslator('en');
const label = en.t(COMPANY_SIGNUP.yourCompany);

/** The boards' heights: an open part, a closed section's header, and one control row. */
const PANEL = 188;
const ROW = 56;
const CONTROL = 40;

test('one bar per part, at its size, the list wide and 8 apart, in a busy region that carries its name', async ({
  mount,
  page,
}) => {
  const region = await mount(
    <LoadingBars label={label} bars={['panel', 'row', 'row', 'row', 'row']} />,
  );
  const bars = region.locator('.hg-loading-bar');
  const gap = await resolvedLength(page, '--sp-2');
  const width = (await settledBox(region))?.width;

  await expect(page.getByRole('status', { name: label })).toHaveAttribute('aria-busy', 'true');
  await expect(bars).toHaveCount(5);
  for (const [index, height] of [PANEL, ROW, ROW, ROW, ROW].entries()) {
    expect(await settledBox(bars.nth(index))).toMatchObject({ height, width });
  }
  for (const index of [1, 2, 3, 4]) {
    expect((await settledBox(bars.nth(index)))?.y).toBe(
      (await bottomOf(bars.nth(index - 1))) + gap,
    );
  }
});

test('a bar is a raised sweep: the first elevation, the large radius, the shimmer of the theme', async ({
  mount,
  page,
}) => {
  const region = await mount(<LoadingBars label={label} bars={['row']} />);
  const bar = region.locator('.hg-loading-bar');

  await expect(bar).toHaveCSS('box-shadow', await resolvedShadow(page, '--e1'));
  await expect(bar).toHaveCSS('border-radius', `${await resolvedLength(page, '--r-lg')}px`);
  expect(await shimmerOf(bar)).toBe('hg-shimmer');
});

test('a line is a mark a glyph wide and a text-high bar beside it, 12 apart, on the card grey', async ({
  mount,
  page,
}) => {
  const region = await mount(<LoadingBars label={label} bars={['line', 'line']} />);
  const lines = region.locator('.hg-loading-line');
  const glyph = await resolvedLength(page, '--sp-5');
  const text = await resolvedLength(page, '--sp-3');

  await expect(page.getByRole('status', { name: label })).toHaveAttribute('aria-busy', 'true');
  await expect(lines).toHaveCount(2);
  const mark = await settledBox(lines.first().locator('.hg-loading-line-mark'));
  const bar = await settledBox(lines.first().locator('.hg-loading-line-bar'));
  expect(mark).toMatchObject({ width: glyph, height: glyph });
  expect(bar?.height).toBe(text);
  expect(bar?.x).toBe(mark.x + glyph + text);
  expect((await settledBox(lines.nth(1)))?.y).toBe((await bottomOf(lines.first())) + text);
  expect(await shimmerOf(lines.first().locator('.hg-loading-line-bar'))).toBe('hg-shimmer');
});

test('inside a busy region the caller named, the bars are decoration and announce nothing', async ({
  mount,
  page,
}) => {
  await mount(<LoadingBars inBusyRegion bars={['line']} />);
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(page.locator('.hg-loading-bars')).toHaveAttribute('aria-hidden', 'true');
});

test('an option is the card it stands for: the grey, the tile radius, a 20 mark, a title and two description lines, 8 apart', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const region = await mount(<LoadingBars label={label} bars={['option', 'option']} />);
  const options = region.locator('.hg-loading-option');
  const gap = await resolvedLength(page, '--sp-2');

  await expect(page.getByRole('status', { name: label })).toHaveAttribute('aria-busy', 'true');
  await expect(options).toHaveCount(2);
  await expect(options.first()).toHaveCSS('background-color', await resolvedColour(page, '--fill'));
  await expect(options.first()).toHaveCSS(
    'border-radius',
    `${await resolvedLength(page, '--r-tile')}px`,
  );
  const mark = await settledBox(options.first().locator('.hg-loading-option-mark'));
  const glyph = await resolvedLength(page, '--sp-5');
  expect(mark).toMatchObject({ width: glyph, height: glyph });
  await expect(options.first().locator('.hg-loading-option-line:visible')).toHaveCount(2);
  expect((await settledBox(options.nth(1)))?.y).toBe((await bottomOf(options.first())) + gap);
  expect(await shimmerOf(options.first().locator('.hg-loading-option-mark'))).toBe('hg-shimmer');
});

test('in a wide room an option keeps one description line, as the panel draws it', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 960 });
  const region = await mount(<LoadingBars label={label} bars={['option']} />);
  await expect(region.locator('.hg-loading-option-line:visible')).toHaveCount(1);
});

test("a control is one control row's height, before the parts it stands over", async ({
  mount,
  page,
}) => {
  const region = await mount(<LoadingBars label={label} bars={['control', 'panel', 'row']} />);
  const bars = region.locator('.hg-loading-bar');
  const gap = await resolvedLength(page, '--sp-2');

  await expect(page.getByRole('status', { name: label })).toHaveAttribute('aria-busy', 'true');
  await expect(bars).toHaveCount(3);
  for (const [index, height] of [CONTROL, PANEL, ROW].entries()) {
    expect((await settledBox(bars.nth(index)))?.height).toBe(height);
  }
  expect((await settledBox(bars.nth(1)))?.y).toBe((await bottomOf(bars.first())) + gap);
  expect(await shimmerOf(bars.first())).toBe('hg-shimmer');
});
