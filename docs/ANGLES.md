# Ad angle pages

Four landing pages, one per ad angle. Every ad links to exactly one of them, so we can see which angle sells before
spending more. Same product and checkout; only the message and picture change. Content: `src/config/angles.ts`.

| Angle | Question it answers | Page |
| --- | --- | --- |
| No can. No cup. No water. | Why switch? | `/go/no-can` |
| The day isn't done. | When do I need it? | `/go/day-isnt-done` |
| Not done yet. | Who am I when I use it? | `/go/not-done-yet` |
| 40 mg. No guesswork. | Why trust the product? | `/go/40mg` |

Ad link format: `https://www.stillonn.com/go/no-can?utm_source=meta&utm_medium=paid&utm_campaign=angle-test&utm_content=<ad name>`

## Reading the results

- **Shopify orders**: each order carries the angle and utm_* as cart attributes (order page → "Additional details").
  Shopify admin → Orders, filter or export, group by `angle`.
- **Signups** (when Shopify is off): Klaviyo profile properties `angle`, `stillon_source = angle-<slug>`, utm_*.
- Pages are `noindex` so only ad traffic lands on them.

## Pre-orders in Shopify

1. For each bundle product: Inventory → **Continue selling when out of stock** (or set the stock you'll receive).
2. Set `NEXT_PUBLIC_PREORDER_SHIPS` in Vercel, e.g. `in mid-January`. Until it's set the page says
   "We email your ship date as soon as the stock lands." US rules (FTC Mail Order Rule) expect a ship date
   you can meet, or shipping within 30 days, plus a cancel-and-refund option if it slips. Set a date before ads run.
3. The page promises: if delayed, the customer can cancel for a full refund. Keep the store's refund policy consistent.

## Test

`node scripts/qa/angles.mjs <base> <shopifyMock|-> <klaviyoMock|->` (see docs/SHOPIFY.md and docs/WAITLIST.md for the mocks).
