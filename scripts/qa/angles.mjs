// Angle landing pages (/go/<slug>). node angles.mjs <base> <shopifyMockBase|-> <klaviyoMockBase|->
// With a Shopify mock: pre-order flow + order attribution. Without: waitlist fallback tagged with the angle.
import { chromium } from "playwright";
const [base, shopMock, kMock] = process.argv.slice(2);
const shop = shopMock && shopMock !== "-";
const b = await chromium.launch(); const res = []; const errs = [];
const ok = (n, c, x = "") => res.push(`${c ? "PASS" : "FAIL"}  ${n}${x ? "  — " + x : ""}`);
const mk = async (vp) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on("pageerror", (e) => errs.push(e.message)); return p; };
const ANGLES = { "no-can": /no can\.\s*no cup\.\s*no water\./i, "day-isnt-done": /the day\s*isn.t done\./i, "not-done-yet": /not done\s*yet\./i, "40mg": /40 mg\.\s*no guesswork\./i };
for (const [slug, re] of Object.entries(ANGLES)) for (const [n, vp] of [["390", { width: 390, height: 844 }], ["1440", { width: 1440, height: 900 }]]) {
  const p = await mk(vp); const r = await p.goto(`${base}/go/${slug}`, { waitUntil: "networkidle" });
  ok(`${slug} ${n} 200`, r.status() === 200);
  ok(`${slug} ${n} headline`, re.test(await p.locator('[data-testid="angle-headline"]').innerText()));
  const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(`${slug} ${n} no sideways scroll`, over <= 0, String(over));
  const cta = await p.locator("section a.btn-pink").first().boundingBox(); ok(`${slug} ${n} buy button visible without scrolling`, cta && cta.y + cta.height <= vp.height, String(cta && Math.round(cta.y)));
  const txt = await p.locator("body").innerText(); ok(`${slug} ${n} facts: 40 mg, no 50 mg / B6`, /40 mg/i.test(txt) && !/50 mg|B6/i.test(txt));
  ok(`${slug} ${n} noindex`, (await p.locator('meta[name="robots"]').getAttribute("content"))?.includes("noindex"));
  await p.context().close();
}
ok("unknown angle is 404", (await fetch(`${base}/go/nope`)).status === 404);
if (shop) {
  const p = await mk({ width: 1440, height: 900 });
  await p.goto(`${base}/go/day-isnt-done?utm_source=meta&utm_campaign=angle-test&utm_content=ad3`, { waitUntil: "networkidle" });
  const prices = await p.locator('[data-testid="buy-offers"] [data-price]').allInnerTexts(); ok("Shopify prices on the angle page, 1 or 2 boxes only", prices.join(",") === "$41,$72", prices.join(","));
  await p.locator('[data-testid="buy-offers"] button').nth(1).click();
  await p.click('[data-testid="buy-preorder"]'); await p.waitForSelector('[data-testid="bag-line"]', { timeout: 8000 }).catch(() => null);
  ok("pre-order opens the bag with the 2-box bundle", /everyday|2 boxes/i.test(await p.locator('[data-testid="bag"]').innerText()));
  await p.click('[data-testid="bag"] [data-testid="bag-checkout"]'); await p.waitForURL("**/checkout-mock/**", { timeout: 10000 }).catch(() => null);
  const last = await (await fetch(shopMock + "/__last")).json();
  const attrs = Object.fromEntries((last.attributes ?? []).map((a) => [a.key, a.value]));
  ok("order tagged with the angle", attrs.angle === "day-isnt-done", JSON.stringify(attrs));
  ok("order carries the ad's utm tags", attrs.utm_source === "meta" && attrs.utm_campaign === "angle-test" && attrs.utm_content === "ad3");
  ok("cart is for a US buyer, one-time", last.buyerIdentity?.countryCode === "US" && !last.lines.some((l) => l.sellingPlanId), JSON.stringify(last.lines));
  await p.context().close();
  // product page
  const q = await mk({ width: 390, height: 844 });
  await q.goto(`${base}/products/energy-strips?utm_source=ig`, { waitUntil: "networkidle" });
  ok("pdp: 1 box preselected at $41", (await q.locator('[data-testid="pdp-price"]').innerText()) === "$41");
  await q.locator('[data-testid="pdp-offers"] button').nth(1).click(); ok("pdp: 2 boxes → $72", (await q.locator('[data-testid="pdp-price"]').innerText()) === "$72");
  ok("pdp: saving is real (2 × $41 − $72)", (await q.locator('[data-testid="pdp-save"]').innerText()).toLowerCase().startsWith("save $10"));
  ok("pdp: no ratings, customer counts or gifts", !/★|customers|free gift|\/5/i.test(await q.locator("main").innerText()));
  ok("pdp: no ON Tag or subscription", !/ON Tag|ON Repeat/i.test(await q.locator("main").innerText()));
  const ov = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok("pdp: no sideways scroll on a phone", ov <= 0, String(ov));
  await q.locator('[data-testid="pdp-offers"] button').first().click(); ok("pdp: 1 box → $41, no saving badge", (await q.locator('[data-testid="pdp-price"]').innerText()) === "$41" && (await q.locator('[data-testid="pdp-save"]').count()) === 0);
  await q.locator('[data-testid="pdp-add"]').click(); await q.waitForSelector('[data-testid="bag-line"]', { timeout: 8000 }).catch(() => null);
  ok("pdp: pre-order opens the bag", /1 box|the intro/i.test(await q.locator('[data-testid="bag"]').innerText()));
  await q.click('[data-testid="bag"] [data-testid="bag-checkout"]'); await q.waitForURL("**/checkout-mock/**", { timeout: 10000 }).catch(() => null);
  const l2 = await (await fetch(shopMock + "/__last")).json(); ok("pdp: order carries utm_source", (l2.attributes ?? []).some((a) => a.key === "utm_source" && a.value === "ig"), JSON.stringify(l2.attributes));
  await q.context().close();
} else {
  const p = await mk({ width: 390, height: 844 });
  await p.goto(`${base}/go/no-can?utm_source=meta`, { waitUntil: "networkidle" });
  ok("prelaunch: no prices shown", !(await p.locator("body").innerText()).includes("$"));
  const f = p.locator('[data-testid="waitlist-form"]'); await f.locator("input[type=email]").fill("angle@test.com"); await f.locator("input[type=checkbox]").check(); await f.locator("button[type=submit]").click();
  await p.waitForSelector('[data-testid="waitlist-done"]', { timeout: 8000 }).catch(() => null);
  ok("prelaunch: signup works", (await p.locator('[data-testid="waitlist-done"]').count()) === 1);
  if (kMock && kMock !== "-") { const c = await (await fetch(kMock + "/__calls")).json(); const imp = c.filter((x) => x.url === "/api/profile-import").pop(); ok("signup tagged with the angle", imp?.body.data.attributes.properties.angle === "no-can" && imp?.body.data.attributes.properties.stillon_source === "angle-no-can", JSON.stringify(imp?.body.data.attributes.properties)); }
  await p.context().close();
}
ok("no page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
console.log(res.join("\n")); console.log(`\n${res.filter((r) => r.startsWith("PASS")).length}/${res.length} pass`);
await b.close();
