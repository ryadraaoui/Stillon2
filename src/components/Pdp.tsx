"use client";
import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { money, type OfferId } from "@/config/offers";
import { DIRECTIONS, FORMULA, INGREDIENTS_OTHER, PRODUCT, QTY_LINE, SPEC_LINE, WARNING } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { useBag } from "./Bag";
import { WaitlistForm } from "./WaitlistForm";
import { BUY_LABEL, PreorderNote, SHIPS, savingFor, useShop } from "./Preorder";
import { RatingRow, Reviews } from "./Reviews";
import { StripLayers, TongueLoop } from "./StripArt";
import box3q from "@/assets/product/box-3q.webp";
import boxBack from "@/assets/product/box-back.webp";
import packshot from "@/assets/pdp/packshot.webp";
import boxOpen from "@/assets/pdp/box-open.webp";
import sachetHand from "@/assets/pdp/sachet-hand.webp";
import strip from "@/assets/pdp/strip.webp";
import stepPeel from "@/assets/pdp/step-peel.webp";
import stepPlace from "@/assets/pdp/step-place.webp";
import stepOn from "@/assets/pdp/step-on.webp";
import cyclist from "@/assets/pdp/lifestyle-cyclist.webp";
import cyclistWide from "@/assets/pdp/lifestyle-cyclist-wide.webp";

/**
 * Gallery. Studio photographs made in Higgsfield from the official box and sachet artwork (text checked against the
 * label), plus the back-of-box render. Product first, then format, then scale, then the label.
 */
const SHOTS: { src: StaticImageData; alt: string; fit?: string }[] = [
  { src: packshot, alt: "The Still ON. N°01 Energy Strips box: ivory sleeve, hot-pink drawer edge, F— the ordinary." },
  { src: boxOpen, alt: "The box with its pink drawer slid open, sealed sachets inside and two in front." },
  { src: sachetHand, alt: "A hand holding one sealed Still ON. sachet: Not done yet. 1 strip, 40 mg caffeine." },
  { src: strip, alt: "One thin white strip held between two fingertips." },
  { src: stepPlace, alt: "A woman places one strip on her tongue." },
  { src: boxBack, alt: "The back of the box: Supplement Facts, caffeine 40 mg, L-theanine 40 mg, vitamin B12 2.4 mcg, and the warnings.", fit: "object-contain p-[8%] bg-white" },
];

const STEPS: { src: StaticImageData; n: string; t: string; d: string; alt: string }[] = [
  { src: stepPeel, n: "01", t: "Peel.", d: "Peel the sachet open.", alt: "Two hands peel open a Still ON. sachet." },
  { src: stepPlace, n: "02", t: "Place.", d: "One strip on your tongue.", alt: "A woman places one thin strip on her tongue." },
  { src: stepOn, n: "03", t: "ON.", d: "It dissolves. No water needed.", alt: "The same woman, bag on her shoulder, ready to go." },
];

/**
 * Strip vs coffee vs energy drinks. Format advantages only (founder-approved list, Dec 2): what each one is, never what
 * it does to you. No onset or jitters claims without test data.
 */
