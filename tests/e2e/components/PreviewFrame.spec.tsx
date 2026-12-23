import { expect, test } from '@playwright/experimental-ct-react';
import { COMPANY_LOGO_LIMITS } from '@raylinea/domain';
import { brandingWords, createTranslator } from '@raylinea/i18n';
import { DocumentPreview, PreviewFrame } from '@raylinea/ui';
import { settledBox } from '../support/layout';

/**
 * The stage while the tenant's values load: the frame keeps its footprint
 * and draws the theme's sweep over the sunken ground — never the subject's white paper — as a busy
 * region named by what it loads, with no subject drawn. Reduced motion stills the sweep, and the
 * sweep ends with the wait.
 */
const en = await createTranslator('en');

/* Tenant data, as a company types it — never a word of the product's. */
const COMPANY = 'Suryodaya Solar Pvt Ltd';

/* Only the loading words and the logo's name are read; the other facts fill the signature. */
const words = brandingWords(en.t, {
  limits: COMPANY_LOGO_LIMITS,
  companyName: COMPANY,
  taxLabel: '',
});

/** The board's stage window at 375: a 480×679 sheet, cut at 186. */
const STAGE = { designWidth: 480, designHeight: 679, minScale: 0.6, maxHeight: 186 } as const;

/* The sweep is the skeleton's light layer (`hg-skeleton::after`) moving: read its transform. */
const lightTransform = (selector: string) =>
  `getComputedStyle(document.querySelector('${selector}'), '::after').transform`;
const lightAnimation = (selector: string) =>
  `getComputedStyle(document.querySelector('${selector}'), '::after').animationName`;

test('loading names what it loads', async ({ mount, page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const frame = await mount(
    <PreviewFrame {...STAGE} loading loadingLabel={words.loadingCover}>
      <DocumentPreview
        sample={false}
        logoLabel={words.logoAlt}
        parts={['cover']}
        companyName={COMPANY}
      />
    </PreviewFrame>,
  );
  const wait = page.getByRole('status', { name: words.loadingCover });
  await expect(wait).toHaveAttribute('aria-busy', 'true');
  await expect(wait).toHaveClass(/\bhg-skeleton\b/);
  await expect(wait).toHaveCSS('box-shadow', 'none');
  expect((await settledBox(wait))?.height).toBe(STAGE.maxHeight);
  /* No subject is drawn, or read out, while it waits. */
  await expect(frame.getByText(COMPANY)).toBeHidden();
  await expect(frame.locator('.hg-preview-frame-subject')).toHaveAttribute('aria-hidden', 'true');

  /* The sweep runs … */
  const stage = '.hg-preview-frame-window';
  expect(await page.evaluate(lightAnimation(stage))).toBe('hg-shimmer');
  const first = await page.evaluate(lightTransform(stage));
  await page.waitForTimeout(200);
  expect(await page.evaluate(lightTransform(stage))).not.toBe(first);

  /* … and reduced motion stills it. */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const still = await page.evaluate(lightTransform(stage));
  await page.waitForTimeout(200);
  expect(await page.evaluate(lightTransform(stage))).toBe(still);

  /* The wait ends, the loop with it, and the subject is drawn. */
  await frame.update(
    <PreviewFrame {...STAGE}>
      <DocumentPreview
        sample={false}
        logoLabel={words.logoAlt}
        parts={['cover']}
        companyName={COMPANY}
      />
    </PreviewFrame>,
  );
  await expect(page.getByRole('status')).toHaveCount(0);
  expect(await page.evaluate(lightAnimation(stage))).toBe('none');
  await expect(frame.getByText(COMPANY)).toBeVisible();
});
