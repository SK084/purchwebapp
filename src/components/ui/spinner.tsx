import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const spinnerVariants = cva(
  "inline-flex animate-spin rounded-full border-solid border-t-transparent",
  {
    variants: {
      size: {
        default: "h-4 w-4 border-2",
        sm: "h-3 w-3 border-[1.5px]",
        md: "h-6 w-6 border-2",
        lg: "h-8 w-8 border-3",
        xl: "h-12 w-12 border-4",
      },
      color: {
        primary: "border-primary",
        secondary: "border-secondary",
        destructive: "border-destructive",
        success: "border-success",
        warning: "border-warning",
        info: "border-info",
        current: "border-current",
        white: "border-white",
        black: "border-black",
      },
    },
    defaultVariants: {
      size: "default",
      color: "primary",
    },
  }
)

export interface SpinnerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "color">,
    VariantProps<typeof spinnerVariants> {}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size, color, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(spinnerVariants({ size, color, className }))}
      role="status"
      {...props}
    >
      <span className="sr-only">Loading...</span>
    </div>
  )
)
Spinner.displayName = "Spinner"

export { Spinner, spinnerVariants } 