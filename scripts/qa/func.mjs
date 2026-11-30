// Functional QA against a running server. node func.mjs <base> <mode: prelaunch|live>
import { chromium } from "playwright";
const base = process.argv[2], mode = process.argv[3];
const b = await chromium.launch(); const res = []; const errs = [];
const ok = (name, cond, extra = "") => res.push(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
const page = async (vp, rm = false) => { const c = await b.newContext({ viewport: vp, reducedMotion: rm ? "reduce" : "no-preference" }); const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text())); p.on("response", r => r.status() >= 400 && !r.url().includes("/nope") && !r.url().includes("/api/") && errs.push(r.status() + " " + r.url())); return p; };
const D = { width: 1440, height: 900 }, M = { width: 390, height: 844 };

// --- overflow + broken images + links on every page, both viewports
for (const [vn, vp] of [["small-mobile", { width: 320, height: 640 }], ["mobile", M], ["large-mobile", { width: 430, height: 932 }], ["tablet", { width: 820, height: 1180 }], ["desktop", D], ["wide", { width: 1920, height: 1080 }]]) for (const path of ["/", "/products/energy-strips", "/story", "/faq", "/privacy", "/terms", "/shipping", "/nope"]) {
  const p = await page(vp); const r = await p.goto(base + path, { waitUntil: "networkidle" });
  ok(`${vn} ${path} status`, path === "/nope" ? r.status() === 404 : r.status() === 200, String(r.status()));
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 700) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
  await p.waitForTimeout(800);
  const o = await p.evaluate(() => { const w = window.innerWidth; const bad = [...document.querySelectorAll("main *, footer *, header *")].filter(e => { if (e.closest(".hscroll, [data-pin], [data-row], [data-clip], .box3d, .sachet")) return false; const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 2 || r.left < -2); }).slice(0, 4).map(e => e.tagName + "." + String(e.className).slice(0, 50)); return bad; });
  ok(`${vn} ${path} no horizontal overflow`, o.length === 0, o.join(" | "));
  const imgs = await p.evaluate(async () => { const u = [...new Set([...document.images].map(i => i.currentSrc || i.src).filter(Boolean))]; const bad = []; for (const x of u) { const r = await fetch(x); if (!r.ok) bad.push(x + " " + r.status); } return bad; });
  ok(`${vn} ${path} images loaded`, imgs.length === 0, imgs.join(","));
  if (vn === "desktop" && path !== "/nope") {
    const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href")))]);
    for (const h of hrefs) { if (!h.startsWith("/") && !h.startsWith("#")) { ok(`link ${h} is internal`, false); continue; }
      const [pp, hash] = h.split("#"); const q = await b.newContext().then(c => c.newPage()); const rr = await q.goto(base + (pp || path)); let good = rr.status() === 200;
      if (good && hash) good = await q.evaluate(id => !!document.getElementById(id), hash); ok(`link ${h} resolves`, good); await q.context().close(); }
    const h1 = await p.evaluate(() => document.querySelectorAll("h1").length); ok(`${path} single h1`, h1 === 1, String(h1));
    const alt = await p.evaluate(() => [...document.images].filter(i => !i.hasAttribute("alt")).length); ok(`${path} all images have alt`, alt === 0);
  }
  await p.context().close();
}
// --- desktop nav + anchor
{ const p = await page(D); await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.click('nav[aria-label="Primary"] a:has-text("Our story")'); await p.waitForURL("**/story"); ok("nav → story", true);
  if (mode === "prelaunch") {
  await p.click('header a:has-text("Get early access")'); await p.waitForURL("**/#buy"); await p.waitForTimeout(2500);
  const top = await p.evaluate(() => document.getElementById("buy").getBoundingClientRect().top); ok("header CTA lands on the buy section", top >= 0 && top < 340, String(Math.round(top)));
  const forms = await p.evaluate(() => document.querySelectorAll("main form").length); ok("homepage has exactly one signup form", forms === 1, String(forms));
  } else { await p.goto(base + "/", { waitUntil: "networkidle" }); }
  const secs = await p.evaluate(() => document.querySelectorAll("main section").length); ok("homepage has eight short sections", secs === 8, String(secs));
  const ctas = await p.evaluate(() => [...document.querySelectorAll("a.btn, button.btn")].map(e => e.textContent.trim().toLowerCase())); if (mode === "prelaunch") ok("primary CTA wording is consistent", ctas.filter(c => c === "get early access").length >= 2 && !ctas.some(c => /buy now|shop now|launch list|tell me/.test(c)), ctas.join(" | "));
  await p.goto(base + "/faq", { waitUntil: "networkidle" }); const b2 = p.locator("#faq-b-2"); await b2.click(); ok("FAQ opens", await b2.getAttribute("aria-expanded") === "true"); ok("FAQ single-open", await p.locator("#faq-b-0").getAttribute("aria-expanded") === "false");
  await p.context().close(); }
