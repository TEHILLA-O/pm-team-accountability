import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/cn";

const styles = {
  primary: "bg-tide-900 text-[#f4efe6] hover:bg-tide-950",
  quiet: "bg-white/70 text-ink border border-line hover:bg-white",
  danger: "bg-[#fde8e4] text-late hover:bg-[#f8d5ce]",
  good: "bg-[#e5f4ec] text-good hover:bg-[#d7efe4]",
} as const;

export function Button({
  className,
  variant = "primary",
  asChild = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof styles;
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(
        "press inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
