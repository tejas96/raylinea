import { createHash } from 'node:crypto';
import {
  type DocumentRenderActivities,
  type PageToPrint,
  PRINT_PICTURE_ATTRIBUTE,
  PRINT_READY_ATTRIBUTE,
  PRINT_REFUSED_ATTRIBUTE,
  type PrintedDocument,
  type PrintRefusal,
} from '@raylinea/contracts/workflows';
import {
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  chromium,
  type Page,
} from 'playwright';

/**
 * The renderer: Chromium prints the page as it is — its HarfBuzz
 * is what shapes Devanagari conjuncts correctly. One browser per process, started on the first
 * render and started again if it dies; each render gets a fresh context, so no page sees
 * another's state.
 *
 * Retried by Temporal, and safe to retry: it reads its input and returns bytes, or PUTs them under
 * the one key its record has, where a second PUT replaces the first.
 */
/** A print page that has not drawn within this is stuck; Temporal retries the render. */
const PAGE_LOAD_TIMEOUT_MS = 45_000;

export function createDocumentRenderActivities(): DocumentRenderActivities {
  let browser: Promise<Browser> | null = null;

  const running = (): Promise<Browser> => {
    browser ??= chromium.launch().then(
      (started) => {
        started.on('disconnected', () => {
          browser = null;
        });
        return started;
      },
      (failed: unknown) => {
        // A launch that failed is not kept: the next render, or Temporal's retry, launches again.
        browser = null;
        throw failed;
      },
    );
    return browser;
  };

  return {
    async renderPdf({ html }) {
      const context = await (await running()).newContext();
      try {
        const page = await context.newPage();
        // The page carries everything it shows; nothing loads from the network.
        await page.route('**/*', (route) => route.abort());
        await page.setContent(html, { waitUntil: 'load' });
        const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
        return { pdfBase64: pdf.toString('base64') };
      } finally {
        await context.close();
      }
    },

    renderPagePdf: async (input) =>
      printedIn(await running(), input, {}, (page) =>
        page.pdf({ preferCSSPageSize: true, printBackground: true }),
      ),

    renderPagePng: async (input) =>
      printedIn(await running(), input, { deviceScaleFactor: PICTURE_SCALE }, pictureOf),
  };
}

/** A picture has so many dots for each one of the page: an A3 sheet comes out over 3,000 wide, and its smallest letters are read. */
const PICTURE_SCALE = 2;

/** The part that the page marks, whole: the window grows to it first, as what lies past its edge is cut off. */
async function pictureOf(page: Page): Promise<Buffer> {
  await page.emulateMedia({ media: 'print' });
  const part = page.locator(`[${PRINT_PICTURE_ATTRIBUTE}]`);
  const box = await part.boundingBox();
  if (box === null) throw new Error('the print page has no part to take a picture of');
  await page.setViewportSize({ width: Math.ceil(box.width), height: Math.ceil(box.height) });
  return part.screenshot({ type: 'png' });
}

/** A page of the web app in a context of its own, taken as `taken` takes it, and PUT where its file goes. */
async function printedIn(
  browser: Browser,
  { url, origins, put }: PageToPrint,
  how: BrowserContextOptions,
  taken: (page: Page) => Promise<Buffer>,
): Promise<PrintedDocument> {
  const context = await browser.newContext(how);
  try {
    const page = await drawnPage(context, url, origins);
    return await stored(context.request, await taken(page), put);
  } catch (failed) {
    throw withoutQueries(failed);
  } finally {
    await context.close();
  }
}

/**
 * The page address carries the print grant and the store address its signature, and Playwright
 * names the address it failed on; Temporal logs a failed activity's error and keeps it in the
 * workflow's history. So the render fails with the message alone, every address cut at its query,
 * and with no cause or call log that would repeat it.
 */
function withoutQueries(failed: unknown): Error {
  const message = failed instanceof Error ? failed.message : String(failed);
  return new Error(message.replace(/(https?:\/\/[^\s"'?]*)\?[^\s"']*/g, '$1'));
}

/** The page once every sheet of it is drawn. */
async function drawnPage(
  context: BrowserContext,
  url: string,
  origins: readonly string[],
): Promise<Page> {
  const page = await context.newPage();
  // The page loads from the product's own web, api and file store alone; anything else is refused.
  await page.route('**/*', (route) =>
    origins.includes(new URL(route.request().url()).origin) ? route.continue() : route.abort(),
  );
  const answer = await page.goto(url, { waitUntil: 'load', timeout: PAGE_LOAD_TIMEOUT_MS });
  if (answer !== null && !answer.ok()) {
    throw new Error(`the print page answered ${answer.status()}`);
  }
  // Its data arrives after load: it prints once the page says every sheet is drawn, and a
  // page that cannot print its paper whole says so at once: never waited out, printed empty or short.
  const settled = await page.waitForSelector(
    `[${PRINT_READY_ATTRIBUTE}], [${PRINT_REFUSED_ATTRIBUTE}]`,
    { state: 'attached', timeout: PAGE_LOAD_TIMEOUT_MS },
  );
  const refusal = await settled.evaluate(
    (root, refused) => root.getAttribute(refused),
    PRINT_REFUSED_ATTRIBUTE,
  );
  if (refusal !== null) {
    throw new Error(
      refusal === ('picture' satisfies PrintRefusal)
        ? 'the print page refused: a picture did not load'
        : 'the print page refused: its grant does not hold, or it does not know a page',
    );
  }
  return page;
}

/** A store that has not taken the bytes within this is stuck; Temporal retries the render. */
const STORE_PUT_TIMEOUT_MS = 30_000;

/**
 * The file PUT to the store by the context's own request client, which runs in this process and
 * outside the page's routes — so the page never holds the address its file goes to. No
 * redirect is followed: the bytes go to the signed address alone.
 */
async function stored(
  client: APIRequestContext,
  bytes: Buffer,
  put: PageToPrint['put'],
): Promise<PrintedDocument> {
  const answer = await client.put(put.url, {
    headers: { ...put.headers },
    data: bytes,
    maxRedirects: 0,
    timeout: STORE_PUT_TIMEOUT_MS,
  });
  if (!answer.ok()) throw new Error(`the store refused the file: ${answer.status()}`);
  return {
    byteSize: bytes.length,
    checksumSha256: createHash('sha256').update(bytes).digest('base64'),
  };
}

export const documentRenderActivities: DocumentRenderActivities = createDocumentRenderActivities();
