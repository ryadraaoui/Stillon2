import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEMO_SHOP } from "@/config/launch";
import { DemoCheckout } from "@/components/DemoCheckout";

export const metadata: Metadata = { title: "Demo checkout", robots: { index: false, follow: false } };

/** The end of the demo buying flow on previews. Never exists on production. */
export default function Page() {
  if (!DEMO_SHOP) notFound();
  return <DemoCheckout />;
}
