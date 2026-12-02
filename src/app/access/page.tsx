import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessForm } from "@/components/AccessForm";

export const metadata: Metadata = { title: "Access code", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <section className="wrap min-h-[80svh] bg-ivory pt-[calc(var(--header-h)+56px)] pb-24 text-ink">
      <div className="mx-auto max-w-[480px]">
        <Suspense>
          <AccessForm />
        </Suspense>
      </div>
    </section>
  );
}
