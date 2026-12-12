import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/25 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#B45309] text-white hover:bg-amber-800",
        secondary:
          "bg-[#F7F8FA] text-[#343744] border border-[#E6E8EC] hover:bg-[#F0F1F4]",
        outline:
          "border border-[#E6E8EC] bg-white text-[#12131A] hover:bg-[#F7F8FA]",
        ghost: "text-[#5B616E] hover:bg-[#F7F8FA] hover:text-[#12131A]",
        success: "bg-[#D8F2E7] text-[#315D4A] hover:bg-[#C8E8D8]",
        destructive: "bg-[#F8DADD] text-[#89565B] hover:bg-[#F3C9CE]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { buttonVariants };
