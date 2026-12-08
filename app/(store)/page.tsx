import type { Metadata } from "next";
import Link from "next/link";
import { CodSteps } from "@/components/home/cod-steps";
import { FeaturedSlider } from "@/components/home/featured-slider";
import { Hero } from "@/components/home/hero";
import { Lookbook } from "@/components/home/lookbook";
import { Manifesto } from "@/components/home/manifesto";
import { Marquee } from "@/components/home/marquee";
import { ParallaxMarquee } from "@/components/home/parallax-marquee";
import { RackCarousel } from "@/components/home/rack-carousel";
import { JsonLd } from "@/components/json-ld";
import { Arrow } from "@/components/ui/arrow";
import { getProducts } from "@/lib/products";
import { organizationJsonLd, pageSeo } from "@/lib/seo";
import { site } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = pageSeo({
  title: `${site.name} — Underground Streetwear`,
  description: site.description,
  path: "/",
});

export default async function HomePage() {
  const products = await getProducts();

  return (
    <>
      <Hero />
      <Marquee />

      <section id="the-drop" className="mx-auto max-w-[1800px] scroll-mt-24 px-4 pt-16 pb-28 md:px-8 md:pt-24 md:pb-36">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="label-mono text-blood">({site.drop}) — {String(products.length).padStart(2, "0")} pieces</p>
            <h2 className="mt-4 font-display text-6xl uppercase leading-[0.88] md:text-8xl">The drop</h2>
          </div>
          <Link href="/shop" className="group mb-2 flex items-center gap-2 label-mono text-white/70 hover:text-white">
            View all
            <Arrow className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <RackCarousel products={products} />
      </section>

      <FeaturedSlider products={products} />
      <Manifesto />
      <ParallaxMarquee />
      <Lookbook />
      <CodSteps />
      <JsonLd data={organizationJsonLd()} />
    </>
  );
}
