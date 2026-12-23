import { expect, test } from '@playwright/experimental-ct-react';
import { createTranslator, SIGN_IN, teamActWords } from '@raylinea/i18n';
import { Button, Card } from '@raylinea/ui';
import { settledBox } from '../support/layout';
import { resolvedBoxShadow, resolvedColour, SECONDARY_EDGE } from '../support/token';
import { MIN_TOUCH_TARGET } from '../support/touch-target';

const en = await createTranslator('en');
const tryAgain = en.t(SIGN_IN.tryAgain);

test('a medium secondary button on the page is white inside a strong hairline on the first lift, and no shorter than the touch floor', async ({
  mount,
  page,
}) => {
  const button = await mount(
    <Button variant="secondary" size="md">
      {tryAgain}
    </Button>,
  );

  await expect(button).toHaveCSS('background-color', await resolvedColour(page, '--surface'));
  await expect(button).toHaveCSS('box-shadow', await resolvedBoxShadow(page, SECONDARY_EDGE));
  const box = await settledBox(button);
  expect(box?.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
});

test('a secondary button in a tile is the same white ringed button (D14 B)', async ({
  mount,
  page,
}) => {
  const card = await mount(
    <Card>
      <Button variant="secondary">{tryAgain}</Button>
    </Card>,
  );
  const button = card.getByRole('button', { name: tryAgain });

  await expect(button).toHaveCSS('background-color', await resolvedColour(page, '--surface'));
  await expect(button).toHaveCSS('box-shadow', await resolvedBoxShadow(page, SECONDARY_EDGE));
});

test('a disabled primary button sinks to --canvas-sunken, never the white page it sits on', async ({
  mount,
  page,
}) => {
  const button = await mount(<Button disabled>{tryAgain}</Button>);

  await expect(button).toHaveCSS('background-color', await resolvedColour(page, '--canvas-sunken'));
  expect(await resolvedColour(page, '--canvas-sunken')).not.toBe(
    await resolvedColour(page, '--canvas'),
  );
});

test('a disabled secondary sinks to --canvas-sunken with no shadow', async ({ mount, page }) => {
  const button = await mount(
    <Button variant="secondary" disabled>
      {tryAgain}
    </Button>,
  );

  await expect(button).toHaveCSS('background-color', await resolvedColour(page, '--canvas-sunken'));
  await expect(button).toHaveCSS('box-shadow', 'none');
});

test('a secondary darkens its edge under the pointer and never moves (OneOhm has no hover lift)', async ({
  mount,
  page,
}) => {
  const button = await mount(<Button variant="secondary">{tryAgain}</Button>);
  const resting = await settledBox(button);

  await button.hover();
  await expect(button).toHaveCSS(
    'box-shadow',
    await resolvedBoxShadow(page, 'inset 0 0 0 1px var(--mark-subtle), var(--e1)'),
  );
  expect((await settledBox(button)).y).toBe(resting.y);
});

const sendCode = en.t(SIGN_IN.sendCode);

test('a loading button keeps its words for a screen reader and says it is busy', async ({
  mount,
  page,
}) => {
  await mount(<Button loading>{sendCode}</Button>);

  const button = page.getByRole('button', { name: sendCode });
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await expect(button.locator('.hg-button-spinner')).toHaveAttribute('aria-hidden', 'true');
  const chrome = await page.context().newCDPSession(page);
  const { nodes } = await chrome.send('Accessibility.getFullAXTree');
  const named = nodes.find((node) => node.role?.value === 'button');
  expect(named?.name?.value).toBe(sendCode);
  const words = button.getByText(sendCode);
  await expect(words).toHaveCSS('clip-path', 'inset(50%)');
  const box = await settledBox(words);
  expect(box?.width).toBeLessThanOrEqual(1);
  expect(box?.height).toBeLessThanOrEqual(1);
});

test('a resting button is not busy', async ({ mount }) => {
  const button = await mount(<Button>{sendCode}</Button>);

  await expect(button).not.toHaveAttribute('aria-busy', 'true');
});

const team = teamActWords(en.t, 'Suryodaya Solar');

test('a danger secondary pill keeps the white raised pill and says its words in --danger-text (design-system change 7)', async ({
  mount,
  page,
}) => {
  const button = await mount(
    <Button variant="secondary" size="md" tone="danger">
      {team.act('deactivate')}
    </Button>,
  );

  await expect(button).toHaveCSS('background-color', await resolvedColour(page, '--surface'));
  await expect(button).toHaveCSS('color', await resolvedColour(page, '--danger-text'));
});

test('a disabled button with a reason stays reachable, says off, and draws no line under it (D264)', async ({
  mount,
  page,
}) => {
  await mount(
    <Button variant="secondary" tone="danger" disabled disabledReason={team.onlyOwner}>
      {team.act('deactivate')}
    </Button>,
  );
  const button = page.getByRole('button', { name: team.act('deactivate') });

  await expect(button).toHaveAttribute('aria-disabled', 'true');
  await expect(button).not.toHaveAttribute('disabled', '');
  await expect(button).toHaveAccessibleDescription(team.onlyOwner);
  await expect(page.locator('.hg-action-reason')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
});

test('a loading button refuses a press', async ({ mount }) => {
  let presses = 0;
  const button = await mount(
    <Button loading onClick={() => (presses += 1)}>
      {tryAgain}
    </Button>,
  );
  await button.click();
  await button.click();
  expect(presses).toBe(0);
  await expect(button).toHaveAttribute('aria-busy', 'true');
});
