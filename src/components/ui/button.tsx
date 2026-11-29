import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-on-dark hover:bg-primary-hover active:bg-primary-pressed",
        secondary: "bg-fill-1 text-text hover:bg-fill-2",
        outline:
          "border border-border bg-surface text-text hover:border-border-hover hover:bg-tint-hover-soft",
        ghost: "text-text hover:bg-tint-hover-soft active:bg-tint-pressed",
        danger: "bg-danger text-on-dark hover:opacity-90",
        link: "text-focus underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4 py-2 text-body",
        sm: "h-11 px-3 text-small",
        lg: "h-12 px-6 text-body",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
