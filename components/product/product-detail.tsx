"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { Product } from "@/lib/types";
import { cn, formatPrice } from "@/lib/format";
import { site } from "@/lib/site";
import { useMorph } from "@/components/rack/morph-provider";
import { Arrow } from "@/components/ui/arrow";
import { Star } from "@/components/ui/star";
import { ProductPurchase } from "./product-purchase";

type Detail = { title: string; body: string };

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

export function ProductDetail({
  product,
  images,
  details,
}: {
  product: Product;
  images: string[];
  details: Detail[];
}) {
  const heroRef = useRef<HTMLDivElement>(null);
  const { land, isPending } = useMorph();
  const reduce = useReducedMotion();
  const pending = isPending(product.slug);
  const landedRef = useRef(false);

  useEffect(() => {
    if (landedRef.current || !isPending(product.slug)) return;
    landedRef.current = true;
    const frame = requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      const el = heroRef.current;
      if (el) land(product.slug, el.getBoundingClientRect());
    });
    return () => cancelAnimationFrame(frame);
  }, [isPending, land, product.slug]);

  return (
    <section className="mx-auto grid max-w-[1800px] gap-10 px-4 pt-24 pb-24 md:grid-cols-12 md:gap-12 md:px-8 md:pt-28">
      <div className="md:col-span-7">
        <ProductShowcase
          images={images}
          name={product.name}
          heroRef={heroRef}
          animateIn={!pending && !reduce}
        />
      </div>

      <div className="md:col-span-5">
        <BackToRack />
        <motion.div
          variants={container}
          initial={reduce ? false : "hidden"}
          animate="show"
          className="md:sticky md:top-28"
        >
          <motion.nav
            variants={rise}
            aria-label="Breadcrumb"
            className="flex items-center gap-2 label-mono text-white/40"
          >
            <Link href="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-white">Shop</Link>
            <span>/</span>
            <span className="text-white/70">{product.category}</span>
          </motion.nav>

          <motion.h1
            variants={rise}
            className="mt-6 font-display text-6xl uppercase leading-[0.9] md:text-7xl"
          >
            {product.name}
          </motion.h1>

          <motion.div variants={rise} className="mt-5 flex flex-wrap items-center gap-4">
            <span className="font-display text-4xl text-blood">{formatPrice(product.price)}</span>
            <span className="flex items-center gap-2 border border-white/15 px-2 py-1 label-mono text-white/60">
              <Star className="size-2.5 text-blood" /> {site.drop}
            </span>
            <span className="flex items-center gap-2 border border-white/15 px-2 py-1 label-mono text-white/60">
              <span className="size-1.5 animate-blink rounded-full bg-blood" /> In stock
            </span>
          </motion.div>

          {product.description && (
            <motion.p variants={rise} className="mt-6 max-w-lg text-sm leading-relaxed text-white/60">
              {product.description}
            </motion.p>
          )}

          <motion.div variants={rise}>
            <ProductPurchase product={product} />
          </motion.div>

          <motion.div variants={rise} className="mt-10 border-t border-white/10">
            {details.map((detail) => (
              <details key={detail.title} className="group border-b border-white/10">
                <summary className="flex cursor-pointer list-none items-center justify-between py-5 font-display text-xl uppercase tracking-wide [&::-webkit-details-marker]:hidden">
                  {detail.title}
                  <span className="relative size-3">
                    <span className="absolute top-1/2 left-0 h-px w-3 bg-white" />
                    <span className="absolute top-1/2 left-0 h-px w-3 rotate-90 bg-white transition-transform duration-300 group-open:rotate-0" />
                  </span>
                </summary>
                <p className="pb-5 text-sm leading-relaxed text-white/55">{detail.body}</p>
              </details>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function BackToRack() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push("/#the-drop");
      }}
      className="group mb-6 inline-flex items-center gap-2 label-mono text-white/55 transition-colors hover:text-white"
    >
      <Arrow className="size-4 rotate-180 transition-transform duration-300 group-hover:-translate-x-1" />
      Back to rack
    </button>
  );
}

function ProductShowcase({
  images,
  name,
  heroRef,
  animateIn,
}: {
  images: string[];
  name: string;
  heroRef: React.RefObject<HTMLDivElement | null>;
  animateIn: boolean;
}) {
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  const src = images[active] ?? images[0];
  const label = (index: number) => (index === 0 ? "Front" : index === 1 ? "Back" : `View ${index + 1}`);
  const zoomed = hover || pinned;

  return (
    <div>
      <motion.div
        ref={heroRef}
        initial={animateIn ? { opacity: 0, scale: 0.98, clipPath: "inset(8% 0% 0% 0%)" } : false}
        animate={{ opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" }}
        transition={{ duration: 0.9, ease: EASE }}
        className="relative aspect-[3/4] overflow-hidden bg-smoke"
      >
        <motion.div
          key={src}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="absolute inset-0"
        >
          <Image
            ref={imageRef}
            src={src}
            alt={active === 0 ? name : `${name} — ${label(active)}`}
            fill
            preload={active === 0}
            sizes="(min-width: 768px) 58vw, 100vw"
            draggable={false}
            onMouseMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const x = ((event.clientX - rect.left) / rect.width) * 100;
              const y = ((event.clientY - rect.top) / rect.height) * 100;
              if (imageRef.current) imageRef.current.style.transformOrigin = `${x}% ${y}%`;
            }}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onClick={() => setPinned((value) => !value)}
            style={{ transform: zoomed ? "scale(1.8)" : "scale(1)" }}
            className={cn(
              "object-cover transition-transform duration-500 ease-out-expo will-change-transform",
              zoomed ? "cursor-zoom-out" : "cursor-zoom-in",
            )}
          />
        </motion.div>

        <span className="pointer-events-none absolute top-3 left-3 bg-blood px-2 py-1 label-mono text-white">
          New
        </span>
        <span className="pointer-events-none absolute right-3 bottom-3 bg-black/60 px-2 py-1 label-mono text-white/70 backdrop-blur">
          {zoomed ? "Move to explore" : "Hover / tap to zoom"}
        </span>
      </motion.div>

      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => {
                setActive(index);
                setPinned(false);
              }}
              aria-label={label(index)}
              aria-pressed={index === active}
              className={cn(
                "group relative aspect-square overflow-hidden border bg-smoke transition-colors",
                index === active ? "border-blood" : "border-white/10 hover:border-white/40",
              )}
            >
              <Image
                src={image}
                alt=""
                fill
                sizes="80px"
                className="object-cover opacity-75 transition-opacity group-hover:opacity-100"
              />
              <span
                className={cn(
                  "absolute inset-x-0 bottom-0 py-0.5 text-center label-mono text-[9px] leading-tight",
                  index === active ? "bg-blood text-white" : "bg-black/60 text-white/60",
                )}
              >
                {label(index)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
