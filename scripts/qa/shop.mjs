// Shopify-mode tests against the mock Storefront API (scripts/qa/mock-shopify.mjs). node shop.mjs <base> <mockBase>
// Runs with the full offer switched on (NEXT_PUBLIC_OFFERS=intro,everyday,stockup) or the default (intro,everyday).
import { chromium } from "playwright";
const base = process.argv[2], mock = process.argv[3]; const b = await chromium.launch(); const res = []; const errs = [];
const ok = (n, c, x = "") => res.push(`${c ? "PASS" : "FAIL"}  ${n}${x ? "  — " + x : ""}`);
const lastCart = async () => (await fetch(mock + "/__cart")).json();
const mk = async (vp) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on("pageerror", e => errs.push(e.message)); return p; };
const D = { width: 1440, height: 900 }, M = { width: 390, height: 844 };
const settle = (p) => p.waitForFunction(() => document.querySelector('[data-testid="bag"]')?.getAttribute("aria-busy") === "false", null, { timeout: 8000 }).catch(() => null);

// --- homepage shop block → cart → quantity → persistence → checkout
{ const p = await mk(D); await p.goto(base + "/?utm_source=qa", { waitUntil: "load" }); await p.waitForTimeout(900);
  const o = p.locator('[data-testid="buy-offers"]'); await o.scrollIntoViewIfNeeded();
  const prices = await o.locator("[data-price]").allInnerTexts();
  ok("home: prices come from Shopify ($41, $72…), not the preview config", prices[0] === "$41" && prices[1] === "$72", prices.join(","));
  const total = () => p.locator('[data-testid="buy-total"]').innerText();
  ok("home: 2 boxes preselected at $72", await total() === "$72", await total());
  ok("home: saving shown is real arithmetic (2 × $41 − $72)", /save \$10/i.test(await o.innerText()));
  ok("home: no 'most picked' or invented popularity", !/most picked|best ?seller|popular/i.test(await p.locator("main").innerText()));
  ok("home: pre-order terms next to the button", /cancel for a full refund/i.test(await p.locator("#buy").innerText()));
  ok("header: Cart with a count of 0", /cart\s*0/i.test(await p.locator('[data-testid="bag-button"]').innerText()));
  ok("hero CTA reads Get yours", /get yours/i.test(await p.locator("main section").first().innerText()) && !/get early access/i.test(await p.locator("main").innerText()));
  ok("homepage has no signup form in shop mode", await p.locator("main form").count() === 0);

  await p.locator('[data-testid="buy-preorder"]').click(); await p.waitForSelector('[data-testid="bag-line"]', { timeout: 8000 }).catch(() => null); await settle(p);
  const bag = p.locator('[data-testid="bag"]');
  ok("cart: opens on the site after Pre-order, no redirect", await bag.isVisible() && p.url().startsWith(base) && await bag.locator('[data-testid="bag-line"]').count() === 1);
  ok("cart: line and subtotal are Shopify's ($72 for 2 boxes)", /2 boxes/i.test(await bag.innerText()) && await bag.locator('[data-testid="bag-subtotal"]').innerText() === "$72", await bag.locator('[data-testid="bag-subtotal"]').innerText());
  ok("cart: pre-order terms before checkout", /pre-order\./i.test(await bag.innerText()));
  ok("cart: checkout link is the cart's own Shopify checkoutUrl", /\/checkout-mock\/c\d+/.test(await bag.locator('[data-testid="bag-checkout"]').getAttribute("href")));
  const sent = await lastCart(); ok("cart: created in Shopify for a US buyer with the utm tag", sent.buyerIdentity?.countryCode === "US" && sent.attributes?.some((a) => a.key === "utm_source" && a.value === "qa"), JSON.stringify(sent.attributes));
  await bag.locator('button[aria-label="Increase quantity"]').click(); await settle(p);
  ok("cart: quantity 2 → Shopify subtotal $144", await bag.locator('[data-testid="bag-subtotal"]').innerText() === "$144" && (await lastCart()).lines[0].quantity === 2);
  // double tap: two quick + presses must not race (queue + disabled while busy)
  await bag.locator('button[aria-label="Increase quantity"]').click(); await bag.locator('button[aria-label="Increase quantity"]').click({ timeout: 1500 }).catch(() => {}); await settle(p);
  const q3 = (await lastCart()).lines[0].quantity; ok("cart: fast taps stay consistent with Shopify", ["$216", "$288"].includes(await bag.locator('[data-testid="bag-subtotal"]').innerText()) && (await bag.locator("output").first().innerText()) === String(q3), `${q3}`);
  await p.keyboard.press("Escape"); await p.waitForTimeout(500);
  ok("cart: Escape closes; header shows the count", !(await bag.isVisible().catch(() => false)) || (await p.locator('[data-testid="bag-button"]').innerText()).includes(String(q3)));
  await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1200);
  ok("cart: survives a reload (read back from Shopify)", (await p.locator('[data-testid="bag-button"]').innerText()).includes(String(q3)));
  await p.goto(base + "/products/energy-strips", { waitUntil: "load" }); await p.waitForTimeout(1000);
  ok("cart: same cart on another page", (await p.locator('[data-testid="bag-button"]').innerText()).includes(String(q3)));
  await p.locator('[data-testid="bag-button"]').click(); await p.waitForTimeout(500);
  const [r1] = await Promise.all([p.waitForRequest(r => r.url().includes("/checkout-mock/"), { timeout: 8000 }).catch(() => null), p.locator('[data-testid="bag-checkout"]').click()]);
  ok("checkout: goes to Shopify's hosted checkout", !!r1, r1?.url());
  await p.goto(base + "/", { waitUntil: "load" }); await p.waitForTimeout(1000); await p.locator('[data-testid="bag-button"]').click(); await p.waitForTimeout(400);
  await p.locator('[data-testid="bag"] button:has-text("Remove")').first().click(); await settle(p);
  ok("cart: removing the last line shows the empty state", /nothing in here/i.test(await p.locator('[data-testid="bag"]').innerText()) && await p.locator('[data-testid="bag-checkout"]').count() === 0);
  ok("cart: empty state links to N°01", await p.locator('[data-testid="bag"] a:has-text("Explore N°01")').count() === 1);
  await p.keyboard.press("Escape");

  const api = async (data) => (await p.request.post(base + "/api/shopify/cart", { data })).status();
  ok("cart API: unknown bundle → 400", await api({ action: "add", offer: "mega" }) === 400);
  ok("cart API: quantity above 5 → 400", await api({ action: "add", offer: "intro", quantity: 9 }) === 400);
  ok("cart API: forged cart id → 400", await api({ action: "add", offer: "intro", cartId: "https://evil" }) === 400);
  ok("cart API: unknown action → 400", await api({ action: "pay" }) === 400);
  const legacy = async (data) => (await p.request.post(base + "/api/shopify/checkout", { data })).status();
  ok("legacy checkout API still validates (unknown bundle → 400)", await legacy({ offer: "mega" }) === 400);
  const sh = await p.goto(base + "/shipping", { waitUntil: "load" }); ok("shipping page: calculated at checkout", /calculated at checkout/i.test(await p.locator("article").innerText()), String(sh.status()));
  await p.context().close(); }

