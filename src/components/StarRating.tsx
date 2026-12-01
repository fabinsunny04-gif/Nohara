"use client";

import React, { useState } from "react";
import { Star } from "@phosphor-icons/react";

const RATING_LABELS: Record<number, string> = {
  1: "Needs work",
  2: "Fair",
  3: "Good fit",
  4: "Loved it",
  5: "Obsessed with it",
};

export function StarRatingDisplay({
  rating,
  size = 15,
  className = "",
  filledColorClass = "text-[#C58B2B]",
  emptyColorClass = "text-[#DDD3C4]",
}: {
  rating: number;
  size?: number;
  className?: string;
  filledColorClass?: string;
  emptyColorClass?: string;
}) {
  const safeRating = Math.max(0, Math.min(5, rating));

  return (
    <span
      role="img"
      aria-label={`Rated ${safeRating.toFixed(1)} out of 5 stars`}
      className={`inline-flex items-center gap-0.5 ${className}`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const fillFraction = Math.max(0, Math.min(1, safeRating - (starIndex - 1)));
        const fillPct = Math.round(fillFraction * 100);
        return (
          <span
            key={starIndex}
            className="relative inline-flex shrink-0"
            style={{ width: size, height: size }}
          >
            <Star
              size={size}
              weight="fill"
              className={emptyColorClass}
              aria-hidden="true"
            />
            {fillPct > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fillPct}%` }}
              >
                <Star
                  size={size}
                  weight="fill"
                  className={filledColorClass}
                  aria-hidden="true"
                />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

export function StarRatingInput({
  value,
  onChange,
  size = 26,
  disabled = false,
  onBlockedClick,
}: {
  value: number;
  onChange: (nextRating: number) => void;
  size?: number;
  disabled?: boolean;
  onBlockedClick?: (attemptedRating: number) => void;
}) {
  const [hoverValue, setHoverValue] = useState(0);
  const activeDisplay = hoverValue || value;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        role="radiogroup"
        aria-label="Rate product out of 5 stars"
        onMouseLeave={() => setHoverValue(0)}
        className="inline-flex items-center gap-1"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= activeDisplay;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`Rate ${star} out of 5 stars`}
              disabled={disabled}
              onMouseEnter={() => {
                if (!disabled) setHoverValue(star);
              }}
              onClick={() => {
                if (onBlockedClick) {
                  onBlockedClick(star);
                  return;
                }
                if (!disabled) {
                  onChange(star);
                }
              }}
              className={`p-1 rounded-md transition-transform duration-150 focus-ring cursor-pointer ${
                filled
                  ? "text-[#C58B2B] scale-105"
                  : "text-[#D4C8B8] hover:text-[#C58B2B]/70"
              } disabled:opacity-60`}
            >
              <Star
                size={size}
                weight={filled ? "fill" : "regular"}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
      {activeDisplay > 0 && (
        <span className="text-xs font-medium text-[#42050A]">
          {activeDisplay}/5 · {RATING_LABELS[activeDisplay]}
        </span>
      )}
    </div>
  );
}
