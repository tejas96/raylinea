# @raylinea/studio-connect — show the studio in your product's page

The studio stays on its own address. This package puts it in your page in a frame, and carries the
messages between the two. It needs no other package, and it runs in a browser.

## Connect

1. Ask for a secret key. You give the addresses of your pages. Only those may show the studio. The key
   stays on your server.
2. Your server sends the company and the customer, and gets a `dealId`. It then gets a token for the
   person, and with it makes or opens the design. Each call is in `packages/contracts/src/studio-app`;
   `apps/studio-web/features/test-product` does all of it and is the example to copy.
3. Your page opens the studio:

```ts
import { openStudio } from '@raylinea/studio-connect';

const studio = openStudio(element, {
  address: 'https://studio.example',
  page: `/designs/${designId}`,
  lend: () => myServer.studioToken(), // a token, or 'signed-out' | 'no-right' | 'not-now'
  theme: 'dark', // 'light', 'dark' or 'device'
  onExit: () => showCustomerPage(),
  onPage: (page) => keepInAddress(page),
});
```

`element` has the size that the studio gets. Give it a height. On a phone give it almost the full screen: the
keyboard takes half of it.

## Rules

- **Before you close the studio, ask.** Without this the last seconds of a drawing can be lost.

  ```ts
  if ((await studio.canLeave()) !== 'stay') studio.close();
  ```

  `stay`: the person wants to go on. `no-answer`: the studio did not reply in 4 seconds, and you decide.
  In `onExit` do not ask: the studio asked already.
- **One studio is one person.** Another person signs in: `close()`, and open a new one.
- **`lend` runs again** each time a token ends. Get a new token from your server each time.
- **Keep the page of `onPage`, and do not open the studio again for it.** Replace your address with it, do
  not add to the history: the browser's Back already goes back inside the studio.
- **Do not put `sandbox` on a frame around your own page.** The studio opens WhatsApp in a new tab.
- **A viewer cannot make a design.** Where the deal has none, open `/proposals`.

Without `onExit`, × leads to the studio's own list of proposals.

## Read what was made

Your server asks with the same secret key. `{company}` and `{deal}` are your own ids. A design, a proposal and a
paper have the studio's ids: read the deal first, and it names them. Each field is in
`packages/contracts/openapi/studio-product.json`.

| Call | Gives |
|---|---|
| `GET /v1/companies/{company}/deals/{deal}` | The site, the designs, the proposals, and what the customer asked |
| `GET …/deals/{deal}/designs/{design}?version=` | The signs, the versions, the papers, and the energy and BOM of one version (the newest without `version`) |
| `GET …/deals/{deal}/proposals/{proposal}` | The price, the cost and the payment parts of each version, and what the customer answered |
| `GET …/proposals/{proposal}/pdf?version=` | The PDF of one version |
| `GET …/designs/{design}/files/{paper}?as=` | A file of one paper. `as`: `pdf`, or `excel` for a BOM, or `dxf`, `png` with `sheet=` and `program` with `name=` for drawings |

- **Keep an answer only when its `readAt` is newer than the one you have.** Two reads can cross each other.
- **Do not show `cost` and `margin` to a viewer.** The same goes for a BOM paper with `withRates: true`.
- **`download: null` means "not ready yet".** Ask again after some seconds. A file's address works for 5 minutes, and a
  picture's too: keep a copy of the file, not its address.
- **`version: null` on a proposal is a draft.** It has no price yet.
- **Take a word that you do not know as plain text.** The lists of words grow.
- A read changes nothing in the studio, and it works for a paused company.
- 401: the key is wrong. 404: you have no such company, deal, design, proposal, version or file.
  422: a person must first repair something in the studio, and the message says what. Do not ask again until then.

## For who changes this package

The messages are types in `packages/contracts/src/studio-app/frame.ts`, and only types may come from there
(`studio-connect-stands-alone`). Products and the studio are released apart: a new message must be one that
an old side can drop.
