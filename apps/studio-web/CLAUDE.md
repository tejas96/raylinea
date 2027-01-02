# @raylinea/studio-web — the separate studio's own pages

Thin routes over the screens of `packages/studio`, which `apps/web` draws too. How a route, a feature and
a stylesheet are written, and the traps of Next here, are in `apps/web/CLAUDE.md`; they hold here too.

```
app/(inside)/          what a product opens for one of its people. Its layout mounts the gate, the
                       studio's host and the leave question once
  (studio)/            a screen that draws alone: the design, the builder, the document
  (page)/              a column of a page, in the plain frame
app/(open)/            no sign-in: the customer's link, a page being printed, the phone's site map, /test
features/frame/        the gate · the plain frame · look-only · the host · the line to the product · not-found
features/test-product/ a bare product that shows the studio through `packages/studio-connect`
middleware.ts          names the websites that may show a page (`frame-ancestors`)
public/studio          a link to `apps/web/public/studio`: one copy of the studio's 3D files
```

## Commands

```
pnpm --filter @raylinea/studio-web dev | build | start | typecheck   # port 3004
```

The test page is `http://127.0.0.1:3004/test`, never `localhost`: the frame in it is `localhost`, so the
two are two websites. It needs `STUDIO_TEST_PRODUCT_KEY` in `apps/studio-web/.env.local`, from
`pnpm --filter @raylinea/studio-api product:add "Test" http://127.0.0.1:3004`.

## Local conventions

- **No sign-in and no cookie.** Whoever shows the page lends it a token by message
  (`packages/contracts/src/studio-app/frame.ts`). It stays in memory; it is never stored or in an address.
- **No page of the product.** A lead, a project, a bill, the team, search and the notices have no address
  here, so the host's `product` is `null` and a screen offers no way to one. × and the ways back go to the
  product by message where it takes them (`onExit` of `packages/studio-connect`), else to the proposals.
- **No page for the company's own choices.** Its colour, terms, timeline and payment plans come from the
  product (`packages/contracts/src/studio-app/proposal-defaults.ts`). The catalog and its prices stay here.
- **Two rights:** editor and viewer. Over the catalog `LookOnly` says why a viewer, or anybody of a
  paused company, only looks; the screen rests its controls, and the server refuses the change too. A
  viewer reads the catalog's items with no price and no *Rates*.
- **The word "lead" is not said here.** The texts are Raylinea's, and `packages/i18n/src/studio-words.ts`
  holds the sentences that differ.
- **A page is shown only by a website that a product names** (`product:add`). A customer's page, a page
  being printed and the test page: by nobody.
