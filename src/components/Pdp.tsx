"use client";
import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { money, offerConfig, type OfferId } from "@/config/offers";
import { DIRECTIONS, FORMULA, INGREDIENTS_OTHER, PRODUCT, QTY_LINE, SPEC_LINE, WARNING } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { useBag } from "./Bag";
import { WaitlistForm } from "./WaitlistForm";
import { BUY_LABEL, PreorderNote, SHIPS, savingFor, useShop } from "./Preorder";
import { RatingRow, Reviews } from "./Reviews";
import box3q from "@/assets/product/box-3q.webp";
import boxOpen from "@/assets/product/box-open-3q.webp";
import sachet from "@/assets/product/sachet.webp";
import boxBack from "@/assets/product/box-back.webp";
import hand from "@/assets/bw-strip-hand.webp";
import shades from "@/assets/bw-shades.webp";

/** Gallery, product first. Every image is a founder render or campaign photograph; nothing is drawn. */

const SHOTS: { src: StaticImageData; alt: string; fit: string }[] = [
  { src: box3q, alt: "The Still ON. N°01 box, closed: ivory sleeve, pink drawer edge, F— the ordinary.", fit: "object-contain p-[12%]" },
  { src: boxOpen, alt: "The box with its pink drawer slid open, sachets inside. Printed on the drawer: The day isn’t done.", fit: "object-contain p-[7%]" },
  { src: sachet, alt: "One sachet: Still ON. energy strip, peel to open, 40 mg caffeine. Not done yet.", fit: "object-contain p-[12%]" },
  { src: hand, alt: "Black-and-white: a hand with one pink nail holds a single strip.", fit: "object-cover" },
  { src: shades, alt: "Black-and-white, direct flash: a woman in sport sunglasses places a strip on her tongue.", fit: "object-cover" },
  { src: boxBack, alt: "The back of the box: Supplement Facts, caffeine 40 mg, L-theanine 40 mg, vitamin B12 2.4 mcg, and the warnings.", fit: "object-contain p-[6%]" },
];

/**
 * Product page, commercial first: gallery left, one clear buying column right, details folded away.
 * The button follows the launch state (waitlist / pre-order / available / sold out). Prices are Shopify's.
 */
