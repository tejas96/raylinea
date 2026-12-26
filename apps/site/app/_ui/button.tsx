'use client';

import {
  Button as AnimatedButton,
  type ButtonProps as AnimatedButtonProps,
} from '@animate-ui/react/primitives/buttons/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import type { ComponentProps } from 'react';

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors duration-(--feedback) select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        quiet: 'bg-muted text-foreground',
        ghost: 'text-foreground',
      },
      size: {
        default: 'h-control px-4 text-sm',
        large: 'h-target px-5 text-[15px]',
        icon: 'size-target',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type Look = VariantProps<typeof buttonVariants>;
type ButtonProps = Extract<AnimatedButtonProps, { asChild?: false }> & Look;

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <AnimatedButton
      type={type}
      hoverScale={1.02}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

/** Looks and moves like a button, and goes to another page. */
export function ButtonLink({
  className,
  variant,
  size,
  children,
  ...props
}: ComponentProps<'a'> & Look) {
  return (
    <AnimatedButton asChild hoverScale={1.02}>
      <a className={cn(buttonVariants({ variant, size }), className)} {...props}>
        {children}
      </a>
    </AnimatedButton>
  );
}
