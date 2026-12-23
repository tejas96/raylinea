import { expect, test } from '@playwright/experimental-ct-react';
import { createTranslator, destinationLabel, SHELL, verbLabel } from '@raylinea/i18n';
import { BottomNav, type BottomNavItem, ShellGlyph } from '@raylinea/ui';
import { settledBox } from '../support/layout';
import { resolvedColour, resolvedLength } from '../support/token';
import { MIN_TOUCH_TARGET } from '../support/touch-target';

/**
 * The phone footer (the design system's open-page `BottomNav`): one glass pill on the
 * footer tokens, separated by its shadow and its lit edge, never a line; the verb is a lit accent circle that runs its act and is
 * never the item in view.
 */
const en = await createTranslator('en');
const destination = (key: 'home' | 'leads' | 'proposals' | 'more'): BottomNavItem => ({
  key,
  label: destinationLabel(en.t, key),
  icon: <ShellGlyph name="house" />,
});

test('the pill floats on the footer tokens, a glass float with no border, its edge lit over the e4 shadow', async ({
  mount,
  page,
}) => {
  const screen = await mount(
    <div style={{ position: 'relative', height: 600 }}>
      <BottomNav
        label={en.t(SHELL.mainNavigation)}
        items={[destination('home'), destination('more')]}
        value="home"
      />
    </div>,
  );
  const pill = screen.getByRole('navigation');
  const frame = await settledBox(screen);
  const box = await settledBox(pill);

  expect(box?.height).toBe(await resolvedLength(page, '--bottomnav-pill-h'));
  expect(box.x - frame.x).toBe(await resolvedLength(page, '--bottomnav-inset'));
  const frameBottom = frame.y + frame.height;
  expect(frameBottom - (box.y + box.height)).toBe(await resolvedLength(page, '--bottomnav-gap'));
  await expect(pill).toHaveCSS('border-top-width', '0px');
  const e4 = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.boxShadow = 'var(--e4)';
    document.body.append(probe);
    const value = getComputedStyle(probe).boxShadow;
    probe.remove();
    return value;
  });
  // The lit edge and the hairline ring come first; the float's own lift is the e4 shadow under them.
  expect(await pill.evaluate((node) => getComputedStyle(node).boxShadow)).toContain(e4);
});

test('the verb is the lit accent circle: it runs its act, never becomes the item in view, and every slot clears the touch floor', async ({
  mount,
  page,
}) => {
  const acts: string[] = [];
  const verb: BottomNavItem = {
    key: 'action',
    verb: true,
    label: verbLabel(en.t, 'proposals'),
    icon: <ShellGlyph name="plus" tone="inverse" />,
    onClick: () => {
      acts.push('proposals');
    },
  };
  /* The plus opens Proposals, so no tab beside it carries that name: two "Proposals" buttons made
     the verb's lookup ambiguous. */
  const items = [destination('home'), destination('leads'), verb, destination('more')];
  const changes: string[] = [];
  const screen = await mount(
    <div style={{ position: 'relative', height: 600 }}>
      <BottomNav
        label={en.t(SHELL.mainNavigation)}
        items={items}
        value="action"
        onChange={(key) => changes.push(key)}
      />
    </div>,
  );
  const action = screen.getByRole('button', { name: verbLabel(en.t, 'proposals') });

  await expect(action).not.toHaveAttribute('aria-current');
  await expect(action).toHaveCSS(
    'background-color',
    await resolvedColour(page, '--action-primary'),
  );
  const circle = await settledBox(action);
  expect(circle?.width).toBe(circle?.height);
  await action.click();
  await expect.poll(() => acts).toEqual(['proposals']);
  expect(changes).toEqual([]);

  for (const item of await screen.getByRole('button').all()) {
    const slot = await settledBox(item);
    expect(slot?.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    expect(slot?.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  }
});
