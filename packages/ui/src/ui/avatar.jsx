import { cva } from "class-variance-authority";
import { cn } from "./lib/cn";

const avatarVariants = cva("inline-flex shrink-0 select-none items-center justify-center font-semibold", {
  variants: {
    shape: {
      circle: "rounded-full",
      square: "rounded-[5px]",
    },
    size: {
      xs: "size-5 text-[10px]",
      sm: "size-[22px] text-[10px]",
      md: "size-7 text-2xs",
      lg: "size-9 text-sm",
    },
    tone: {
      primary: "bg-primary text-primary-foreground",
      soft: "bg-primary-avatar text-primary-hover",
      neutral: "bg-fill text-secondary",
    },
  },
  defaultVariants: {
    shape: "circle",
    size: "sm",
    tone: "neutral",
  },
});

// "Marc Delalonde" => "MD"
export const getInitials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

// src: photo of the user (the initials are shown when it is missing)
export const Avatar = ({ name, initials, src, shape, size, tone, className, ...props }) =>
  src ? (
    <img
      src={src}
      alt=""
      className={cn(avatarVariants({ shape, size }), "border-0 bg-fill object-cover", className)}
      {...props}
    />
  ) : (
    <span className={cn(avatarVariants({ shape, size, tone }), className)} aria-hidden="true" {...props}>
      {initials || getInitials(name)}
    </span>
  );

// Name of a user: "Grace Hopper", or the email when there is no name
export const userDisplayName = (user) => {
  if (!user) {
    return "";
  }
  const name = [user.firstname, user.lastname].filter(Boolean).join(" ");
  return name || user.email || "";
};
