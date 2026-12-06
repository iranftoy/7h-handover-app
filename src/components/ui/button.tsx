import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "filled" | "tonal" | "outlined" | "text" | "danger" | "elevated" | "glass";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "md-btn relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,box-shadow,color,transform] duration-200 ease-[var(--md-ease-standard)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]";

const variants: Record<ButtonVariant, string> = {
  filled: "bg-primary text-on-primary shadow-e1 hover:shadow-e2 hover:bg-primary/90",
  tonal:
    "bg-primary-container text-on-primary-container hover:shadow-e1 hover:brightness-[0.97] dark:hover:brightness-110",
  outlined:
    "border border-outline-variant text-on-surface hover:bg-on-surface/5 hover:border-outline",
  text: "text-primary hover:bg-primary/10",
  danger: "bg-error text-on-error shadow-e1 hover:bg-error/90",
  elevated: "bg-surface-container-low text-primary shadow-e1 hover:shadow-e2",
  glass: "bg-surface/70 text-on-primary-container backdrop-blur hover:bg-surface",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-6 text-[0.9375rem]",
  icon: "h-10 w-10 p-0",
};

export function buttonClasses(
  variant: ButtonVariant = "filled",
  size: ButtonSize = "md",
  className?: string
) {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "filled", size = "md", className, type, ...props }: ButtonProps) {
  return (
    <button type={type ?? "button"} className={buttonClasses(variant, size, className)} {...props} />
  );
}
