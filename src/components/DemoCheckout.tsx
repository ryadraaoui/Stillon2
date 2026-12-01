"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { money, offerConfig } from "@/config/offers";

type Line = { id: string; offer: string | null; quantity: number; unit: number; total: number };
type DemoCart = { subtotal: number; totalQuantity: number; lines: Line[] };

/** What Shopify's checkout will receive, shown on a page that takes no payment. */
export function DemoCheckout() {
  const [cart, setCart] = useState<DemoCart | null>(null);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read the browser-kept demo cart once
      setCart(JSON.parse(localStorage.getItem("stillon.demo.cart") ?? "null"));
    } catch {}
  }, []);
  const lines = cart?.lines ?? [];
  return (
    <section className="wrap min-h-[80svh] bg-ivory pt-[calc(var(--header-h)+48px)] pb-24 text-ink">
      <div className="mx-auto max-w-[560px]">
        <p className="eyebrow text-pinkdeep">Preview only</p>
        <h1 className="display display-italic mt-3 text-[14vw] md:text-[4.4vw]">
          Demo checkout<span className="text-pink">.</span>
        </h1>
        <p className="mt-4 text-[16px] text-grey">This preview isn’t connected to Shopify, so nothing is charged. Once the store is connected, the Checkout button opens Shopify’s secure checkout with this exact cart.</p>
        <div className="mt-8 border-y border-ink/15" data-testid="demo-summary">
          {lines.length ? (
            lines.map((l) => {
              const o = offerConfig.offers.find((x) => x.id === l.offer);
              return (
                <div key={l.id} className="flex items-baseline justify-between border-b border-ink/10 py-4 last:border-0">
                  <span className="font-bold">
                    N°01 Energy Strips · {o ? `${o.boxes} ${o.boxes === 1 ? "box" : "boxes"}` : ""} × {l.quantity}
                  </span>
                  <span className="font-black tabular-nums">{money(l.total)}</span>
                </div>
              );
            })
          ) : (
            <p className="py-4 text-grey">Your demo cart is empty.</p>
          )}
        </div>
        {lines.length > 0 && (
          <p className="mt-4 flex items-baseline justify-between text-[18px] font-black">
            <span>Subtotal</span>
            <span className="tabular-nums">{money(cart!.subtotal)}</span>
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/products/energy-strips" className="btn btn-pink">
            Back to N°01
          </Link>
          <button
            type="button"
            className="btn btn-line"
            onClick={() => {
              try {
                localStorage.removeItem("stillon.demo.cart");
              } catch {}
              setCart(null);
              window.location.reload();
            }}
          >
            Clear demo cart
          </button>
        </div>
      </div>
    </section>
  );
}