// --- Make it two: 1 box → upgrade to the 2-box bundle at Shopify's price
{ const p = await mk(D); await p.goto(base + "/products/energy-strips", { waitUntil: "load" }); await p.waitForTimeout(800);
  await p.locator('[data-testid="pdp-offers"] button').first().click(); await p.locator('[data-testid="pdp-add"]').click(); await p.waitForSelector('[data-testid="bag-line"]', { timeout: 8000 }).catch(() => null); await settle(p);
  const up = p.locator('[data-testid="upsell"]');
  ok("upsell: offered for a single 1-box line, with the real difference and saving", await up.count() === 1 && /\$31 more/.test(await up.innerText()) && /save \$10/i.test(await up.innerText()), await up.innerText().catch(() => "none"));
  await up.locator("button").click(); await settle(p);
  ok("upsell: line becomes 2 boxes, subtotal $72 from Shopify", /2 boxes/i.test(await p.locator('[data-testid="bag"]').innerText()) && await p.locator('[data-testid="bag-subtotal"]').innerText() === "$72" && await p.locator('[data-testid="upsell"]').count() === 0);
  await p.context().close(); }

// --- phone
{ const p = await mk(M); await p.goto(base + "/", { waitUntil: "load" }); await p.waitForTimeout(900); const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok("mobile: no horizontal overflow in shop mode", w[0] <= w[1], w.join(">"));
  await p.locator('[data-testid="buy-preorder"]').scrollIntoViewIfNeeded(); await p.locator('[data-testid="buy-preorder"]').click(); await p.waitForSelector('[data-testid="bag-line"]', { timeout: 8000 }).catch(() => null); await settle(p); await p.waitForTimeout(500);
  const bw = await p.locator('[data-testid="bag"]').boundingBox(); ok("mobile: cart fills the screen with Checkout visible", bw.x >= 0 && bw.x + bw.width <= 390 && await p.locator('[data-testid="bag-checkout"]').isVisible(), JSON.stringify(bw));
  ok("mobile: page behind the cart can't scroll", await p.evaluate(() => document.documentElement.style.overflow === "hidden"));
  if (process.env.SHOT_DIR) await p.screenshot({ path: process.env.SHOT_DIR + "/m-bag.png" }); await p.context().close(); }
console.log(res.join("\n")); console.log("FAILED:", res.filter(r => r.startsWith("FAIL")).length, "/", res.length); console.log("PAGE ERRORS:", errs.length ? [...new Set(errs)].slice(0, 5) : "none"); await b.close();
