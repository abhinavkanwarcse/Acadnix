"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface AcadnixLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AcadnixLogoProps["size"]>, string> = {
  sm: "w-8 h-8 rounded-xl",
  md: "w-9 h-9 rounded-xl",
  lg: "w-10 h-10 rounded-2xl",
  xl: "w-28 h-28 sm:w-36 sm:h-36 rounded-3xl",
};

export function AcadnixLogo({ size = "md", className }: AcadnixLogoProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden shrink-0 shadow-lg shadow-indigo-500/25 ring-1 ring-white/20 bg-[#070b1a]",
        SIZE_CLASSES[size],
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/acadnix-logo.jpg"
        alt="Acadnix Logo"
        className="w-full h-full object-cover select-none"
        draggable={false}
      />
    </div>
  );
}