export function Pdp({ cancelled = false }: { cancelled?: boolean }) {
  const bag = useBag();
  const { state, buyable, offers, currency } = useShop();
  const [pick, setPick] = useState<OfferId>(offers.some((o) => o.id === offerConfig.defaultOffer) ? offerConfig.defaultOffer : offers[0].id);
  const offer = offers.find((o) => o.id === pick) ?? offers[0];
  const save = savingFor(offer, offers);
  const [shot, setShot] = useState(0);
  const [qty, setQty] = useState(1);
  const track$ = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLDivElement>(null);
  const [sticky, setSticky] = useState(false);
  const [caf, the, b12] = FORMULA;

  useEffect(() => {
    captureAttribution();
    track("product_page_view", { state });
    // a passive, frame-throttled check: shown once the buy button has scrolled away above, hidden over the footer
    const footer = document.querySelector("footer");
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = buyRef.current;
      if (!el) return;
      const past = el.getBoundingClientRect().bottom < 0;
      const footerOn = !!footer && footer.getBoundingClientRect().top < window.innerHeight;
      setSticky(past && !footerOn);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    check();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [state]);

  // swipe track ↔ selected photo (scroll-snap does the swiping; this only follows it)
  const onScroll = () => {
    const t = track$.current;
    if (!t) return;
    const i = Math.round(t.scrollLeft / t.clientWidth);
    if (i !== shot) {
      setShot(i);
      track("gallery_select", { index: i, via: "swipe" });
    }
  };
  const go = (i: number) => {
    const t = track$.current;
    setShot(i);
    track("gallery_select", { index: i, via: "thumb" });
    t?.scrollTo({ left: i * t.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const add = () => {
    track("add_to_bag", { offer: offer.id, purchase_type: "one-time", source: "pdp" });
    bag.add({ offer: offer.id, quantity: qty });
  };

  const one = offers.find((o) => o.boxes === 1);
  const shipText =
    state === "preorder"
      ? SHIPS
        ? `Pre-orders ship ${SHIPS}. We email you when yours leaves. If it’s delayed, you can cancel for a full refund.`
        : "Pre-orders ship as soon as the first stock lands, and we email you the date. If your pre-order is delayed, you can cancel for a full refund."
      : state === "available"
        ? "Orders ship from our first stock. Shipping cost and timing are shown at checkout before you pay."
        : "N°01 isn’t on sale yet. Join the list and you’ll get the ship date and price before anyone else.";
  const priceText = buyable
    ? offers.map((o) => `${o.boxes} ${o.boxes === 1 ? "box" : "boxes"} (${o.strips} strips) is ${money(o.oneTimePrice, currency)}, ${money(o.oneTimePrice / o.strips, currency)} a strip`).join("; ") + "."
    : "The price is announced to the list first, before pre-orders open.";
  // Objections, answered with label facts only. Shown below the buy box, open to read, not hidden in a drawer.
  const faq: [string, React.ReactNode][] = [
    ["Why not just coffee?", "Keep your coffee. A strip is for the moments a cup doesn’t fit: the commute, the gym floor, the second shift, the library. No cup, no can, no water, nothing to finish or throw away."],
    ["How do you use it?", DIRECTIONS.join(" ")],
    ["What’s inside?", `${caf.amount} ${caf.unit} caffeine, ${the.amount} ${the.unit} L-theanine and ${b12.amount} ${b12.unit} vitamin B12 per strip. 0 g sugar. Other ingredients: ${INGREDIENTS_OTHER}`],
    ["What does it taste like?", "Mint. It dissolves on your tongue in a few moments."],
    ["How many do I get?", `${PRODUCT.count} individually wrapped strips per box, each sealed in its own sachet. Two boxes is ${PRODUCT.count * 2}.`],
    ["Why does it cost this much?", <span key="c">Every strip is sealed in its own sachet, so it rides in a pocket and stays protected until you peel it. {priceText}{one && buyable ? " The two-box bundle brings the price per strip down." : ""}</span>],
    ["When will it ship?", shipText],
  ];

  return (
    <div className="bg-ivory text-ink">
      <section className="wrap grid gap-8 pt-[calc(var(--header-h)+16px)] pb-16 md:grid-cols-[1.15fr_1fr] md:gap-14 md:pt-[calc(var(--header-h)+28px)] md:pb-24">
        {cancelled && (
          <p role="status" className="border-l-2 border-pink bg-white px-5 py-4 text-sm font-semibold md:col-span-2">
            Checkout cancelled. Nothing was charged, and your cart is still here.
          </p>
        )}

        {/* gallery */}
        <div className="min-w-0 md:sticky md:top-[calc(var(--header-h)+16px)] md:self-start">
          <div className="relative -mx-[var(--gutter)] md:mx-0">
            <div ref={track$} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-roledescription="carousel" aria-label="Product photos" data-row>
              {SHOTS.map((s, i) => (
                <div key={i} className="relative aspect-[4/5] w-full flex-none snap-center bg-white" aria-hidden={i !== shot} role="group" aria-label={`${i + 1} of ${SHOTS.length}`}>
                  <Image src={s.src} alt={s.alt} fill priority={i === 0} sizes="(max-width: 768px) 100vw, 52vw" className={s.fit} />
                </div>
              ))}
            </div>
            <p className="pointer-events-none absolute top-4 left-[var(--gutter)] text-[11px] font-bold tracking-[0.14em] uppercase md:left-4">
              {PRODUCT.number} · Mint
            </p>
            {/* phone: dots */}
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2 md:hidden" aria-hidden="true">
              {SHOTS.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === shot ? "w-5 bg-ink" : "w-1.5 bg-ink/25"}`} />
              ))}
            </div>
          </div>
          <div className="mt-3 hidden gap-2 md:flex" role="tablist" aria-label="Photos">
            {SHOTS.map((x, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === shot} aria-label={`Photo ${i + 1}`} onClick={() => go(i)} className={`relative h-[76px] w-[64px] bg-white transition-opacity duration-200 ${i === shot ? "opacity-100 shadow-[inset_0_-2px_0_var(--color-ink)]" : "opacity-55 hover:opacity-100"}`}>
                <Image src={x.src} alt="" fill sizes="64px" className={x.fit.replace(/p-\[[^\]]+\]/, "p-1.5")} />
              </button>
            ))}
          </div>
        </div>

        {/* buying column */}
        <div className="min-w-0 md:pt-4">
          <p className="eyebrow text-grey">Still ON. / {PRODUCT.number}</p>
          <h1 className="display display-italic mt-3 text-[15vw] md:text-[5.4vw]">Energy strips<span className="text-pink">.</span></h1>
          <p className="mt-3 text-[18px] font-bold">Caffeine, without the can.</p>
          <RatingRow />
          <p className="sr-only" data-testid="pdp-spec">{SPEC_LINE}. {QTY_LINE}.</p>
          <ul className="mt-5 space-y-1.5 text-[13px] font-bold tracking-[0.06em] uppercase" data-testid="pdp-benefits">
            <li>
              {caf.amount} {caf.unit} caffeine <span className="text-pink">·</span> {the.amount} {the.unit} L-theanine <span className="text-pink">·</span> Mint
            </li>
            <li>{PRODUCT.count} individually wrapped strips.</li>
            <li className="text-grey">No water · No sugar · Pocket-sized.</li>
          </ul>

          <div ref={buyRef} id="buy" className="mt-7 scroll-mt-28">
            {buyable ? (
              <>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-[38px] leading-none font-black tabular-nums" data-testid="pdp-price">
                    {money(offer.oneTimePrice * qty, currency)}
                  </span>
                  <span className="text-[14px] text-grey tabular-nums">({money(offer.oneTimePrice / offer.strips, currency)} / strip)</span>
                  {save > 0 && (
                    <span className="rounded-full bg-pink px-3 py-1 text-[12px] font-bold text-white" data-testid="pdp-save">
                      Save {money(save * qty, currency)} vs {offer.boxes * qty} single boxes
                    </span>
                  )}
                </p>
                <p className="mt-6 mb-3 text-[12px] font-bold tracking-[0.1em] uppercase">Choose your bundle</p>
                <div role="radiogroup" aria-label="Choose a bundle" className="grid grid-cols-2 gap-3" data-testid="pdp-offers">
                  {offers.map((o) => {
                    const on = o.id === offer.id;
                    const sv = savingFor(o, offers);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => {
                          setPick(o.id);
                          track("offer_select", { offer: o.id, source: "pdp" });
                        }}
                        className={`relative flex flex-col items-center bg-white px-3 pt-5 pb-4 text-center transition-shadow duration-200 ${on ? "shadow-[inset_0_0_0_2px_var(--color-ink)]" : "shadow-[inset_0_0_0_1px_rgba(17,17,17,0.15)] hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"}`}
                      >
                        {sv > 0 && <span className="absolute -top-2.5 rounded-full bg-pink px-2.5 py-0.5 text-[10px] font-bold tracking-[0.08em] text-white uppercase">Save {money(sv, currency)}</span>}
                        <span className="relative flex h-[84px] w-full items-end justify-center">
                          {Array.from({ length: Math.min(o.boxes, 3) }).map((_, i, arr) => (
                            <span key={i} className="relative -mx-2 h-[78px] w-[56px]" style={{ zIndex: arr.length - i, transform: arr.length > 1 ? `translateY(${i * -4}px)` : undefined }}>
                              <Image src={box3q} alt="" fill sizes="56px" className="object-contain drop-shadow-[0_8px_10px_rgba(17,17,17,0.2)]" />
                            </span>
                          ))}
                        </span>
                        <span className="mt-3 text-[11px] font-bold tracking-[0.12em] text-grey uppercase">{o.name.replace(/\.$/, "")}</span>
                        <span className="text-[16px] font-black uppercase">
                          {o.boxes} {o.boxes === 1 ? "box" : "boxes"}
                        </span>
                        <span className="text-[12px] text-grey">{o.strips} strips</span>
                        <span className="mt-2 text-[18px] font-black tabular-nums" data-price={o.id}>
                          {money(o.oneTimePrice, currency)}
                        </span>
                        <span className="text-[11px] text-grey tabular-nums">{money(o.oneTimePrice / o.strips, currency)} / strip</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-5 flex gap-3">
                  <div className="flex h-[60px] flex-none items-center border border-ink/20 bg-white" data-testid="pdp-qty">
                    <button type="button" className="grid h-full w-11 place-items-center text-[20px] disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Fewer">
                      −
                    </button>
                    <output className="w-6 text-center font-black tabular-nums" aria-label="Quantity">
                      {qty}
                    </output>
                    <button type="button" className="grid h-full w-11 place-items-center text-[20px] disabled:opacity-30" onClick={() => setQty((q) => Math.min(5, q + 1))} disabled={qty >= 5} aria-label="More">
                      +
                    </button>
                  </div>
                  <button type="button" onClick={add} disabled={bag.busy} className="btn btn-pink min-h-[60px] flex-1 text-[15px]" data-testid="pdp-add">
                    {BUY_LABEL[state]} <span aria-hidden="true">·</span> {money(offer.oneTimePrice * qty, currency)}
                  </button>
                </div>
                {state === "preorder" ? <PreorderNote className="mt-3" /> : <p className="mt-3 text-[13px] text-grey">Shipping and taxes at checkout. Secure checkout by Shopify.</p>}
                <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-bold tracking-[0.06em] uppercase" data-testid="pdp-reassure">
                  <li className="bg-white px-2 py-2.5">Secure checkout</li>
                  <li className="bg-white px-2 py-2.5">{state === "preorder" ? "Refund if delayed" : "Amount printed on every sachet"}</li>
                  <li className="bg-white px-2 py-2.5">No water needed</li>
                </ul>
              </>
            ) : (
              <div>
                <p className="mb-4 text-[16px] text-grey">{state === "sold_out" ? "Sold out for now. Leave your email and you’ll hear first when the next batch is ready." : "Get first access to the N°01 drop. Leave your email and we’ll tell you the moment pre-orders open, with the price."}</p>
                <WaitlistForm source={state === "sold_out" ? "pdp-sold-out" : "pdp"} tone="light" size="md" />
              </div>
            )}
          </div>

          <p className="mt-8 border-t border-ink/15 pt-5 text-[12px] leading-relaxed text-grey">
            {WARNING}
          </p>
        </div>
      </section>

      {/* Every strip. Accounted for. */}
      <section className="border-t border-ink/12 bg-white" aria-labelledby="formula-h" data-testid="pdp-formula">
        <div className="wrap grid gap-8 py-16 md:grid-cols-[1fr_1.4fr] md:gap-14 md:py-24">
          <div>
            <p className="eyebrow text-grey">Per strip</p>
            <h2 id="formula-h" className="display display-italic mt-3 text-[13vw] md:text-[4.6vw]">
              Every strip. Accounted for<span className="text-pink">.</span>
            </h2>
            <p className="mt-5 max-w-[40ch] text-[15px] text-grey" data-testid="usage">
              Per strip: caffeine {caf.amount} {caf.unit} · L-theanine {the.amount} {the.unit} · vitamin B12 {b12.amount} {b12.unit}. No sugar. The same numbers are printed on the box.
            </p>
          </div>
          <dl className="border-t border-ink">
            {[
              ["Caffeine", `${caf.amount} ${caf.unit}`, caf.note],
              ["L-theanine", `${the.amount} ${the.unit}`, the.note],
              ["Vitamin B12", `${b12.amount} ${b12.unit}`, b12.note],
              ["Sugar", "0 g", "No sugar in the strip."],
              ["Other ingredients", "", INGREDIENTS_OTHER],
              ["How to use", "", DIRECTIONS.join(" ")],
              ["Safety", "Max 2 / day", "Do not exceed 2 strips in 24 hours (80 mg caffeine). Full warning on the box and below the buy button."],
            ].map(([k, v, n]) => (
              <div key={k} className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-ink/15 py-4">
                <dt className="text-[14px] font-black tracking-[0.04em] uppercase">{k}</dt>
                <dd className="text-right text-[14px] font-black tabular-nums">{v}</dd>
                <dd className="col-span-2 mt-1 max-w-[60ch] text-[14px] text-grey">{n}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* WHY A STRIP? */}
      <section className="border-t border-ink/12" aria-labelledby="why-strip-h" data-testid="pdp-faq">
        <div className="wrap grid gap-8 py-16 md:grid-cols-[1fr_1.4fr] md:gap-14 md:py-24">
          <div>
            <h2 id="why-strip-h" className="display display-italic text-[13vw] md:text-[4.6vw]">
              Why a strip<span className="text-pink">?</span>
            </h2>
            <p className="mt-5 max-w-[36ch] text-[15px] text-grey">
              Straight answers before you buy.{" "}
              <Link href="/faq" className="link-u font-bold text-ink">
                All questions
              </Link>
            </p>
          </div>
          <div className="border-t border-ink">
            {faq.map(([q, a], i) => (
              <details key={q} className="group border-b border-ink/15" open={i < 2}>
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between py-4 text-[15px] font-black tracking-[0.02em] uppercase [&::-webkit-details-marker]:hidden">
                  {q}
                  <span className="text-xl leading-none font-normal transition-transform duration-200 group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="max-w-[60ch] pb-5 text-[15px] leading-relaxed text-grey">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Reviews />

      {buyable && (
        <div className={`wl-sticky md:hidden ${sticky ? "is-on" : ""}`} aria-hidden={!sticky} inert={!sticky}>
          <button type="button" onClick={add} disabled={bag.busy} className="btn btn-pink w-full">
            {BUY_LABEL[state]} · {money(offer.oneTimePrice * qty, currency)}
          </button>
        </div>
      )}
    </div>
  );
}
