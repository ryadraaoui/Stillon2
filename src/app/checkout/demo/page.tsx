import type { Metadata } from "next";
import { DemoGate } from "@/components/DemoGate";

export const metadata: Metadata = { title: "Demo checkout", robots: { index: false, follow: false } };

/** The end of the demo buying flow: previews, or production browsers unlocked with the access code. No payment. */
export default function Page() {
  return <DemoGate />;
}
