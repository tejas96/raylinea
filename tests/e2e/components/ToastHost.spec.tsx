import { expect, test } from '@playwright/experimental-ct-react';
import type { Translator } from '@raylinea/i18n';
import { CATALOG_EDITOR, createTranslator, QUICK_ADD, toastHostWords } from '@raylinea/i18n';
import { ActToastStory, UndoToastStory } from './ToastHost.story';

/** An undoable toast's words — an archived catalog item, as the row act tells it. */
function undoToast(t: Translator['t']) {
  return {
    title: t(CATALOG_EDITOR.archived, { name: 'Waaree WS-540' }),
    undoLabel: t(CATALOG_EDITOR.undo),
  };
}

/* A toast's *Undo*: it closes its toast as it runs, so it runs once. */
test('Undo closes its toast first and runs once', async ({ mount, page }) => {
  const { t } = await createTranslator('en');
  const words = undoToast(t);
  const frame = await mount(
    <UndoToastStory
      act={t('push')}
      title={words.title}
      undo={words.undoLabel}
      dismiss={toastHostWords(t).dismissLabel}
    />,
  );
  await page.getByRole('button', { name: 'push' }).click();
  await expect(page.getByText(words.title)).toBeVisible();
  await page.getByRole('button', { name: words.undoLabel }).click();
  await expect(page.getByText(words.title)).toHaveCount(0);
  await expect(page.getByRole('button', { name: words.undoLabel })).toHaveCount(0);
  await expect(frame).toHaveAttribute('data-undone', '1');
});

test('the toast waits while the keyboard is on its Undo, a pointer passing by included', async ({
  mount,
  page,
}) => {
  const { t } = await createTranslator('en');
  const words = undoToast(t);
  await mount(
    <UndoToastStory
      act={t('push')}
      title={words.title}
      undo={words.undoLabel}
      dismiss={toastHostWords(t).dismissLabel}
    />,
  );
  await page.getByRole('button', { name: 'push' }).click();
  const undo = page.getByRole('button', { name: words.undoLabel });
  await undo.focus();
  await page.getByText(words.title).hover();
  await page.mouse.move(1, 1);
  await page.waitForTimeout(5000);
  await expect(page.getByRole('button', { name: words.undoLabel })).toBeVisible();
});

test('after a keyboard Undo the next toast leaves on its own', async ({ mount, page }) => {
  const { t } = await createTranslator('en');
  const words = undoToast(t);
  await mount(
    <UndoToastStory
      act={t('push')}
      title={words.title}
      undo={words.undoLabel}
      dismiss={toastHostWords(t).dismissLabel}
    />,
  );
  const push = page.getByRole('button', { name: 'push' });
  await push.click();
  await page.getByRole('button', { name: words.undoLabel }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(words.title)).toHaveCount(0);
  await push.click();
  await expect(page.getByText(words.title)).toBeVisible();
  await expect(page.getByText(words.title)).toHaveCount(0, { timeout: 6000 });
});

/* A toast's way on — quick add's *Open* — closes its toast as it goes, so it runs once. */
test('a toast act closes its toast first and runs once', async ({ mount, page }) => {
  const { t } = await createTranslator('en');
  const title = t(QUICK_ADD.saved);
  const open = t(QUICK_ADD.open);
  const frame = await mount(
    <ActToastStory
      act={t('push')}
      title={title}
      open={open}
      dismiss={toastHostWords(t).dismissLabel}
    />,
  );
  await page.getByRole('button', { name: 'push' }).click();
  await expect(page.getByText(title)).toBeVisible();
  await page.getByRole('button', { name: open }).click();
  await expect(page.getByText(title)).toHaveCount(0);
  await expect(frame).toHaveAttribute('data-acted', '1');
});
