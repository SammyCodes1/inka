import Link from "next/link";
import type { ReactNode } from "react";

const styles = {
  primary: "bg-accent text-white hover:bg-[#0c3128]",
  secondary:
    "border border-stone-300 bg-white text-stone-900 hover:bg-stone-50",
} as const;

type ButtonProps = {
  children: ReactNode;
  variant?: keyof typeof styles;
  href?: string;
  type?: "button" | "submit";
  disabled?: boolean;
};

export function Button({
  children,
  variant = "primary",
  href,
  type = "button",
  disabled = false,
}: ButtonProps) {
  const className = `inline-flex min-h-11 w-full items-center justify-center rounded-full px-5 text-sm font-semibold sm:w-auto ${styles[variant]} disabled:cursor-not-allowed disabled:opacity-60`;
  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={className} disabled={disabled}>
      {children}
    </button>
  );
}
