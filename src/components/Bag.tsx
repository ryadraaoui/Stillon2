"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FREE_SHIPPING_US, money, offerConfig, type Interval, type OfferId, type PurchaseType } from "@/config/offers";
import { demoShop, launchState, SHIPS } from "@/config/launch";
import { track } from "@/lib/track";
import { readAttribution } from "@/lib/attribution";
import { useCart } from "./Cart";
import { getLenis } from "./SmoothScroll";
import boxShot from "@/assets/product/box-3q.webp";

/**
 * The cart. It lives in Shopify (Storefront Cart API); this browser keeps only the cart id, so a reload, another page
 * or a return from checkout all show the same cart. Every number shown here is Shopify's (line prices, subtotal), and
 * Checkout goes to the cart's own Shopify checkoutUrl. Changes are sent one at a time, so fast taps can't race.
 */
type CartLine = { id: string; offer: OfferId | null; quantity: number; unit: number; total: number };
type ShopCart = { id: string; checkoutUrl: string; totalQuantity: number; subtotal: number; currency: string; lines: CartLine[] };
type AddInput = { offer: OfferId; quantity?: number; type?: PurchaseType; interval?: Interval | null };
type Ctx = { cart: ShopCart | null; count: number; isOpen: boolean; busy: boolean; error: string | null; open: () => void; close: () => void; add: (l: AddInput) => Promise<void> };
const BagCtx = createContext<Ctx | null>(null);
export const useBag = () => {
  const c = useContext(BagCtx);
  if (!c) throw new Error("useBag outside BagProvider");
  return c;
};
const KEY = "stillon.cart.id";
const MAX = 5;
const readId = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const writeId = (id: string | null) => {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
    localStorage.removeItem("stillon.bag.v1"); // the old browser-only bag, retired
  } catch {}
};

