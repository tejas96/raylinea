import { spring, transition, useTempoTransition } from '@animate-ui/react/utils/motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { AnimatePresence, motion } from 'motion/react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from './cn';
import { Press, PressLink, type PressProps } from './press';
import { Spinner } from './spinner';

export const buttonVariants = cva(
  'relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap no-underline transition-[color,background-color,box-shadow] select-none off:cursor-not-allowed off:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 off:[&_svg]:text-inherit!',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover active:bg-primary-pressed off:bg-control-off off:text-disabled [&_svg]:text-inherit!',
        outline:
          'bg-card text-foreground shadow-xs inset-ring inset-ring-input hover:bg-muted active:bg-accent off:bg-control-off off:text-disabled off:inset-ring-0',
        control:
          'bg-control text-foreground shadow-xs ring ring-border hover:bg-accent active:bg-accent off:bg-control-off off:text-disabled off:ring-0',
        ghost:
          'text-muted-foreground hover:bg-accent hover:text-foreground active:bg-accent off:bg-transparent off:text-disabled',
        destructive:
          'bg-destructive text-primary-foreground hover:bg-destructive-hover off:bg-control-off off:text-disabled [&_svg]:text-inherit!',
      },
      size: {
        sm: 'h-(--button-h) gap-1.5 rounded-sm px-3 text-body-sm [--button-h:var(--control-h-sm)]',
        default: 'h-(--button-h) px-4 text-sm [--button-h:var(--control-h-md)]',
        lg: 'h-(--button-h) px-5 text-sm [--button-h:var(--control-h-lg)]',
        xl: 'h-(--button-h) px-6 text-body-lg [--button-h:var(--sp-12)]',
        icon: 'size-control min-h-touch min-w-touch shrink-0 p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type Look = VariantProps<typeof buttonVariants>;

export type ButtonProps = PressProps &
  Look & {
    /**
     * Its act is out: a spinner comes over the words, which keep their room, so the button does not
     * change width. Give `true` or `false` where an act can be out, and nothing where it cannot.
     */
    busy?: boolean;
  };

export function Button({ className, variant, size, busy, children, ...props }: ButtonProps) {
  return (
    <Press
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      aria-busy={busy}
      {...props}
    >
      {busy === undefined ? children : <Working busy={busy}>{children}</Working>}
    </Press>
  );
}

/** Looks and moves as a button, and opens an address. */
export function ButtonLink({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof PressLink> & Look) {
  return (
    <PressLink
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

function Working({ busy, children }: { busy: boolean; children: ReactNode }) {
  const pop = useTempoTransition(spring.pop);
  const leave = useTempoTransition(transition.popOut);
  return (
    <>
      <span
        className={cn(
          'flex min-w-0 items-center justify-center gap-[inherit] transition-opacity',
          busy && 'opacity-0',
        )}
      >
        {children}
      </span>
      <AnimatePresence initial={false}>
        {busy ? (
          <motion.span
            key="spinner"
            className="absolute inset-0 grid place-items-center"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7, transition: leave }}
            transition={pop}
          >
            <Spinner />
          </motion.span>
        ) : null}
      </AnimatePresence>
    </>
  );
}
