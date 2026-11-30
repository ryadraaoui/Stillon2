import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AngleLanding } from "@/components/AngleLanding";
import { ANGLES, getAngle } from "@/config/angles";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return ANGLES.map((a) => ({ angle: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/go/[angle]">): Promise<Metadata> {
  const a = getAngle((await params).angle);
  if (!a) return {};
  const title = `${a.name} Still ON. energy strips`;
  return {
    title: { absolute: title },
    description: `${a.sub} 40 mg caffeine + 40 mg L-theanine per strip. Pre-order now.`,
    alternates: { canonical: `/go/${a.slug}` },
    // ad landing pages: keep them out of search so each angle's traffic stays clean
    robots: { index: false, follow: true },
    openGraph: { title, description: a.sub, url: `/go/${a.slug}` },
  };
}

export default async function AnglePage({ params }: PageProps<"/go/[angle]">) {
  const a = getAngle((await params).angle);
  if (!a) notFound();
  return <AngleLanding angle={a} />;
}
