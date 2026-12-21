"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Images } from "lucide-react";

interface ImageSliderProps {
  images: string[];
  alt: string;
}

export function ImageSlider({ images, alt }: ImageSliderProps) {
  const safeImages =
    images.length > 0
      ? images
      : [
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
        ];

  const [index, setIndex] = useState(0);

  const prev = () =>
    setIndex((curr) => (curr - 1 + safeImages.length) % safeImages.length);
  const next = () => setIndex((curr) => (curr + 1) % safeImages.length);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#26262E] bg-[#141418] sm:aspect-[16/10]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={safeImages[index]}
          alt={`${alt} - ảnh ${index + 1}`}
          className="h-full w-full object-cover transition duration-300"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Ảnh trước"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-zinc-100 backdrop-blur-md transition hover:bg-black/80"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Ảnh tiếp theo"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-zinc-100 backdrop-blur-md transition hover:bg-black/80"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-xs font-medium text-zinc-100 backdrop-blur-sm">
          <Images className="h-3.5 w-3.5" />
          {index + 1} / {safeImages.length}
        </span>
      </div>

      {safeImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {safeImages.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setIndex(idx)}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border transition sm:h-20 sm:w-24 ${
                idx === index
                  ? "border-zinc-100 ring-1 ring-zinc-100"
                  : "border-[#26262E] opacity-60 hover:opacity-100"
              }`}
              aria-label={`Chọn ảnh ${idx + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
