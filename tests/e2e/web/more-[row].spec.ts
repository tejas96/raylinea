import { expect, test } from '@playwright/test';
import {
  createTranslator,
  destinationLabel,
  onItsWayWords,
  SHELL,
  settingsWords,
} from '@raylinea/i18n';
import { expectNoSeriousViolations } from '../support/axe';
import { createCompany } from '../support/door';
import { expectNoSidewaysScroll } from '../support/layout';
import { freshMobile } from '../support/phone';
import { passTheOwnersMark } from '../support/shell';

/**
 * `/more/[row]` (*More: the settings list*): a row opens its screen's address
 * inside the shell — the shell's placeholder until that screen lands — with `More` in view on the
 * phone's width and the sidebar's *Settings* at the desktop width; Back returns to where the row was
 * opened from: the list page on the phone's width, the first settings page beside the side list at
 * the desktop width (`More` opens there); an address no row owns is not found.
 */
const en = await createTranslator('en');
const WORDS = settingsWords(en.t);

test('a row opens its screen’s address inside the shell, More in view; Back returns to where it was opened', async ({
  page,
}, testInfo) => {
  await createCompany(page, en, freshMobile());
  await passTheOwnersMark(page, en);
  await page.goto('/more');
  const rail = page.getByRole('navigation', { name: en.t(SHELL.mainNavigation) });

  await page.getByRole('main').getByRole('button', { name: WORDS.rows.agent }).click();

  await expect(page).toHaveURL(/\/more\/agent$/);
  await expect(page.getByRole('heading', { level: 1, name: WORDS.rows.agent })).toBeAttached();
  // A row still to come says what it will do.
  await expect(page.getByText(onItsWayWords(en.t, 'agent').line)).toBeVisible();
  const inView =
    testInfo.project.name === 'desktop'
      ? rail.getByRole('button', { name: WORDS.title, exact: true })
      : rail.getByRole('button', { name: destinationLabel(en.t, 'more') });
  await expect(inView).toHaveAttribute('aria-current', 'page');
  await expectNoSidewaysScroll(page);
  await expect(page).toHaveTitle(/\S/);
  await expectNoSeriousViolations(page);

  await page.goBack();
  if (testInfo.project.name === 'desktop') {
    await expect(page).toHaveURL(/\/more\/profile$/);
    await expect(
      page
        .getByRole('navigation', { name: WORDS.title })
        .getByRole('button', { name: WORDS.rows.profile }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    await expect(page).toHaveURL(/\/more$/);
    await expect(page.getByRole('heading', { level: 1, name: WORDS.title })).toBeVisible();
  }
});

test('an address no row owns is not found, inside the shell', async ({ page }) => {
  await createCompany(page, en, freshMobile());
  await passTheOwnersMark(page, en);

  await page.goto('/more/not-a-row');

  await expect(page.getByRole('heading', { level: 1, name: en.t(SHELL.notFound) })).toBeAttached();
  await expect(page.getByRole('button', { name: en.t(SHELL.goToHome) })).toBeVisible();
});
