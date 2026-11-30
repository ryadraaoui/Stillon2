import { Home } from "@/components/Home";
import { SITE } from "@/lib/site";

/** Short homepage: what it is → why → how → when → buy → answers → closer. */
export default function Page() {
  const ld = { "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url: SITE.url, logo: `${SITE.url}/icon.svg` };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Home />
    </>
  );
}