// --- reduced motion
{ const p = await page(D, true); await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => ({ lenis: document.documentElement.classList.contains("lenis") }));
  ok("reduced motion: no smooth-scroll hijack", !r.lenis);
  await p.context().close(); }
// --- floating nav: material, layout, auto-hide, tone
for (const [vn, vp] of [["desktop", D], ["tablet", { width: 820, height: 1180 }], ["mobile", M], ["small-mobile", { width: 320, height: 640 }]]) { const p = await page(vp); await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(900); await p.mouse.move(vp.width / 2, vp.height - 80);
  const m = () => p.evaluate(() => { const sh = document.querySelector('[data-testid="nav-shell"]'); const el = document.querySelector('[data-testid="nav-capsule"]'); const c = el.getBoundingClientRect(); const l = document.querySelector(".nav-logo img").getBoundingClientRect(); const cs = getComputedStyle(el); const kids = [...el.querySelectorAll("a, button")].filter(e => e.getBoundingClientRect().width > 0).map(e => e.getBoundingClientRect()); const overlap = kids.some((a, i) => kids.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1)); const small = kids.filter(k => k.height < 38).length; const al = parseFloat((cs.backgroundColor.match(/[\d.]+\)$/) || ["1"])[0]); return { hidden: sh.dataset.hidden, pe: getComputedStyle(sh).pointerEvents, top: Math.round(c.top), bottom: Math.round(c.bottom), h: Math.round(c.height), off: Math.round(Math.abs((l.left + l.right) / 2 - innerWidth / 2)), blur: cs.backdropFilter || cs.webkitBackdropFilter, radius: cs.borderTopLeftRadius, alpha: al, tone: el.dataset.tone, zones: [...el.querySelectorAll("[data-zone]")].map(z => z.dataset.tone).join(","), overlap, small, sy: Math.round(scrollY) }; });
  const wheel = async (dy) => { for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, dy / 6); await p.waitForTimeout(80); } await p.waitForTimeout(700); };
  const a = await m(); ok(`nav ${vn}: wordmark on the viewport centre line`, a.off <= 1, `${a.off}px`);
  ok(`nav ${vn}: real translucency (alpha ≤ 0.4 + backdrop blur), full pill, slim`, a.alpha <= 0.4 && /blur\(22px\)/.test(a.blur) && parseFloat(a.radius) > 100 && a.h <= 76, `${a.alpha} ${a.blur} ${a.h}px`);
  ok(`nav ${vn}: items do not collide, targets ≥ 38px`, !a.overlap && a.small === 0, JSON.stringify(a)); ok(`nav ${vn}: visible at the top`, a.hidden === "false" && a.top > 0);
  await wheel(40); const tiny = await m(); ok(`nav ${vn}: stays visible within 60px of the top`, tiny.hidden === "false", JSON.stringify([tiny.sy, tiny.hidden]));
  await wheel(900); const dn = await m(); ok(`nav ${vn}: hides completely on scroll down, not clickable`, dn.hidden === "true" && dn.bottom < -20 && dn.pe === "none", JSON.stringify([dn.sy, dn.hidden, dn.bottom, dn.pe]));
  await p.mouse.wheel(0, -4); await p.waitForTimeout(500); const jit = await m(); ok(`nav ${vn}: ignores a tiny upward nudge`, jit.hidden === "true", jit.hidden);
  await wheel(-120); const up = await m(); ok(`nav ${vn}: returns on scroll up, same size`, up.hidden === "false" && up.top === a.top && up.h === a.h && up.sy > 100, JSON.stringify([up.sy, up.hidden, up.top]));
  await wheel(600); await p.keyboard.press("Tab"); await p.keyboard.press("Tab"); await p.waitForTimeout(600); const fo = await m(); const inNav = await p.evaluate(() => !!document.activeElement.closest('[data-testid="nav-shell"]')); ok(`nav ${vn}: keyboard focus brings a hidden nav back`, inNav && fo.hidden === "false", JSON.stringify([inNav, fo.hidden]));
  await p.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); }); await p.waitForTimeout(900); const tp = await m(); ok(`nav ${vn}: always visible back at the top`, tp.hidden === "false" && tp.sy === 0);
  if (vn === "desktop") { const order = await p.evaluate(() => [...document.querySelectorAll('[data-testid="nav-capsule"] a')].map(e => e.getAttribute("aria-label") || e.textContent.trim())); ok("nav desktop: Shop, Our story | logo | FAQ, Get early access", order.join("|").startsWith("Shop|Our story|Still ON. — home|FAQ|Get early access"), order.join("|"));
    ok("nav desktop: the pink closer is marked dark for the nav", await p.evaluate(() => !!document.querySelector('main section.bg-pink[data-nav-tone="dark"]')));
    const f0 = await p.evaluate(() => Math.round(document.querySelectorAll("main section")[1].getBoundingClientRect().top + scrollY)); await p.evaluate(y => window.scrollTo(0, y + 100), f0); await p.waitForTimeout(900); await wheel(-60); const iv = await m(); ok("nav desktop: ink type over ivory", iv.tone === "light", iv.zones); }
  if (vp.width < 1024) { await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(500); await wheel(-80); const t = p.locator('button[aria-controls="mobile-menu"]'); await t.click(); await p.waitForTimeout(500); const lock = await p.evaluate(() => ({ o: document.documentElement.style.overflow, f: document.activeElement.textContent.trim(), n: document.querySelectorAll("#mobile-menu a").length, hid: document.querySelector('[data-testid="nav-shell"]').dataset.hidden })); ok(`nav ${vn}: menu locks scroll, moves focus, has 4 links, nav stays visible`, lock.o === "hidden" && lock.f.startsWith("Shop") && lock.n === 4 && lock.hid === "false", JSON.stringify(lock)); await p.keyboard.press("Escape"); await p.waitForTimeout(300); const back = await p.evaluate(() => ({ o: document.documentElement.style.overflow, f: document.activeElement.getAttribute("aria-controls") })); ok(`nav ${vn}: Escape closes, unlocks, returns focus`, back.o === "" && back.f === "mobile-menu", JSON.stringify(back)); }
  await p.context().close(); }
{ const c = await b.newContext({ viewport: D, reducedMotion: "reduce" }); const p = await c.newPage(); await p.goto(base + "/", { waitUntil: "networkidle" }); const d = await p.evaluate(() => getComputedStyle(document.querySelector('[data-testid="nav-shell"]')).transitionDuration); ok("nav: reduced motion makes hide/show immediate", d === "0s", d); await c.close(); }
// --- touch: the product gallery is a native swipe row
{ const p = await page(M); await p.goto(base + "/products/energy-strips", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  const r = await p.evaluate(async () => { const t = document.querySelector("main [data-row]"); t.scrollIntoView(); t.scrollLeft = t.clientWidth * 2; await new Promise(x => setTimeout(x, 500)); return { ox: getComputedStyle(t).overflowX, snap: getComputedStyle(t).scrollSnapType, left: t.scrollLeft }; });
  ok("mobile: product gallery swipes natively with snap", r.ox === "auto" && r.snap.includes("x") && r.left > 100, JSON.stringify(r));
  await p.context().close(); }
// --- mobile menu
{ const p = await page(M); await p.goto(base + "/", { waitUntil: "networkidle" });
  const t = p.locator('button[aria-controls="mobile-menu"]'); await t.click(); await p.waitForTimeout(900);
  ok("mobile menu opens", await t.getAttribute("aria-expanded") === "true"); await p.keyboard.press("Escape"); await p.waitForTimeout(300); ok("mobile menu closes on ESC", await t.getAttribute("aria-expanded") === "false");
  await t.click(); await p.waitForTimeout(900); await p.click('#mobile-menu a:has-text("Shop")'); await p.waitForURL("**/products/energy-strips"); await p.waitForTimeout(600);
  ok("mobile menu navigates + closes", await t.getAttribute("aria-expanded") === "false");
  await p.context().close(); }
// --- PDP gallery
{ const p = await page(D); await p.goto(base + "/products/energy-strips", { waitUntil: "networkidle" });
  await p.click('[role="tab"][aria-label="Photo 3"]'); ok("PDP photo thumbnails switch the main photo", await p.locator('[role="tab"][aria-label="Photo 3"]').getAttribute("aria-selected") === "true");
  ok("PDP: five product photos, product first", await p.locator('[aria-label="Product photos"] img').count() === 5 && /box/i.test(await p.locator('[aria-label="Product photos"] img').first().getAttribute("alt")));
  await p.context().close(); }
if (mode === "prelaunch") {
  const p = await page(D); await p.goto(base + "/products/energy-strips", { waitUntil: "networkidle" });
  ok("prelaunch: no price shown", await p.locator('[data-testid="price"]').count() === 0); ok("prelaunch: header shows Launch list, no cart", await p.locator('[data-testid="cart-count"]').count() === 0);
  // --- V4 positioning and claims
  { const q = await page(D); await q.goto(base + "/", { waitUntil: "load" }); await q.waitForTimeout(700); const hero = await q.locator("main section").first().innerText();
    ok("hero: says what it is, the dose, and no water", /caffeine,\s+without\s+the can/i.test(hero) && /40 mg caffeine/i.test(hero) && /no water/i.test(hero), hero.slice(0, 160).replace(/\n/g, " | "));
    const len = await q.evaluate(() => document.querySelector("main").innerText.split(/\s+/).length); ok("homepage stays short (under 450 words)", len < 450, String(len));
    const rs = await q.evaluate(() => [...document.querySelectorAll('[data-testid="reasons"] h3')].map(h => h.textContent.trim())); ok("reasons: four, no water / no sugar / 40 mg / pocket", rs.length === 4 && /no water/i.test(rs[0]) && /no sugar/i.test(rs[1]) && /40 mg/i.test(rs[2]) && /pocket/i.test(rs[3]), rs.join(" | "));
    ok("buy heading in prelaunch: Be first in line.", /be first in line\./i.test(await q.locator("#buy").innerText()));

    const banned = /no crash|no jitter|jitter-free|zero sugar|sugar[- ]free|instant energy|faster than coffee|clinically|lab[- ]tested|third[- ]party|certified|gmp|doctor|bestseller|most popular|\d[\d,]*\+? (customers|reviews)|★|healthier/i;
    for (const path of ["/", "/products/energy-strips", "/story", "/faq"]) { await q.goto(base + path, { waitUntil: "load" }); await q.waitForTimeout(700); const t = await q.locator("body").innerText(); const hit = t.match(banned); ok(`claims ${path}: no unverified claim or invented proof`, !hit, hit ? hit[0] : ""); }
    await q.goto(base + "/products/energy-strips", { waitUntil: "load" }); await q.waitForTimeout(700); const use = await q.locator('[data-testid="usage"]').textContent(); ok("product page: formula per final label", /caffeine 40 mg/i.test(use) && /l-theanine 40 mg/i.test(use) && /b12 2\.4 mcg/i.test(use) && /no sugar/i.test(use) && !/b6|50 mg/i.test(use), use);
    // the product page no longer carries the comparison table or the benefits block (simplified, 2026-11-30)

    await q.goto(base + "/story", { waitUntil: "load" }); await q.waitForTimeout(700); ok("story: leads with why it exists", /caffeine,\s+without the can/i.test(await q.locator("h1").innerText()));
    const ev = await q.evaluate(async () => { const got = []; window.addEventListener("stillon:track", e => got.push(e.detail.event + ":" + e.detail.copy_variant)); return got; }); void ev; await q.context().close(); }
  await p.goto(base + "/products/energy-strips", { waitUntil: "networkidle" }); ok("prelaunch status is shown", /first access/i.test(await p.locator("main").innerText()) && await p.locator('[data-testid="waitlist-form"]').count() === 1);
  await p.goto(base + "/", { waitUntil: "networkidle" }); const o = p.locator("#buy"); await o.scrollIntoViewIfNeeded();
  const mail = `qa-${Date.now()}@example.com`; const f = o.locator("form"); let sent = null; p.on("request", r => { if (r.url().includes("/api/notify") && r.method() === "POST") sent = r.postDataJSON(); });
  await f.locator('input[type=email]').fill("not-an-email"); await f.locator("button[type=submit]").click(); await p.waitForTimeout(300); ok("signup: invalid email blocked", sent === null);
  await f.locator('input[type=email]').fill(mail); await f.locator("button[type=submit]").click(); await p.waitForTimeout(400); ok("signup: blocked without consent", sent === null);
  await f.locator('input[type=checkbox]').check(); await f.locator("button[type=submit]").click(); await p.waitForSelector('#buy [data-testid="waitlist-done"]', { timeout: 8000 }).catch(() => {});
  ok("signup: confirmation shown", /you’re/i.test(await o.locator('[data-testid="waitlist-done"]').innerText().catch(() => "")));
  ok("signup: captures source home and consent", sent && sent.source === "home" && sent.consent === true, JSON.stringify(sent));
  const api = await p.request.post(base + "/api/notify", { data: { email: "bad", consent: true } }); ok("signup API rejects bad email (400)", api.status() === 400);
  const api2 = await p.request.post(base + "/api/notify", { data: { email: "ok@example.com" } }); ok("signup API requires consent (400)", api2.status() === 400);
  const api3 = await p.request.post(base + "/api/notify", { data: { email: "ok@example.com", consent: true, offer: "intro", purchaseType: "repeat", interval: 30 } }); ok("signup API refuses ON Repeat. on The Intro (400)", api3.status() === 400);
  const api4 = await p.request.post(base + "/api/notify", { data: { email: "ok@example.com", consent: true, offer: "mega" } }); ok("signup API refuses an unknown offer (400)", api4.status() === 400);
  await p.route("**/api/notify", r => r.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ error: "We couldn't add you just now. Please try again." }) })); await p.goto(base + "/", { waitUntil: "networkidle" }); const o3 = p.locator("#buy"); await o3.scrollIntoViewIfNeeded(); await o3.locator('input[type=email]').fill("x@example.com"); await o3.locator('input[type=checkbox]').check(); await o3.locator("form button[type=submit]").click(); await p.waitForSelector('#buy [role="alert"]', { timeout: 5000 }).catch(() => {}); ok("signup: server error is shown, form stays usable", await o3.locator('[role="alert"]').count() === 1 && await o3.locator("form button[type=submit]").isEnabled()); await p.unroute("**/api/notify");

  const co = await p.request.post(base + "/api/checkout", { data: { quantity: 1 } }); ok("checkout API refuses without Stripe (503)", co.status() === 503);
  await p.goto(base + "/checkout/success?session_id=cs_test_fake"); ok("success page does not confirm unverified order", (await p.locator("h1").innerText()).toLowerCase().includes("can’t confirm"));
  await p.context().close();
} else {
  const p = await page(D); await p.goto(base + "/products/energy-strips", { waitUntil: "networkidle" });
  ok("live: price from Stripe shown", (await p.locator('[data-testid="price"]').first().innerText()).includes("$"), await p.locator('[data-testid="price"]').first().innerText());
  await p.click('button[aria-label="Increase quantity"]'); await p.click('button:has-text("Add to cart")'); await p.waitForTimeout(900);
  ok("cart drawer opens", await p.locator('[role="dialog"][aria-label="Your cart"]').isVisible()); ok("cart count = 2", await p.locator('[data-testid="cart-count"]').innerText() === "2");
  const sub1 = await p.locator('[data-testid="subtotal"]').innerText(); await p.locator('[role="dialog"] button[aria-label="Increase quantity"]').click(); const sub2 = await p.locator('[data-testid="subtotal"]').innerText(); ok("subtotal updates with quantity", sub1 !== sub2, `${sub1} → ${sub2}`);
  await p.keyboard.press("Escape"); await p.waitForTimeout(700); await p.reload({ waitUntil: "networkidle" }); ok("cart persists across reload", await p.locator('[data-testid="cart-count"]').innerText() === "3");
  await p.click('header button:has-text("Cart")'); await p.waitForTimeout(700);
  const [req] = await Promise.all([p.waitForRequest(r => r.url().includes("/checkout-mock/")), p.click('[role="dialog"] button:has-text("Checkout")')]).catch(() => [null]);
  ok("checkout redirects to the session URL returned by Stripe", !!req, req?.url());
  const bad = await p.request.post(base + "/api/checkout", { data: { quantity: 99 } }); ok("checkout API validates quantity (400)", bad.status() === 400);
  await p.goto(base + "/checkout/success?session_id=cs_test_paid", { waitUntil: "networkidle" }); await p.waitForTimeout(500); ok("success page confirms a paid session", (await p.locator("h1").innerText()).toLowerCase().includes("you’re on")); ok("cart cleared after paid order", await p.locator('[data-testid="cart-count"]').innerText() === "0");
  await p.goto(base + "/checkout/success?session_id=cs_test_unpaid"); ok("success page refuses an unpaid session", (await p.locator("h1").innerText()).toLowerCase().includes("can’t confirm"));
  await p.goto(base + "/products/energy-strips?checkout=cancelled"); ok("cancel notice shown", await p.locator('text=Checkout cancelled').count() === 1);
  await p.context().close();
}
console.log(res.join("\n")); console.log("FAILED:", res.filter(r => r.startsWith("FAIL")).length, "/", res.length); console.log("CONSOLE ERRORS:", errs.length ? [...new Set(errs)].slice(0, 8) : "none");
await b.close();
