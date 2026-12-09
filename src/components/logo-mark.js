import { BRAND } from "@/config/brand";

// The logo: brand text (BRAND.mark, now "LC") on a tile in the three theme colours.
// `glass` is the white see-through version for coloured backgrounds.
const SIZES = {
  sm: "h-8 w-8 rounded-lg text-xs",
  md: "h-10 w-10 rounded-xl text-sm",
  lg: "h-16 w-16 rounded-2xl text-xl",
  xl: "h-24 w-24 rounded-[1.75rem] text-3xl",
};

export default function LogoMark({ size = "md", glass = false, className = "" }) {
  const look = glass
    ? "bg-white/15 text-white ring-1 ring-white/40 backdrop-blur-sm"
    : "bg-gradient-to-br from-primary via-secondary to-accent text-on-primary";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center font-extrabold tracking-tight ${SIZES[size]} ${look} ${className}`}
    >
      {BRAND.mark}
    </span>
  );
}
