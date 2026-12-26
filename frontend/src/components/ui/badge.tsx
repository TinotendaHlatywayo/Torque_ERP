import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none transition-colors",
  {
    variants: {
      variant: {
        default: "border-brand-green/25 bg-brand-pale text-brand-green-deep",
        neutral: "border-brand-line bg-white text-brand-ink",
        signal: "border-brand-signal/30 bg-brand-signal/10 text-brand-signal-deep",
        success: "border-brand-success/25 bg-brand-success/10 text-brand-success",
        outline: "border-brand-ink/20 bg-transparent text-brand-ink",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge }
