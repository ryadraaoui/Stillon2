import type { Metadata } from "next";
import { getCommerce } from "@/lib/commerce";
import { PRODUCT, SITE } from "@/lib/site";
import { Pdp } from "@/components/Pdp";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Caffeine strips N°01 — Energy strips, mint",
  description: "Caffeine, without the can. Dissolvable caffeine strips: 40 mg caffeine and 40 mg L-theanine per strip, no water needed. Mint. 30 individually sealed sachets per box.",
  alternates: { canonical: "/products/energy-strips" },
};

export default async function ProductPage({ searchParams }: PageProps<"/products/energy-strips">) {
  const [commerce, sp] = await Promise.all([getCommerce(), searchParams]);
  const live = commerce.mode === "live";
  const shop = commerce.mode === "shopify";
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `Still ON. Energy strips ${PRODUCT.number}, mint`,
    description: "Dissolvable caffeine strips. 40 mg caffeine and 40 mg L-theanine per strip. Mint. 30 individually sealed sachets per box.",
    brand: { "@type": "Brand", name: SITE.name },
    url: `${SITE.url}/products/energy-strips`,
    ...(live ? { offers: { "@type": "Offer", price: (commerce.price.amount / 100).toFixed(2), priceCurrency: commerce.price.currency.toUpperCase(), availability: "https://schema.org/InStock", url: `${SITE.url}/products/energy-strips` } } : {}),
    ...(shop ? { offers: commerce.offers.map((o) => ({ "@type": "Offer", name: `${o.boxes} box${o.boxes > 1 ? "es" : ""}`, price: o.oneTimePrice.toFixed(2), priceCurrency: commerce.currency, availability: "https://schema.org/PreOrder", url: `${SITE.url}/products/energy-strips` })) } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Pdp cancelled={sp?.checkout === "cancelled"} />
    </>
  );
}
