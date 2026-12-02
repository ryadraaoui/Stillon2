"use client";
import Link from "next/link";
import { DEMO_SHOP } from "@/config/launch";
import { useCart } from "./Cart";
import { DemoCheckout } from "./DemoCheckout";

/** The demo checkout exists on previews, and on production only for browsers unlocked with the access code. */
export function DemoGate() {
  const { access } = useCart();
  if (DEMO_SHOP || access) return <DemoCheckout />;
  return (
    <section className="wrap min-h-[70svh] pt-[calc(var(--header-h)+56px)] pb-24">
      <p className="text-[16px] text-grey">
        Nothing here yet. <Link href="/" className="link-u font-bold text-ink">Back home</Link>
      </p>
    </section>
  );
}