async function callShop(body: Record<string, unknown>): Promise<ShopCart | null> {
  const res = await fetch("/api/shopify/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "We couldn't update your cart. Please try again.");
  return data.cart ?? null;
}

/**
 * Demo cart (previews without Shopify, see DEMO_SHOP): the same cart shape, kept in this browser and priced from
 * config/offers.ts, so the drawer, quantities, upsell and persistence behave as they will with Shopify.
 */
const DEMO_KEY = "stillon.demo.cart";
const readDemo = (): ShopCart | null => {
  try {
    const c = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "null");
    return c && Array.isArray(c.lines) ? c : null;
  } catch {
    return null;
  }
};
function priceDemo(lines: CartLine[]): ShopCart {
  const priced = lines
    .map((l) => {
      const o = offerConfig.offers.find((x) => x.id === l.offer);
      return o ? { ...l, unit: o.oneTimePrice, total: o.oneTimePrice * l.quantity } : null;
    })
    .filter((l): l is CartLine => !!l && l.quantity > 0);
  return {
    id: "demo",
    checkoutUrl: "/checkout/demo",
    totalQuantity: priced.reduce((n, l) => n + l.quantity, 0),
    subtotal: priced.reduce((n, l) => n + l.total, 0),
    currency: offerConfig.currency,
    lines: priced,
  };
}
async function demoCall(body: Record<string, unknown>): Promise<ShopCart | null> {
  await new Promise((r) => setTimeout(r, 120)); // feels like a network round trip, so busy states show
  let lines = [...(readDemo()?.lines ?? [])];
  const offer = body.offer as OfferId | undefined;
  if (body.action === "add" && offer) {
    const q = Math.max(1, Math.min(MAX, Number(body.quantity) || 1));
    const at = lines.findIndex((l) => l.offer === offer);
    if (at >= 0) lines[at] = { ...lines[at], quantity: Math.min(MAX, lines[at].quantity + q) };
    else lines.push({ id: `demo-${offer}`, offer, quantity: q, unit: 0, total: 0 });
  } else if (body.action === "update") {
    lines = lines.map((l) => (l.id === body.lineId ? { ...l, quantity: Math.max(0, Math.min(MAX, Number(body.quantity))) } : l));
  } else if (body.action === "remove") {
    lines = lines.filter((l) => l.id !== body.lineId);
  } else if (body.action === "swap" && offer) {
    lines = lines.filter((l) => l.id !== body.lineId && l.offer !== offer);
    lines.push({ id: `demo-${offer}`, offer, quantity: 1, unit: 0, total: 0 });
  }
  const cart = priceDemo(lines);
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(cart));
  } catch {}
  return cart;
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const { commerce, access } = useCart();
  const shop = commerce.mode === "shopify" ? commerce : null;
  const demo = !shop && demoShop(access);
  const send = demo ? demoCall : callShop;
  const [cart, setCart] = useState<ShopCart | null>(null);
  const [isOpen, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const apply = useCallback((c: ShopCart | null) => {
    setCart(c && c.lines.length ? c : c ? { ...c, lines: [] } : null);
    if (c?.id !== "demo") writeId(c?.id ?? null);
  }, []);

  /** Runs cart changes strictly one after another, with one busy flag for the whole drawer. */
  const run = useCallback(
    (fn: () => Promise<ShopCart | null>) => {
      const next = queue.current.then(async () => {
        setBusy(true);
        setError(null);
        try {
          apply(await fn());
        } catch (e) {
          setError(e instanceof Error ? e.message : "We couldn't update your cart. Please try again.");
        } finally {
          setBusy(false);
        }
      });
      queue.current = next.catch(() => {});
      return next;
    },
    [apply],
  );

  // load the saved cart (and again when the page comes back from Shopify's checkout via the back button)
  useEffect(() => {
    if (demo) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the browser-kept demo cart once
      apply(readDemo());
      return;
    }
    if (!shop) return;
    const load = () => {
      const id = readId();
      if (!id) return;
      fetch(`/api/shopify/cart?id=${encodeURIComponent(id)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && apply(d.cart ?? null))
        .catch(() => {});
    };
    load();
    const onShow = (e: PageTransitionEvent) => e.persisted && load();
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [shop, demo, apply]);

  const value = useMemo<Ctx>(
    () => ({
      cart,
      count: cart?.totalQuantity ?? 0,
      isOpen,
      busy,
      error,
      open: () => {
        setOpen(true);
        track("cart_open", { items: cart?.totalQuantity ?? 0 });
      },
      close: () => setOpen(false),
      add: async ({ offer, quantity = 1 }) => {
        setOpen(true);
        await run(() => send({ action: "add", cartId: cart?.id ?? readId(), offer, quantity, attribution: readAttribution() }));
      },
    }),
    [cart, isOpen, busy, error, run, send],
  );

  return (
    <BagCtx.Provider value={value}>
      {children}
      {(shop || demo) && <CartDrawer run={run} />}
    </BagCtx.Provider>
  );
}

function CartDrawer({ run }: { run: (fn: () => Promise<ShopCart | null>) => Promise<unknown> }) {
  const { commerce, access } = useCart();
  const shop = commerce.mode === "shopify" ? commerce : null;
  const demo = !shop && demoShop(access);
  const call = demo ? demoCall : callShop;
  const state = launchState(commerce, access);
  const { cart, isOpen, close, busy, error } = useBag();
  const panel = useRef<HTMLDivElement>(null);
  const offers = shop?.offers ?? (demo ? offerConfig.offers : []);
  const m = (n: number) => money(n, cart?.currency ?? shop?.currency ?? "USD");
  const lines = cart?.lines ?? [];
  const offerOf = (id: OfferId | null) => offers.find((o) => o.id === id);

  // "Make it two": only when a single 1-box line is in the cart, a real 2-box bundle exists, and it costs less than two singles
  const one = offers.find((o) => o.boxes === 1);
  const two = offers.find((o) => o.boxes === 2);
  const single = one && two && !lines.some((l) => l.offer === two.id) ? lines.find((l) => l.offer === one.id && l.quantity === 1) : undefined;
  const upsell = single && one && two && two.oneTimePrice < one.oneTimePrice * 2 ? { line: single, extra: two.oneTimePrice - single.unit, save: one.oneTimePrice * 2 - two.oneTimePrice, to: two.id } : null;

  // Free U.S. shipping: only a threshold Shopify really applies (env), or the proposed one on demo previews, labelled so.
  const currency = cart?.currency ?? shop?.currency ?? "USD";
  // Only a threshold that Shopify really applies (set in env once the shipping rule is live). No proposals in the cart.
  const threshold = currency === "USD" ? FREE_SHIPPING_US : null;
  const proposed = false;
  const subtotal = cart?.subtotal ?? 0;
  // the real saving in the cart: each multi-box bundle vs the same number of single boxes
  const saved = one ? lines.reduce((n, l) => { const o = offerOf(l.offer); return o && o.boxes > 1 ? n + Math.max(0, one.oneTimePrice * o.boxes - l.unit) * l.quantity : n; }, 0) : 0;
  const upsellShips = !!(upsell && threshold && subtotal < threshold && subtotal + upsell.extra >= threshold);

  // one view event per opening, so the dashboard can compare shown vs accepted
  const seen = useRef({ ship: false, up: false });
  useEffect(() => {
    if (!isOpen) {
      seen.current = { ship: false, up: false };
      return;
    }
    if (threshold && lines.length && !seen.current.ship) {
      seen.current.ship = true;
      track("shipping_progress_view", { subtotal, threshold, proposed });
    }
    if (upsell && !seen.current.up) {
      seen.current.up = true;
      track("upsell_view", { to: upsell.to });
    }
  }, [isOpen, threshold, lines.length, subtotal, proposed, upsell]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    getLenis()?.stop();
    document.documentElement.style.overflow = "hidden";
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]");
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      getLenis()?.start();
      prev?.focus?.();
    };
  }, [isOpen, close]);

  const step = "grid h-11 w-11 place-items-center text-lg font-semibold transition-colors duration-200 hover:text-pinkdeep disabled:opacity-30 disabled:hover:text-ink";
  return (
    <div className={`fixed inset-0 z-[90] ${isOpen ? "" : "pointer-events-none"}`} inert={!isOpen} data-nav-ui>
      <div className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 motion-reduce:transition-none ${isOpen ? "opacity-100" : "opacity-0"}`} onClick={close} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        aria-busy={busy}
        data-lenis-prevent
        data-testid="bag"
        className={`absolute inset-x-0 bottom-0 flex max-h-[90svh] flex-col overflow-hidden rounded-t-[20px] bg-ivory text-ink shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.35)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:inset-x-auto md:top-3 md:right-3 md:bottom-auto md:max-h-[calc(100svh-24px)] md:w-[420px] md:rounded-[16px] md:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] ${isOpen ? "translate-y-0 md:translate-x-0" : "translate-y-[calc(100%+40px)] md:translate-y-0 md:translate-x-[calc(100%+40px)]"}`}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h2 className="text-[13px] font-black tracking-[0.14em] uppercase">
            Your cart{cart?.totalQuantity ? <span className="ml-2 text-grey tabular-nums">({cart.totalQuantity})</span> : null}
          </h2>
          <button type="button" data-autofocus onClick={close} className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-[20px] leading-none transition-colors hover:bg-ink/6" aria-label="Close cart">
            ×
          </button>
        </div>

        {threshold && lines.length > 0 ? <ShippingProgress subtotal={subtotal} threshold={threshold} proposed={proposed} m={m} /> : null}

        {lines.length === 0 ? (
          <div className="flex flex-col items-start gap-5 border-t border-ink/12 px-5 pt-6 pb-[max(28px,env(safe-area-inset-bottom))]">
            {busy ? (
              <p className="text-[15px] text-grey" role="status">
                Adding to your cart…
              </p>
            ) : (
              <>
                <p className="text-[34px] leading-[0.9] font-black tracking-[-0.045em] uppercase italic">
                  Nothing in here.
                  <br />
                  Yet<span className="text-pink">.</span>
                </p>
                <Link href="/products/energy-strips" onClick={close} className="btn btn-ink">
                  Explore N°01
                </Link>
              </>
            )}
            {error && (
              <p role="alert" className="text-sm font-semibold text-pinkdeep">
                {error}
              </p>
            )}
          </div>
        ) : (
          <>
            <ul className={`min-h-0 shrink overflow-y-auto border-t border-ink/12 px-5 transition-opacity duration-200 ${busy ? "opacity-60" : ""}`}>
              {lines.map((l) => {
                const o = offerOf(l.offer);
                return (
                  <li key={l.id} className="grid grid-cols-[64px_1fr] gap-4 py-4" data-testid="bag-line">
                    <div className="relative h-[76px] rounded-[8px] bg-white" aria-hidden="true">
                      <Image src={boxShot} alt="" fill sizes="64px" className="object-contain p-1.5" />
                      {o && o.boxes > 1 && <span className="absolute -right-1 bottom-0 bg-ink px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">×{o.boxes}</span>}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[14px] leading-tight font-black uppercase">N°01 Energy Strips</p>
                          <p className="mt-1 text-[12px] text-grey">{o ? `${o.boxes} ${o.boxes === 1 ? "box" : "boxes"} · ${o.strips} strips · Mint` : "Energy strips"}</p>
                        </div>
                        <p className="text-[15px] font-black tabular-nums" data-testid="bag-line-price">
                          {m(l.total)}
                        </p>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <div className="-ml-3 inline-flex items-center" role="group" aria-label="Quantity">
                          <button type="button" className={step} onClick={() => run(() => call({ action: "update", cartId: cart!.id, lineId: l.id, quantity: l.quantity - 1 }))} disabled={busy || l.quantity <= 1} aria-label="Decrease quantity">
                            −
                          </button>
                          <output className="w-6 text-center text-[15px] font-extrabold tabular-nums" aria-live="polite">
                            {l.quantity}
                          </output>
                          <button type="button" className={step} onClick={() => run(() => call({ action: "update", cartId: cart!.id, lineId: l.id, quantity: l.quantity + 1 }))} disabled={busy || l.quantity >= MAX} aria-label="Increase quantity">
                            +
                          </button>
                        </div>
                        <button type="button" className="link-u py-2 text-[12px] font-bold text-grey uppercase" onClick={() => run(() => call({ action: "remove", cartId: cart!.id, lineId: l.id }))} disabled={busy}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
              {upsell && (
                <li className="mb-4 flex items-center justify-between gap-3 rounded-[10px] bg-white px-4 py-3" data-testid="upsell">
                  <div className="min-w-0">
                    <p className="text-[12px] font-black tracking-[0.06em] uppercase">
                      Make it two<span className="text-pink">.</span>
                    </p>
                    <p className="mt-0.5 text-[12px] leading-snug text-grey">
                      Add a second box for {m(upsell.extra)} more. Save {m(upsell.save)} versus two singles.{upsellShips ? " Ships free in the U.S." : ""}
                    </p>
                  </div>
                  <button type="button" className="flex-none rounded-full border border-ink px-3.5 py-2 text-[11px] font-black tracking-[0.06em] uppercase transition-colors hover:bg-ink hover:text-white disabled:opacity-40" disabled={busy} onClick={() => (track("upsell_accept", { to: upsell.to }), run(() => call({ action: "swap", cartId: cart!.id, lineId: upsell.line.id, offer: upsell.to })))}>
                    Upgrade to 2 boxes
                  </button>
                </li>
              )}
            </ul>

            <div className="border-t border-ink/12 px-5 pt-4 pb-[max(20px,env(safe-area-inset-bottom))]">
              {saved > 0 && (
                <p className="mb-2 flex items-baseline justify-between text-[13px] font-bold text-pinkdeep" data-testid="bag-saved">
                  <span>Bundle saving</span>
                  <span className="tabular-nums">−{m(saved)}</span>
                </p>
              )}
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] font-bold tracking-[0.12em] uppercase">Subtotal</span>
                <span className="text-[22px] leading-none font-black tracking-[-0.02em] tabular-nums" data-testid="bag-subtotal">
                  {m(cart!.subtotal)}
                </span>
              </div>
              <p className="mt-1.5 text-[12px] leading-snug text-grey">
                {state === "preorder" && (
                  <>
                    <strong className="text-ink">Pre-order.</strong> {SHIPS ? `Ships ${SHIPS}.` : "We email your ship date as soon as the stock lands."} If it’s delayed, you can cancel for a full refund.{" "}
                  </>
                )}
                Shipping and taxes are calculated at checkout.
              </p>
              {error && (
                <p role="alert" className="mt-3 text-sm font-semibold text-pinkdeep">
                  {error}
                </p>
              )}
              {busy ? (
                <span className="btn btn-pink mt-3 w-full opacity-60" aria-disabled="true">
                  Updating…
                </span>
              ) : (
                <a href={cart!.checkoutUrl} className="btn btn-pink mt-3 w-full" data-testid="bag-checkout" onClick={() => track("checkout_start", { lines: lines.length, units: cart!.totalQuantity, angle: readAttribution().angle ?? "none" })}>
                  Checkout
                </a>
              )}
              <div className="mt-3 flex items-center justify-between text-[12px] text-grey">
                <span>{demo ? "Demo cart. No payment is taken." : "Secure payment on Shopify."}</span>
                <button type="button" onClick={close} className="link-u font-bold text-ink">
                  Continue shopping
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Progress to free U.S. shipping. Pink fill animates in ~300 ms (none with reduced motion). The promise is always
 * qualified "U.S." and, on previews, marked as a proposal, because Shopify's checkout decides the real shipping cost.
 */
function ShippingProgress({ subtotal, threshold, proposed, m }: { subtotal: number; threshold: number; proposed: boolean; m: (n: number) => string }) {
  const left = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div className="mx-5 mb-3 rounded-[10px] bg-white px-4 py-3" data-testid="ship-progress" aria-live="polite">
      <p className="text-[12px] font-bold tracking-[0.08em] uppercase">{left > 0 ? <>You’re {m(left)} away from free U.S. shipping.</> : <>Free U.S. shipping unlocked.</>}</p>
      <div className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Progress to free shipping">
        <div className="h-full origin-left rounded-full bg-pink transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <p className="mt-2 text-[11px] text-grey">{proposed ? `Proposed: free shipping on U.S. orders from ${m(threshold)}. Not active yet.` : `On eligible U.S. orders from ${m(threshold)}. Final shipping is shown at checkout.`}</p>
    </div>
  );
}
