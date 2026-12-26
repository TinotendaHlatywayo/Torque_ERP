import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        default: "bg-brand-green-deep text-white hover:bg-brand-green hover:text-brand-green-ink",
        signal: "bg-brand-green text-brand-green-ink hover:bg-brand-green-deep hover:text-white",
        secondary: "bg-brand-surface text-brand-ink hover:bg-brand-line",
        destructive: "bg-red-700 text-white hover:bg-red-800",
        outline: "border border-brand-line bg-white text-brand-ink hover:border-brand-green hover:bg-brand-pale",
        ghost: "text-brand-ink hover:bg-brand-surface",
        link: "text-brand-green-deep underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 px-3",
        lg: "h-12 px-6",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  ),
)
Button.displayName = "Button"

export { Button }
