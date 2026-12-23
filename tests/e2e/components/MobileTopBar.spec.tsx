import { expect, test } from '@playwright/experimental-ct-react';
import { backToSettings, createTranslator, SHELL, settingsRowName } from '@raylinea/i18n';
import { Avatar, IconButton, MobileTopBar, ShellAction, ShellGlyph } from '@raylinea/ui';
import { settledBox } from '../support/layout';
import { resolvedColour, resolvedLength } from '../support/token';
import { MIN_TOUCH_TARGET } from '../support/touch-target';
import { ScrollingTopBar } from './MobileTopBar.story';

/**
 * The phone header (the design system's open-page `MobileTopBar`): the wordmark over
 * the company's name as words — no chip, it opens nothing — then the round search and
 * bell in the card colour a control takes on the page (`primitives/Ground`), and the avatar. A page opened from a list shows its way back and its title instead.
 */
const en = await createTranslator('en');
const words = { searchLabel: en.t(SHELL.search), notificationsLabel: en.t(SHELL.notifications) };
const LONG_NAME = 'Suryodaya Solar and Rooftop Energy Systems Private Limited Pune';

test('the bar is the wordmark, the company name a quiet line under it, cut by an ellipsis', async ({
  mount,
  page,
}) => {
  const screen = await mount(
    <div style={{ width: 375 }}>
      <MobileTopBar
        {...words}
        company={LONG_NAME}
        onSearchClick={() => {}}
        onNotificationsClick={() => {}}
        avatar={<Avatar name="Amit Rane" size={44} />}
      />
    </div>,
  );
  const bar = screen.getByRole('banner');
  const name = screen.getByText(LONG_NAME);

  expect((await settledBox(bar))?.height).toBe(await resolvedLength(page, '--topbar-h-mobile'));
  const side = `${await resolvedLength(page, '--screen-pad-mobile')}px`;
  await expect(bar).toHaveCSS('padding-left', side);
  await expect(bar).toHaveCSS('padding-right', side);
  await expect(name).toHaveCSS('font-size', `${await resolvedLength(page, '--fs-caption')}px`);
  await expect(name).toHaveCSS('color', await resolvedColour(page, '--text-secondary'));
  await expect(name).toHaveCSS('white-space', 'nowrap');
  await expect(name).toHaveCSS('text-overflow', 'ellipsis');
  await expect(name).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await name.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  expect(((await settledBox(bar))?.width ?? 0) <= 375).toBe(true);
});

test('search and the bell are round 44 buttons in the card colour, with primary icons', async ({
  mount,
  page,
}) => {
  const screen = await mount(
    <div style={{ width: 375 }}>
      <MobileTopBar
        {...words}
        company="Suryodaya Solar"
        onSearchClick={() => {}}
        onNotificationsClick={() => {}}
      />
    </div>,
  );
  const fill = await resolvedColour(page, '--surface');
  const primary = await resolvedColour(page, '--text-primary');
  const pill = `${await resolvedLength(page, '--r-pill')}px`;

  for (const label of [words.searchLabel, words.notificationsLabel]) {
    const button = screen.getByRole('button', { name: label });
    const box = await settledBox(button);
    expect(box?.width).toBe(MIN_TOUCH_TARGET);
    expect(box?.height).toBe(MIN_TOUCH_TARGET);
    await expect(button).toHaveCSS('background-color', fill);
    await expect(button).toHaveCSS('border-top-left-radius', pill);
    await expect(button.locator('svg')).toHaveCSS('color', primary);
  }
});

test('a bar that names only the company draws no button', async ({ mount }) => {
  const screen = await mount(
    <div style={{ width: 375 }}>
      <MobileTopBar {...words} company="Suryodaya Solar" />
    </div>,
  );

  await expect(screen.getByText('Suryodaya Solar')).toBeVisible();
  await expect(screen.getByRole('button')).toHaveCount(0);
});

test('safeTop marks the bar and keeps its own padding where no inset is reported', async ({
  mount,
  page,
}) => {
  const screen = await mount(
    <div style={{ width: 375 }}>
      <MobileTopBar {...words} company="Suryodaya Solar" safeTop />
    </div>,
  );
  const bar = screen.getByRole('banner');

  // A desktop browser reports no camera inset, so the bar keeps its own padding; the inset itself
  // is read only on a device.
  await expect(bar).toHaveAttribute('data-safe-top', 'true');
  await expect(bar).toHaveCSS('padding-top', `${await resolvedLength(page, '--sp-1')}px`);
});

test('a shell button that is not round is transparent at --r-md', async ({ mount, page }) => {
  const button = await mount(
    <ShellAction label={words.notificationsLabel} icon={<ShellGlyph name="bell" size="md" />} />,
  );

  await expect(button).toHaveAccessibleName(words.notificationsLabel);
  await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(button).toHaveCSS(
    'border-top-left-radius',
    `${await resolvedLength(page, '--r-md')}px`,
  );
});

test('a page opened from a list shows its way back and its title alone, the title wrapping before it cuts', async ({
  mount,
  page,
}) => {
  const hindi = await createTranslator('hi');
  const title = settingsRowName(hindi.t, 'company_profile');
  const back = backToSettings(hindi.t);
  const screen = await mount(
    <div style={{ width: 375 }}>
      <MobileTopBar
        {...words}
        title={title}
        leading={
          <IconButton label={back} size={MIN_TOUCH_TARGET}>
            <ShellGlyph name="chevron-left" size="md" tone="primary" />
          </IconButton>
        }
      />
    </div>,
  );
  const heading = screen.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(title);
  await expect(heading).toHaveCSS('font-size', `${await resolvedLength(page, '--fs-h3')}px`);
  await expect(heading).not.toHaveCSS('white-space', 'nowrap');
  await expect(screen.getByRole('button', { name: back })).toBeVisible();
  await expect(screen.getByRole('button')).toHaveCount(1);
  await expect(screen.locator('.hg-logo-tile, .hg-app-shell-topbar-company')).toHaveCount(0);
  const gap = (await settledBox(heading))?.x ?? 0;
  const button = await settledBox(screen.getByRole('button', { name: back }));
  expect(gap - (button.x + button.width)).toBe(await resolvedLength(page, '--sp-3'));
});

test('the bar is clear over the page at rest, and its frosted band fades in by the distance scrolled', async ({
  mount,
  page,
}) => {
  const screen = await mount(<ScrollingTopBar />);
  const bar = screen.getByRole('banner');
  const scroller = screen.getByTestId('page');
  const band = () => bar.evaluate((node) => Number(getComputedStyle(node, '::before').opacity));
  const frost = await resolvedLength(page, '--topbar-h-mobile');
  await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await band()).toBe(0);
  // Halfway through the bar's own height the band is halfway in — never all at once.
  await scroller.evaluate((node, to) => node.scrollTo(0, to), frost / 2);
  await expect.poll(band).toBeCloseTo(0.5, 1);
  await scroller.evaluate((node, to) => node.scrollTo(0, to), frost * 3);
  await expect.poll(band).toBe(1);
});

test('with no frame telling its scroll, the scrolled flag brings the band in', async ({
  mount,
}) => {
  const lifted = await mount(
    <div>
      <MobileTopBar {...words} title={settingsRowName(en.t, 'team')} scrolled />
    </div>,
  );
  const bar = lifted.getByRole('banner');
  await expect
    .poll(() => bar.evaluate((node) => Number(getComputedStyle(node, '::before').opacity)))
    .toBe(1);
});
