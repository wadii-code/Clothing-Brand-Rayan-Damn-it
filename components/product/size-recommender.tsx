"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cmToFeetInches, recommendSize, type Fit, type MeasureMode } from "@/lib/size-recommender";
import { cn } from "@/lib/format";
import { Star } from "@/components/ui/star";

const HEIGHT = { min: 150, max: 210 };
const WEIGHT = { min: 40, max: 140 };
const CHEST = { min: 70, max: 145 };

const FITS: { value: Fit; label: string; hint: string }[] = [
  { value: "slim", label: "Fitted / Slim", hint: "Close, clean" },
  { value: "regular", label: "Regular", hint: "True to size" },
  { value: "oversized", label: "Oversized / Loose", hint: "Heavy drape" },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function SizeRecommender({
  sizes,
  category,
  onSelect,
  className,
}: {
  sizes: string[];
  category: string;
  onSelect: (size: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [heightCm, setHeightCm] = useState(175);
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [mode, setMode] = useState<MeasureMode>("weight");
  const [weight, setWeight] = useState(72);
  const [chest, setChest] = useState(96);
  const [fit, setFit] = useState<Fit>("regular");

  // Apply-state is derived from the current inputs: change any measurement and the button resets.
  const signature = `${heightCm}|${mode}|${weight}|${chest}|${fit}`;
  const [appliedSignature, setAppliedSignature] = useState<string | null>(null);
  const applied = appliedSignature === signature;

  const value = mode === "weight" ? weight : chest;
  const recommendation = recommendSize({
    category,
    heightCm,
    mode,
    value,
    fit,
    availableSizes: sizes,
  });

  const heightDisplay = unit === "cm" ? heightCm : Math.round(heightCm / 2.54);
  const heightHelper = unit === "cm" ? `${cmToFeetInches(heightCm)}` : `${Math.round(heightCm)} cm`;

  const apply = () => {
    onSelect(recommendation.size);
    setAppliedSignature(signature);
  };

  return (
    <div className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="group flex w-full items-center justify-between border border-white/15 bg-coal px-4 py-3 transition-colors hover:border-white/35"
      >
        <span className="flex items-center gap-2.5 label-mono text-white/70 transition-colors group-hover:text-white">
          <Star className="size-3 text-blood" />
          Find my perfect size
        </span>
        <span className="relative size-3 text-white/60">
          <span className="absolute top-1/2 left-0 h-px w-3 bg-current" />
          <span
            className={cn(
              "absolute top-1/2 left-0 h-px w-3 bg-current transition-transform duration-300",
              open ? "rotate-0" : "rotate-90",
            )}
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="recommender"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-6 border border-t-0 border-white/15 bg-coal p-5">
              {/* Height */}
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="label-mono text-white/50">Height (length)</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      value={heightDisplay}
                      min={unit === "cm" ? HEIGHT.min : Math.round(HEIGHT.min / 2.54)}
                      max={unit === "cm" ? HEIGHT.max : Math.round(HEIGHT.max / 2.54)}
                      onChange={(event) => {
                        if (event.target.value === "") return;
                        const raw = Number(event.target.value);
                        if (Number.isNaN(raw)) return;
                        const cm = unit === "cm" ? raw : raw * 2.54;
                        setHeightCm(clamp(Math.round(cm), HEIGHT.min, HEIGHT.max));
                      }}
                      aria-label={`Height in ${unit === "cm" ? "centimetres" : "inches"}`}
                      className="w-16 border border-white/15 bg-transparent px-2 py-1 text-right font-mono text-sm focus:border-white focus:outline-none"
                    />
                    <div className="flex overflow-hidden border border-white/15">
                      {(["cm", "in"] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setUnit(option)}
                          aria-pressed={unit === option}
                          className={cn(
                            "px-2 py-1 label-mono transition-colors",
                            unit === option ? "bg-blood text-white" : "text-white/50 hover:text-white",
                          )}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <input
                  type="range"
                  min={unit === "cm" ? HEIGHT.min : Math.round(HEIGHT.min / 2.54)}
                  max={unit === "cm" ? HEIGHT.max : Math.round(HEIGHT.max / 2.54)}
                  step={1}
                  value={heightDisplay}
                  onChange={(event) => {
                    const raw = Number(event.target.value);
                    setHeightCm(unit === "cm" ? raw : Math.round(raw * 2.54));
                  }}
                  aria-label="Height slider"
                  className="mt-3 w-full accent-blood"
                />
                <Ticks />
                <div className="mt-1 flex justify-between label-mono text-white/30">
                  <span>{unit === "cm" ? "150 cm" : "4'11\""}</span>
                  <span className="text-blood">{heightHelper}</span>
                  <span>{unit === "cm" ? "210 cm" : "6'11\""}</span>
                </div>
              </div>

              {/* Width / body measure */}
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="label-mono text-white/50">Width / body measure</p>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={value}
                    min={mode === "weight" ? WEIGHT.min : CHEST.min}
                    max={mode === "weight" ? WEIGHT.max : CHEST.max}
                    onChange={(event) => {
                      if (event.target.value === "") return;
                      const raw = Number(event.target.value);
                      if (Number.isNaN(raw)) return;
                      if (mode === "weight") setWeight(clamp(Math.round(raw), WEIGHT.min, WEIGHT.max));
                      else setChest(clamp(Math.round(raw), CHEST.min, CHEST.max));
                    }}
                    aria-label={mode === "weight" ? "Weight in kilograms" : "Chest in centimetres"}
                    className="w-16 border border-white/15 bg-transparent px-2 py-1 text-right font-mono text-sm focus:border-white focus:outline-none"
                  />
                </div>
                <div className="mt-3 flex gap-1">
                  {(
                    [
                      { value: "weight", label: "Weight (kg)" },
                      { value: "chest", label: "Chest / Waist (cm)" },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setMode(option.value)}
                      aria-pressed={mode === option.value}
                      className={cn(
                        "px-3 py-1.5 label-mono transition-colors",
                        mode === option.value
                          ? "border border-blood bg-blood/15 text-white"
                          : "border border-white/15 text-white/50 hover:text-white",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={mode === "weight" ? WEIGHT.min : CHEST.min}
                  max={mode === "weight" ? WEIGHT.max : CHEST.max}
                  step={1}
                  value={value}
                  onChange={(event) => {
                    const raw = Number(event.target.value);
                    if (mode === "weight") setWeight(raw);
                    else setChest(raw);
                  }}
                  aria-label="Body measure slider"
                  className="mt-3 w-full accent-blood"
                />
                <Ticks />
                <div className="mt-1 flex justify-between label-mono text-white/30">
                  <span>
                    {mode === "weight" ? `${WEIGHT.min} kg` : `${CHEST.min} cm`}
                  </span>
                  <span>
                    {mode === "weight" ? `${WEIGHT.max} kg` : `${CHEST.max} cm`}
                  </span>
                </div>
              </div>

              {/* Fit */}
              <div>
                <p className="label-mono text-white/50">Preferred fit</p>
                <div className="mt-3 grid grid-cols-3 gap-1">
                  {FITS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFit(option.value)}
                      aria-pressed={fit === option.value}
                      className={cn(
                        "flex flex-col items-center gap-0.5 border px-1 py-2 transition-colors",
                        fit === option.value
                          ? "border-blood bg-blood/15 text-white"
                          : "border-white/15 text-white/55 hover:border-white/40 hover:text-white",
                      )}
                    >
                      <span className="label-mono leading-tight">{option.label}</span>
                      <span className="text-[10px] text-white/35">{option.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Result */}
              <div className="border border-blood/50 bg-blood/10 p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="label-mono text-blood">Recommended size</p>
                    <p className="mt-1 font-display text-5xl leading-none uppercase">{recommendation.size}</p>
                  </div>
                  <motion.button
                    key={`${recommendation.size}-${applied}`}
                    type="button"
                    onClick={apply}
                    initial={{ scale: applied ? 0.94 : 1 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                    className={cn(
                      "shrink-0 px-4 py-3 font-display text-sm uppercase tracking-wider transition-colors",
                      applied ? "bg-white text-black" : "bg-blood text-white hover:bg-white hover:text-black",
                    )}
                  >
                    {applied ? `Size ${recommendation.size} selected` : `Select size ${recommendation.size}`}
                  </motion.button>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-white/65">{recommendation.explanation}</p>
                {recommendation.betweenNote && (
                  <p className="mt-1.5 label-mono text-white/40">{recommendation.betweenNote}</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Ticks() {
  return (
    <div className="mt-1.5 flex justify-between" aria-hidden>
      {Array.from({ length: 9 }).map((_, index) => (
        <span
          key={index}
          className={cn("w-px bg-white/20", index % 2 === 0 ? "h-2" : "h-1")}
        />
      ))}
    </div>
  );
}
