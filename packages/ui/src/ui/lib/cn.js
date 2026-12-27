import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge needs to know the custom font sizes, otherwise "text-sm" and "text-muted" are seen as conflicting
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["2xs", "xs", "sm", "base", "md", "lg", "xl", "2xl"] }],
    },
  },
});

// Merge class names, the last Tailwind class wins (cn("h-7 px-2", "h-8") => "px-2 h-8")
export const cn = (...inputs) => twMerge(clsx(inputs));
