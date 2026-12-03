import type { Metadata } from "next";
import Image from "next/image";
import { Arrow } from "@/components/ui/arrow";
import { Star } from "@/components/ui/star";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sold out",
  description: `${site.name} is sold out. Stay tuned for the next drop.`,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

const socials = [
  { label: "Instagram", href: site.social.instagram },
  { label: "TikTok", href: site.social.tiktok },
].filter((social) => social.href);

export default function SoldOutPage() {
  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink px-4 md:px-8">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_45%,rgba(92,8,16,0.8),transparent_62%)]" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-linear-to-t from-ink to-transparent" />

      <div className="pointer-events-none absolute inset-0 -z-10 grid place-items-center">
        <div aria-hidden className="absolute w-[min(120vw,88vh)] rounded-full bg-[radial-gradient(circle,rgba(224,16,29,0.28),transparent_62%)] md:w-[min(80vw,92vh)]" />
        <Image
          src="/brand/sigil.png"
          alt=""
          width={1200}
          height={1200}
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 768px) 80vw, 120vw"
          className="w-[min(120vw,88vh)] animate-spin-slow opacity-25 md:w-[min(80vw,92vh)]"
        />
      </div>

      <header className="mx-auto flex w-full max-w-[1800px] animate-fade-in items-center justify-between py-6 md:py-8">
        <Image
          src="/brand/skr-logo.png"
          alt={site.name}
          width={103}
          height={56}
          quality={90}
          preload
          className="h-10 w-auto md:h-12"
        />
        <div className="flex items-center gap-3 label-mono text-white/55">
          <span className="hidden sm:inline">({site.drop})</span>
          <span className="flex items-center gap-2 border border-white/15 px-3 py-1.5 text-white/80">
            <span className="size-1.5 animate-blink rounded-full bg-blood" />
            Sold out
          </span>
        </div>
      </header>

      <div className="relative flex flex-1 flex-col items-center justify-center py-16 text-center">
        <p className="animate-rise label-mono text-blood">
          ({site.drop}) — {site.season}
        </p>

        <h1 className="mt-5 animate-rise font-display text-[28vw] leading-[0.78] uppercase tracking-[-0.01em] [text-shadow:0_0_90px_rgba(224,16,29,0.45)] md:text-[17vw]">
          <span className="block">Sold</span>
          <span className="block text-outline-red">Out</span>
        </h1>

        <p
          style={{ animationDelay: "0.15s" }}
          className="mt-8 max-w-md animate-rise text-lg uppercase leading-relaxed text-white/70 md:text-xl"
        >
          Stay tuned for the <span className="text-white">next drop.</span>
        </p>
        <p className="mt-3 label-mono text-white/40">{site.tagline}</p>

        {socials.length > 0 && (
          <div
            style={{ animationDelay: "0.25s" }}
            className="mt-10 flex animate-rise flex-wrap items-center justify-center gap-x-6 gap-y-3"
          >
            {socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 border border-white/15 px-5 py-3 label-mono text-white/70 transition-colors hover:border-blood hover:text-white"
              >
                <Star className="size-2.5 text-blood" />
                {social.label}
                <Arrow className="size-3 transition-transform duration-300 group-hover:translate-x-1" />
              </a>
            ))}
          </div>
        )}
      </div>

      <footer className="mx-auto flex w-full max-w-[1800px] flex-col items-center justify-between gap-2 border-t border-white/10 py-6 label-mono text-white/40 sm:flex-row">
        <span>© {new Date().getFullYear()} {site.name}. All rights reserved.</span>
        <span className="flex items-center gap-2">
          <Star className="size-3 text-blood" /> Underground wear — Maroc
        </span>
      </footer>
    </main>
  );
}
