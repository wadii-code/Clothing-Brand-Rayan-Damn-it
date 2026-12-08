"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  useVelocity,
  type MotionValue,
} from "framer-motion";
import type { Product } from "@/lib/types";
import { cn, formatPrice } from "@/lib/format";
import { useMorph } from "@/components/rack/morph-provider";
import { Arrow } from "@/components/ui/arrow";

const STORAGE_KEY = "skiro:rack-index";
const SPRING = { type: "spring", stiffness: 210, damping: 30, mass: 0.9 } as const;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function RackCarousel({ products }: { products: Product[] }) {
  const count = products.length;
  const reduce = useReducedMotion();
  const router = useRouter();
  const { begin } = useMorph();

  const stageRef = useRef<HTMLDivElement>(null);
  const [spacing, setSpacing] = useState(220);
  const [stageWidth, setStageWidth] = useState(1200);
  const [active, setActive] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeRef = useRef(0);
  const restoreRef = useRef(false);
  const movedRef = useRef(false);
  const wheelAt = useRef(0);

  const x = useMotionValue(0);
  const velocity = useVelocity(x);
  const spacingMV = useMotionValue(spacing);

  useEffect(() => {
    spacingMV.set(spacing);
  }, [spacing, spacingMV]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      setStageWidth(width);
      setSpacing(width < 480 ? 150 : width < 768 ? 174 : width < 1200 ? 212 : 248);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Restore the last focused piece when coming back from a product page.
  useEffect(() => {
    if (restoreRef.current) return;
    restoreRef.current = true;
    const saved = Number(window.sessionStorage.getItem(STORAGE_KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < count) {
      activeRef.current = saved;
      const frame = requestAnimationFrame(() => setActive(saved));
      return () => cancelAnimationFrame(frame);
    }
  }, [count]);

  useEffect(() => {
    x.set(-activeRef.current * spacing);
  }, [spacing, count, x]);

  const goTo = useCallback(
    (index: number, initialVelocity = 0) => {
      const next = clamp(index, 0, count - 1);
      activeRef.current = next;
      setActive(next);
      window.sessionStorage.setItem(STORAGE_KEY, String(next));
      if (reduce) {
        x.set(-next * spacing);
        return;
      }
      animate(x, -next * spacing, { ...SPRING, velocity: initialVelocity });
    },
    [count, spacing, x, reduce],
  );

  // Trackpad / mouse-wheel horizontal scroll steps the rack.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = Date.now();
      if (now - wheelAt.current < 260 || Math.abs(event.deltaX) < 10) return;
      wheelAt.current = now;
      goTo(activeRef.current + (event.deltaX > 0 ? 1 : -1));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [goTo]);

  const openProduct = useCallback(
    (product: Product, rect: DOMRect) => {
      if (exiting) return;
      window.sessionStorage.setItem(STORAGE_KEY, String(activeRef.current));
      begin({ slug: product.slug, src: product.rackImage ?? product.mainImage, rect });
      setSelectedId(product.id);
      setExiting(true);
      window.setTimeout(() => router.push(`/product/${product.slug}`), reduce ? 0 : 380);
    },
    [begin, exiting, reduce, router],
  );

  const cardW = Math.round(spacing * 0.82);
  const cardH = Math.round(cardW * 1.34);
  const stageHeight = cardH + 150;

  if (count === 0) return null;

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="The rack — featured pieces"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          goTo(activeRef.current + 1);
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goTo(activeRef.current - 1);
        }
      }}
      className="relative mt-14 select-none overflow-x-clip"
    >
      <RackRail width={stageWidth} spacing={spacing} exiting={exiting} />

      <motion.div
        ref={stageRef}
        drag={exiting ? false : "x"}
        style={{ x, height: stageHeight, marginTop: 58 }}
        dragConstraints={{ left: -(count - 1) * spacing, right: 0 }}
        dragElastic={0.14}
        dragMomentum={false}
        onDragStart={() => {
          movedRef.current = false;
        }}
        onDrag={(_, info) => {
          if (Math.abs(info.offset.x) > 8) movedRef.current = true;
        }}
        onDragEnd={(_, info) => {
          const projected = x.get() + info.velocity.x * 0.2;
          goTo(Math.round(-projected / spacing), info.velocity.x);
          window.setTimeout(() => {
            movedRef.current = false;
          }, 0);
        }}
        className={cn("relative touch-pan-y", exiting ? "cursor-default" : "cursor-grab active:cursor-grabbing")}
      >
        {products.map((product, index) => (
          <RackItem
            key={product.id}
            product={product}
            index={index}
            x={x}
            spacingMV={spacingMV}
            velocity={velocity}
            spacing={spacing}
            cardW={cardW}
            cardH={cardH}
            reduce={Boolean(reduce)}
            exiting={exiting}
            selected={selectedId === product.id}
            onOpen={(rect) => {
              if (movedRef.current) return;
              openProduct(product, rect);
            }}
          />
        ))}
      </motion.div>

      <motion.div
        animate={exiting ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mt-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-2">
          <RackButton label="Previous piece" onClick={() => goTo(activeRef.current - 1)} flip />
          <RackButton label="Next piece" onClick={() => goTo(activeRef.current + 1)} />
          <p aria-live="polite" className="ml-3 label-mono text-white/40">
            <span className="text-white/70">{String(active + 1).padStart(2, "0")}</span> /{" "}
            {String(count).padStart(2, "0")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden label-mono text-white/35 sm:inline">Drag · swipe · scroll</span>
          <div className="flex gap-1.5" role="group" aria-label="Choose a piece">
            {products.map((product, index) => (
              <button
                key={product.id}
                type="button"
                aria-current={index === active ? "true" : undefined}
                aria-label={product.name}
                onClick={() => goTo(index)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  index === active ? "w-8 bg-blood" : "w-3 bg-white/20 hover:bg-white/40",
                )}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function RackItem({
  product,
  index,
  x,
  spacingMV,
  velocity,
  spacing,
  cardW,
  cardH,
  reduce,
  exiting,
  selected,
  onOpen,
}: {
  product: Product;
  index: number;
  x: MotionValue<number>;
  spacingMV: MotionValue<number>;
  velocity: MotionValue<number>;
  spacing: number;
  cardW: number;
  cardH: number;
  reduce: boolean;
  exiting: boolean;
  selected: boolean;
  onOpen: (rect: DOMRect) => void;
}) {
  const u = useTransform<number, number>([x, spacingMV], ([xv, sv]) => (index * sv + xv) / Math.max(1, sv));
  const scale = useTransform(u, [-2.5, -1, 0, 1, 2.5], [0.86, 0.93, 1.08, 0.93, 0.86]);
  const arcY = useTransform(u, [-2.5, -1, 0, 1, 2.5], [-40, -14, 0, -14, -40]);
  const rotateY = useTransform(u, [-2.5, -1, 0, 1, 2.5], [15, 7, 0, -7, -15]);
  const baseTilt = useTransform(u, [-3, 0, 3], [-4.5, 0, 4.5]);
  const sway = useTransform(velocity, (v) => (reduce ? 0 : clamp(-v * 0.01, -12, 12)));
  const rotateZ = useTransform<number, number>([baseTilt, sway], ([a, b]) => a + b);
  const opacity = useTransform(u, [-3.4, -2.4, 0, 2.4, 3.4], [0, 1, 1, 1, 0]);
  const zIndex = useTransform(u, (value) => Math.round(10 - Math.abs(value) * 4));

  const src = product.rackImage ?? product.mainImage;

  return (
    <motion.div
      style={{ x: index * spacing, marginLeft: -cardW / 2, width: cardW, scale, y: arcY, rotateY, rotateZ, opacity, zIndex, transformPerspective: 1200 }}
      className="absolute top-0 left-1/2"
    >
      <motion.div
        animate={
          exiting
            ? selected
              ? { scale: 1.14, y: -6 }
              : { scale: 0.9, opacity: 0, filter: "blur(6px)", y: 24 }
            : { scale: 1, opacity: 1, filter: "blur(0px)", y: 0 }
        }
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.button
          type="button"
          whileHover={reduce || exiting ? undefined : { y: -10 }}
          transition={{ type: "spring", stiffness: 400, damping: 26 }}
          onClick={(event) => {
            const frame = event.currentTarget.querySelector<HTMLElement>("[data-rack-img]");
            onOpen((frame ?? event.currentTarget).getBoundingClientRect());
          }}
          className="group relative block w-full text-left"
          aria-label={`View ${product.name}`}
        >
          <Hanger />

          <div
            data-rack-img
            className="relative overflow-hidden border border-white/10 bg-smoke shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]"
            style={{ height: cardH }}
          >
            <Image
              src={src}
              alt={product.name}
              fill
              draggable={false}
              sizes={`${cardW}px`}
              className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105"
            />
            <span className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-transparent opacity-70" />

            <span
              className="pointer-events-none absolute top-2 right-2 origin-bottom-left rotate-[-5deg] bg-blood px-2 py-1 font-mono text-[11px] tracking-wide text-white shadow-lg"
            >
              {formatPrice(product.price)}
            </span>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 p-3 opacity-0 transition-all duration-300 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100">
              <p className="font-display text-lg uppercase leading-tight">{product.name}</p>
              <p className="mt-0.5 flex items-center gap-1.5 label-mono text-white/70">
                View piece
                <Arrow className="size-3.5 text-blood" />
              </p>
            </div>
          </div>
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

function Hanger() {
  return (
    <div className="flex h-7 justify-center" aria-hidden>
      <svg width="40" height="28" viewBox="0 0 40 28" fill="none" className="text-white/45">
        <path d="M20 27V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M20 9c0-4 2.6-6.5 6-6.5 3 0 5 1.8 5 4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M4 27h32" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="20" cy="9" r="1.6" fill="currentColor" />
      </svg>
    </div>
  );
}

function RackRail({ width, spacing, exiting }: { width: number; spacing: number; exiting: boolean }) {
  const railTop = 48;
  const safeWidth = Math.max(1, width);
  const half = safeWidth / 2;
  const uEnd = half / Math.max(1, spacing);
  const endRise = Math.min(36, 4 * uEnd * uEnd);
  const height = railTop * 2 + 12;
  const path = `M 0 ${railTop - endRise} Q ${half} ${railTop + endRise} ${safeWidth} ${railTop - endRise}`;

  return (
    <motion.svg
      aria-hidden
      width={safeWidth}
      height={height}
      viewBox={`0 0 ${safeWidth} ${height}`}
      preserveAspectRatio="none"
      animate={exiting ? { y: -44, opacity: 0 } : { y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.76, 0, 0.24, 1] }}
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
    >
      <defs>
        <linearGradient id="rack-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a2a2a" />
          <stop offset="0.5" stopColor="#c7c7c7" />
          <stop offset="1" stopColor="#2a2a2a" />
        </linearGradient>
      </defs>
      <path d={path} fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth="10" strokeLinecap="round" />
      <path d={path} fill="none" stroke="url(#rack-metal)" strokeWidth="5" strokeLinecap="round" />
      <path d={path} fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="1.4" strokeLinecap="round" transform="translate(0 -1.6)" />
    </motion.svg>
  );
}

function RackButton({ label, onClick, flip }: { label: string; onClick: () => void; flip?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="group flex size-11 items-center justify-center border border-white/20 transition-colors duration-300 hover:border-blood hover:bg-blood"
    >
      <Arrow
        className={cn(
          "size-4 transition-transform duration-300",
          flip ? "rotate-180 group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5",
        )}
      />
    </button>
  );
}