type Mark = "yes" | "no";
const COMPARE: { row: string; us: Mark; coffee: Mark; drink: Mark }[] = [
  { row: "No water, cup or can", us: "yes", coffee: "no", drink: "no" },
  { row: "Fits in your pocket or wallet", us: "yes", coffee: "no", drink: "no" },
  { row: "Nothing to spill", us: "yes", coffee: "no", drink: "no" },
  { row: "Discreet: in a meeting, a class or on shift", us: "yes", coffee: "no", drink: "no" },
  { row: "Goes through airport security, it’s not a liquid", us: "yes", coffee: "no", drink: "no" },
  { row: "Fresh mint taste, no coffee breath", us: "yes", coffee: "no", drink: "yes" },
];
function MarkIcon({ m, on }: { m: Mark; on?: boolean }) {
  if (m === "no")
    return (
      <svg viewBox="0 0 16 16" className="h-4 w-4 text-ink/35" aria-label="No" role="img">
        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  return (
    <span className={`grid h-7 w-7 place-items-center rounded-full ${on ? "bg-white text-pink" : "bg-ink/8 text-ink"}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-label="Yes" role="img">
        <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Pdp({ cancelled = false }: { cancelled?: boolean }) {
  const bag = useBag();
  const { state, buyable, offers, currency } = useShop();
  const [pick, setPick] = useState<OfferId>(offers.find((o) => o.boxes === 1)?.id ?? offers[0].id);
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

  const shipText =
    state === "preorder"
      ? SHIPS
        ? `Pre-orders ship ${SHIPS}. If yours is delayed, you can cancel for a full refund.`
        : "Pre-orders ship when the first stock lands, and we email you the date. If yours is delayed, you can cancel for a full refund."
      : state === "available"
        ? "Shipping cost and timing are shown at checkout before you pay."
        : "N°01 isn’t on sale yet. Join the list and you’ll get the ship date and price first.";
  const one = offers.find((o) => o.boxes === 1);
  const faq: [string, React.ReactNode][] = [
    ["Why not just coffee?", "Keep your coffee. A strip is for when a cup doesn’t fit: the commute, the gym floor, the second shift. Nothing to carry, finish or throw away."],
    ["What does it taste like?", "Mint."],
    ["How many can I take?", <span key="s">Up to 2 strips in 24 hours (80 mg caffeine). {WARNING.replace(" Do not exceed 2 strips in 24 hours (80 mg caffeine).", "")}</span>],
    ["Why does it cost this much?", buyable && one ? `Every strip is sealed in its own sachet so it travels in a pocket. One box is ${money(one.oneTimePrice / one.strips, currency)} a strip; two boxes bring it down.` : "Every strip is sealed in its own sachet so it travels in a pocket. The price goes to the list first."],
    ["When will it ship?", shipText],
  ];

  return (
    <div className="bg-ivory text-ink">
      {/* ABOVE THE FOLD */}
      <section className="wrap grid gap-7 pt-[calc(var(--header-h)+12px)] pb-14 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-12 md:pt-[calc(var(--header-h)+24px)] md:pb-20 lg:gap-16">
        {cancelled && (
          <p role="status" className="border-l-2 border-pink bg-white px-5 py-4 text-sm font-semibold md:col-span-2">
            Checkout cancelled. Nothing was charged, and your cart is still here.
          </p>
        )}

        {/* gallery: one photo at a time, thumbnails underneath */}
        <div className="min-w-0 md:sticky md:top-[calc(var(--header-h)+20px)] md:self-start">
          <div className="relative -mx-[var(--gutter)] md:mx-auto md:max-w-[min(100%,calc((100svh-var(--header-h)-150px)*0.8))]">
            <div ref={track$} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:rounded-[14px] [&::-webkit-scrollbar]:hidden" aria-roledescription="carousel" aria-label="Product photos" data-row>
              {SHOTS.map((x, i) => (
                <div key={i} className="relative aspect-[4/5] w-full flex-none snap-center bg-[#efe9e1]" aria-hidden={i !== shot} role="group" aria-label={`${i + 1} of ${SHOTS.length}`}>
                  <Image src={x.src} alt={x.alt} fill priority={i === 0} sizes="(max-width: 768px) 100vw, 46vw" className={x.fit ?? "object-cover"} />
                </div>
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
              {SHOTS.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === shot ? "w-5 bg-ink" : "w-1.5 bg-ink/25"}`} />
              ))}
            </div>
          </div>
          <div className="mx-auto mt-3 hidden max-w-[min(100%,calc((100svh-var(--header-h)-150px)*0.8))] grid-cols-6 gap-2 md:grid" role="tablist" aria-label="Photos">
            {SHOTS.map((x, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === shot} aria-label={`Photo ${i + 1}`} onClick={() => go(i)} className={`relative aspect-[4/5] overflow-hidden rounded-[8px] bg-[#efe9e1] transition duration-200 ${i === shot ? "ring-2 ring-ink ring-offset-2 ring-offset-ivory" : "opacity-60 hover:opacity-100"}`}>
                <Image src={x.src} alt="" fill sizes="80px" className={x.fit ? "object-contain p-1 bg-white" : "object-cover"} />
              </button>
            ))}
          </div>
        </div>

        {/* buying column */}
        <div className="min-w-0 md:max-w-[480px] md:pt-2">
          <p className="eyebrow text-grey">Still ON. / {PRODUCT.number}</p>
          <h1 className="display display-italic mt-2 text-[13vw] leading-[0.9] md:text-[clamp(44px,4.4vw,68px)]">
            Energy strips<span className="text-pink">.</span>
          </h1>
          <p className="mt-2 text-[17px] font-bold">Caffeine, without the can.</p>
          <RatingRow />
          <p className="sr-only" data-testid="pdp-spec">{SPEC_LINE}. {QTY_LINE}.</p>
          <ul className="mt-4 space-y-1 text-[14px]" data-testid="pdp-benefits">
            <li>
              <strong>{caf.amount} {caf.unit} caffeine + {the.amount} {the.unit} L-theanine.</strong>
            </li>
            <li>{PRODUCT.count} strips per box.</li>
            <li className="text-grey">No water · No sugar · Mint.</li>
          </ul>

          <div ref={buyRef} id="buy" className="mt-6 scroll-mt-28">
            {buyable ? (
              <>
                <div role="radiogroup" aria-label="Choose a bundle" className="grid gap-2" data-testid="pdp-offers">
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
                        className={`flex items-center gap-3 rounded-[10px] bg-white px-4 py-3 text-left transition-shadow duration-200 ${on ? "shadow-[inset_0_0_0_2px_var(--color-ink)]" : "shadow-[inset_0_0_0_1px_rgba(17,17,17,0.16)] hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"}`}
                      >
                        <span className={`grid h-[18px] w-[18px] flex-none place-items-center rounded-full border-2 ${on ? "border-ink" : "border-ink/30"}`} aria-hidden="true">
                          {on && <span className="h-2 w-2 rounded-full bg-pink" />}
                        </span>
                        <span className="relative h-9 w-7 flex-none" aria-hidden="true">
                          <Image src={box3q} alt="" fill sizes="28px" className="object-contain" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2">
                            <span className="text-[14px] font-black uppercase">
                              {o.boxes} {o.boxes === 1 ? "box" : "boxes"}
                            </span>
                            {sv > 0 && <span className="rounded-full bg-pink/12 px-2 py-0.5 text-[10px] font-black tracking-[0.06em] text-pinkdeep uppercase">Save {money(sv, currency)}</span>}
                          </span>
                          <span className="block text-[12px] text-grey">
                            {o.strips} strips · {money(o.oneTimePrice / o.strips, currency)} / strip
                          </span>
                        </span>
                        <span className="text-[17px] font-black tabular-nums" data-price={o.id}>
                          {money(o.oneTimePrice, currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-[30px] leading-none font-black tabular-nums" data-testid="pdp-price">
                    {money(offer.oneTimePrice * qty, currency)}
                  </span>
                  {save > 0 ? (
                    <span className="text-[13px] font-bold text-pinkdeep" data-testid="pdp-save">
                      Save {money(save * qty, currency)} vs {offer.boxes * qty} single boxes
                    </span>
                  ) : (
                    <span className="text-[13px] text-grey">{money(offer.oneTimePrice / offer.strips, currency)} a strip</span>
                  )}
                </p>

                <div className="mt-4 flex gap-2.5">
                  <div className="flex h-[56px] flex-none items-center rounded-full border border-ink/20 bg-white" data-testid="pdp-qty">
                    <button type="button" className="grid h-full w-10 place-items-center text-[18px] disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Fewer">
                      −
                    </button>
                    <output className="w-5 text-center font-black tabular-nums" aria-label="Quantity">
                      {qty}
                    </output>
                    <button type="button" className="grid h-full w-10 place-items-center text-[18px] disabled:opacity-30" onClick={() => setQty((q) => Math.min(5, q + 1))} disabled={qty >= 5} aria-label="More">
                      +
                    </button>
                  </div>
                  <button type="button" onClick={add} disabled={bag.busy} className="btn btn-pink min-h-[56px] flex-1 text-[15px]" data-testid="pdp-add">
                    {BUY_LABEL[state]} <span aria-hidden="true">·</span> {money(offer.oneTimePrice * qty, currency)}
                  </button>
                </div>
                {state === "preorder" ? <PreorderNote className="mt-3" /> : <p className="mt-3 text-[13px] text-grey">Shipping and taxes at checkout. Secure checkout by Shopify.</p>}
              </>
            ) : (
              <div>
                <p className="mb-4 text-[15px] text-grey">{state === "sold_out" ? "Sold out for now. Leave your email and you’ll hear first when the next batch is ready." : "Get first access to the N°01 drop. Leave your email and we’ll tell you the moment pre-orders open, with the price."}</p>
                <WaitlistForm source={state === "sold_out" ? "pdp-sold-out" : "pdp"} tone="light" size="md" />
                <p className="mt-3 text-[13px] text-grey">Have a code? <Link href="/access" className="link-u font-bold text-ink" data-testid="access-link">Enter it here</Link></p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-t border-ink/12 pt-4 text-[12px] font-bold tracking-[0.04em] text-grey uppercase">
            <a href="#facts" className="link-u">Ingredients & safety</a>
            <a href="#questions" className="link-u">Shipping & questions</a>
          </div>
        </div>
      </section>

      {/* 1. WHY A STRIP? */}
      <section className="bg-white" aria-labelledby="why-strip-h">
        <div className="wrap grid items-center gap-8 py-16 md:grid-cols-2 md:gap-16 md:py-24">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[14px]">
            <Image src={sachetHand} alt="A hand holding one sealed Still ON. sachet, about the size of a credit card." fill sizes="(max-width: 768px) 100vw, 46vw" className="object-cover" />
          </div>
          <div className="md:max-w-[440px]">
            <p className="eyebrow text-grey">Why a strip?</p>
            <h2 id="why-strip-h" className="display display-italic mt-3 text-[12vw] leading-[0.9] md:text-[clamp(40px,4.2vw,64px)]">
              No can. No cup. No water<span className="text-pink">.</span>
            </h2>
            <p className="mt-5 text-[16px] leading-relaxed text-grey">One sealed sachet, smaller than a credit card. It rides in a pocket, a gym bag or a scrub top, and there’s nothing to finish, spill or throw away.</p>
          </div>
        </div>
      </section>

      {/* 1b. INSIDE ONE STRIP */}
      <StripLayers />

      {/* 2. PEEL. PLACE. ON. */}
      <section aria-labelledby="steps-h" data-testid="pdp-steps">
        <div className="wrap py-16 md:py-24">
          <div className="mb-12 grid items-center gap-8 md:mb-16 md:grid-cols-[0.9fr_1.1fr] md:gap-16" data-testid="pdp-loop">
            <TongueLoop />
            <div>
              <p className="display display-italic text-[10vw] leading-[0.92] md:text-[clamp(34px,3.4vw,52px)]">
                Out of gas. Nowhere to grab a coffee<span className="text-pink">.</span>
              </p>
              <ol className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[14px] font-black tracking-[0.04em] uppercase md:text-[15px]">
                <li><span className="text-pinkdeep">01</span> Place it.</li>
                <li><span className="text-pinkdeep">02</span> Let it melt.</li>
                <li><span className="text-pinkdeep">03</span> Back to it.</li>
              </ol>
            </div>
          </div>
          <h2 id="steps-h" className="display display-italic text-[12vw] leading-[0.9] md:text-[clamp(40px,4.2vw,64px)]">
            Peel. Place. ON<span className="text-pink">.</span>
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3 md:gap-5" data-testid="pdp-step-photos">
            {STEPS.map((x) => (
              <li key={x.n}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-white">
                  <Image src={x.src} alt={x.alt} fill sizes="(max-width: 768px) 100vw, 31vw" className="object-cover" />
                  <span className="absolute top-3 left-3 rounded-full bg-ivory px-2.5 py-1 text-[11px] font-black tabular-nums">{x.n}</span>
                </div>
                <p className="mt-3 text-[18px] font-black uppercase">{x.t}</p>
                <p className="text-[14px] text-grey">{x.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 2b. STRIP VS COFFEE VS ENERGY DRINKS */}
      <section className="bg-white" aria-labelledby="compare-h" data-testid="pdp-compare">
        <div className="wrap grid gap-10 py-16 md:grid-cols-[0.9fr_1.1fr] md:gap-16 md:py-24">
          <div className="flex min-w-0 flex-col justify-between gap-8">
            <div>
              <p className="eyebrow text-grey">The difference</p>
              <h2 id="compare-h" className="display display-italic mt-3 text-[12vw] leading-[0.9] md:text-[clamp(40px,4.2vw,64px)]">
                Strip vs. the usual<span className="text-pink">.</span>
              </h2>
              <p className="mt-5 max-w-[38ch] text-[16px] leading-relaxed text-grey">Keep your coffee. This is for when a cup doesn’t fit: the commute, the gym floor, the second shift.</p>
            </div>
            <div className="flex items-center gap-4 rounded-[14px] border border-ink/10 bg-ivory p-3 pr-4" data-testid="compare-card">
              <div className="relative h-[72px] w-[60px] flex-none overflow-hidden rounded-[8px] bg-[#efe9e1]">
                <Image src={packshot} alt="" fill sizes="60px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-[0.08em] text-grey uppercase">{PRODUCT.number} · Mint</p>
                <p className="text-[15px] font-black uppercase">Energy strips</p>
                {buyable && <p className="text-[14px] font-bold tabular-nums">{money(offer.oneTimePrice, currency)}</p>}
              </div>
              {buyable ? (
                <button type="button" onClick={add} disabled={bag.busy} className="btn btn-ink min-h-[48px] flex-none px-5 text-[13px]">
                  {BUY_LABEL[state]}
                </button>
              ) : (
                <a href="#buy" className="btn btn-ink min-h-[48px] flex-none px-5 text-[13px]">Get first access</a>
              )}
            </div>
          </div>

          <div className="min-w-0 overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-left">
              <caption className="sr-only">Still ON. energy strips compared with coffee and energy drinks</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-[40%]"><span className="sr-only">Feature</span></th>
                  <th scope="col" className="rounded-t-[14px] bg-pink px-2 pt-5 pb-4 text-center text-white">
                    <span className="block whitespace-nowrap text-[14px] font-black italic md:text-[18px]">Still ON.</span>
                    <span className="block text-[10px] font-bold tracking-[0.08em] uppercase opacity-80">Strips</span>
                  </th>
                  <th scope="col" className="px-2 pt-5 pb-4 text-center text-[11px] font-bold tracking-[0.08em] text-grey uppercase md:text-[12px]">Coffee</th>
                  <th scope="col" className="px-2 pt-5 pb-4 text-center text-[11px] font-bold tracking-[0.08em] text-grey uppercase md:text-[12px]">Energy drinks</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((r, i) => {
                  const last = i === COMPARE.length - 1;
                  return (
                    <tr key={r.row}>
                      <th scope="row" className={`bg-ivory py-4 pr-2 pl-4 text-[13px] font-bold md:pl-6 md:text-[15px] ${i === 0 ? "rounded-tl-[14px]" : ""} ${last ? "rounded-bl-[14px]" : "border-b border-ink/8"}`}>
                        {r.row}
                      </th>
                      <td className={`bg-pink px-2 text-center ${last ? "rounded-b-[14px]" : "border-b border-white/20"}`}>
                        <span className="inline-grid place-items-center"><MarkIcon m={r.us} on /></span>
                      </td>
                      <td className={`px-2 text-center ${last ? "" : "border-b border-ink/8"}`}>
                        <span className="inline-grid place-items-center"><MarkIcon m={r.coffee} /></span>
                      </td>
                      <td className={`px-2 text-center ${last ? "" : "border-b border-ink/8"}`}>
                        <span className="inline-grid place-items-center"><MarkIcon m={r.drink} /></span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. EVERY STRIP. ACCOUNTED FOR. */}
      <section id="facts" className="scroll-mt-24 bg-white" aria-labelledby="formula-h" data-testid="pdp-formula">
        <div className="wrap grid gap-10 py-16 md:grid-cols-[1fr_1.15fr] md:items-center md:gap-16 md:py-24">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] max-md:order-2">
            <Image src={strip} alt="One thin white strip between two fingertips." fill sizes="(max-width: 768px) 100vw, 44vw" className="object-cover" />
          </div>
          <div>
            <h2 id="formula-h" className="display display-italic text-[12vw] leading-[0.9] md:text-[clamp(40px,4.2vw,64px)]">
              Every strip. Accounted for<span className="text-pink">.</span>
            </h2>
            <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[14px] bg-ink/12">
              {[
                [`${caf.amount} mg`, "Caffeine"],
                [`${the.amount} mg`, "L-theanine"],
                ["0 g", "Sugar"],
                [`${PRODUCT.count}`, "Sealed strips per box"],
              ].map(([v, k]) => (
                <div key={k} className="bg-ivory px-5 py-5">
                  <dt className="sr-only">{k}</dt>
                  <dd className="text-[34px] leading-none font-black tracking-[-0.03em] md:text-[44px]">{v}</dd>
                  <dd className="mt-2 text-[12px] font-bold tracking-[0.08em] text-grey uppercase">{k}</dd>
                </div>
              ))}
            </dl>
            <details className="group mt-5 border-b border-ink/15">
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between text-[13px] font-black tracking-[0.06em] uppercase [&::-webkit-details-marker]:hidden">
                Full ingredients & safety
                <span className="text-xl leading-none font-normal transition-transform duration-200 group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <div className="space-y-3 pb-5 text-[14px] leading-relaxed text-grey">
                <p data-testid="usage">
                  Per strip: caffeine {caf.amount} {caf.unit} · L-theanine {the.amount} {the.unit} · vitamin B12 {b12.amount} {b12.unit} (100% DV, as methylcobalamin). No sugar.
                </p>
                <p>Other ingredients: {INGREDIENTS_OTHER}</p>
                <p>How to use: {DIRECTIONS.join(" ")}</p>
                <p>{WARNING}</p>
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* 4. THE DAY ISN'T DONE. */}
      <section className="relative isolate overflow-hidden bg-ink text-white" aria-labelledby="day-h">
        <div className="relative aspect-[4/5] md:aspect-[16/8]">
          <Image src={cyclist} alt="Black-and-white: a cyclist sits on a curb before a ride, holding up one Still ON. sachet." fill sizes="100vw" className="object-cover object-[50%_35%] md:hidden" />
          <Image src={cyclistWide} alt="Black-and-white, night street: a cyclist rests on the curb before a ride, one Still ON. sachet in hand." fill sizes="100vw" className="object-cover max-md:hidden" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent md:bg-gradient-to-r md:from-ink/60 md:via-transparent" aria-hidden="true" />
          <div className="wrap absolute inset-x-0 bottom-0 pb-10 md:top-0 md:flex md:flex-col md:justify-center md:pb-0">
            <h2 id="day-h" className="display display-italic text-[14vw] leading-[0.86] md:text-[clamp(56px,6vw,104px)]">
              The day
              <br />
              isn’t done<span className="text-pink">.</span>
            </h2>
            <p className="mt-4 max-w-[30ch] text-[15px] text-white/80">Printed inside every drawer. For the ride, the shift, the second half of the day.</p>
          </div>
        </div>
      </section>

      {/* 5. QUESTIONS */}
      <section id="questions" className="scroll-mt-24" aria-labelledby="q-h" data-testid="pdp-faq">
        <div className="wrap grid gap-8 py-16 md:grid-cols-[1fr_1.4fr] md:gap-14 md:py-24">
          <div>
            <h2 id="q-h" className="display display-italic text-[12vw] leading-[0.9] md:text-[clamp(40px,4.2vw,64px)]">
              Questions<span className="text-pink">.</span>
            </h2>
            <p className="mt-4 text-[15px] text-grey">
              <Link href="/faq" className="link-u font-bold text-ink">
                All questions
              </Link>
            </p>
          </div>
          <div className="border-t border-ink">
            {faq.map(([q, a]) => (
              <details key={q} className="group border-b border-ink/15">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between py-3 text-[15px] font-black uppercase [&::-webkit-details-marker]:hidden">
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
