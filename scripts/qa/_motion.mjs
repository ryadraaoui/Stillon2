import { chromium } from "playwright";
const b = await chromium.launch(); const out = process.argv[2];
for (const [n, vp] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]]) {
  const c = await b.newContext({ viewport: vp }); const p = await c.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("http://localhost:3003/", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${n}-hero-0.png` });
  await p.waitForTimeout(1800); await p.screenshot({ path: `${out}/${n}-hero-1.png` });
  const top = await p.evaluate(() => document.querySelector("[data-sleeve]").closest("section").getBoundingClientRect().top + scrollY);
  for (const [k, off] of [["a", vp.height * 0.7], ["b", vp.height * 0.55], ["c", vp.height * 0.4], ["d", vp.height * 0.2]]) {
    await p.evaluate(y => window.scrollTo(0, y), top - off); await p.waitForTimeout(1300); await p.screenshot({ path: `${out}/${n}-drawer-${k}.png` });
  }
  console.log(n, errs);
  await c.close();
}
const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }); const p = await c.newPage(); await p.goto("http://localhost:3003/", { waitUntil: "networkidle" });
const top = await p.evaluate(() => document.querySelector("[data-sleeve]").closest("section").getBoundingClientRect().top + scrollY); await p.evaluate(y => window.scrollTo(0, y), top - 100); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/rm-drawer.png` });
await b.close();
