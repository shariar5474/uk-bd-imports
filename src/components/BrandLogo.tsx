import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg" | "xl";
  href?: string;
  className?: string;
  priority?: boolean;
  showWordmark?: boolean;
}

const SIZE_MAP = {
  sm: { w: 46, h: 47, cls: "h-10 w-10", pad: "p-1" },
  md: { w: 66, h: 68, cls: "h-12 w-12 sm:h-14 sm:w-14", pad: "p-1" },
  lg: { w: 120, h: 123, cls: "h-20 w-20 sm:h-24 sm:w-24", pad: "p-1.5" },
  xl: { w: 180, h: 184, cls: "h-36 w-36 sm:h-44 sm:w-44", pad: "p-2.5" },
};

export function BrandLogo({
  variant = "light",
  size = "md",
  href = "/",
  className,
  priority = false,
  showWordmark = false,
}: BrandLogoProps) {
  const dim = SIZE_MAP[size];

  const emblem =
    variant === "dark" ? (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#FFF9F2] to-[#F3E6D2] ring-2 ring-[#C49A58]/80 shadow-md shrink-0",
          dim.cls,
          dim.pad
        )}
      >
        <Image
          src="/brand/uk-bd-logo.png"
          alt="UK-BD Imports — Global Products, Trusted Quality."
          width={dim.w}
          height={dim.h}
          priority={priority}
          className="w-full h-full object-contain select-none"
        />
      </span>
    ) : (
      <Image
        src="/brand/uk-bd-logo.png"
        alt="UK-BD Imports — Global Products, Trusted Quality."
        width={dim.w}
        height={dim.h}
        priority={priority}
        className={cn(
          size === "sm"
            ? "h-11 w-auto"
            : size === "md"
              ? "h-14 sm:h-16 w-auto"
              : size === "lg"
                ? "h-24 sm:h-28 w-auto"
                : "h-36 sm:h-44 w-auto",
          "object-contain select-none shrink-0"
        )}
      />
    );

  const wordmark = showWordmark ? (
    <span className="flex flex-col leading-none select-none">
      <span className="flex items-baseline gap-1.5">
        <span
          className={cn(
            "font-display font-bold tracking-[0.04em] bg-clip-text text-transparent",
            size === "sm"
              ? "text-lg sm:text-xl"
              : size === "lg"
                ? "text-2xl sm:text-3xl"
                : "text-xl sm:text-[26px]",
            variant === "dark"
              ? "bg-gradient-to-r from-[#FFF8E8] via-[#F2CE84] to-[#C49A58]"
              : "bg-gradient-to-r from-[#3A2118] via-[#75452D] to-[#C49A58]"
          )}
        >
          UK-BD
        </span>
        <span
          className={cn(
            "font-display font-semibold tracking-[0.18em] uppercase bg-clip-text text-transparent",
            size === "sm"
              ? "text-xs sm:text-sm"
              : size === "lg"
                ? "text-sm sm:text-base"
                : "text-xs sm:text-[15px]",
            variant === "dark"
              ? "bg-gradient-to-r from-[#E2B86B] to-[#FFF2D2]"
              : "bg-gradient-to-r from-[#75452D] to-[#C49A58]"
          )}
        >
          IMPORTS
        </span>
      </span>
      <span
        className={cn(
          "hidden sm:flex items-center gap-1.5 mt-1 text-[9.5px] font-medium tracking-[0.09em]",
          variant === "dark" ? "text-[#E8D8BE]/85" : "text-[#806B5A]"
        )}
      >
        <span className="inline-block w-3 h-[1px] bg-[#C49A58]" />
        <span>Global Products, Trusted Quality.</span>
      </span>
    </span>
  ) : null;

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 sm:gap-3 shrink-0", className)}>
      {emblem}
      {wordmark}
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      aria-label="UK-BD Imports Home"
      className="inline-flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C49A58] rounded-xl"
    >
      {content}
    </Link>
  );
}
