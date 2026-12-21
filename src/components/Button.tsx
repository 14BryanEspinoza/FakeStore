import type { ComponentPropsWithRef, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon';

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  children?: ReactNode;
  variant?: ButtonVariant;
}

const baseStyles =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors duration-200 disabled:pointer-events-none disabled:opacity-60';

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-accent px-5 py-2 text-accent-foreground hover:bg-accent-hover',
  secondary:
    'border border-border-strong bg-surface px-5 py-2 text-foreground hover:bg-surface-muted',
  ghost: 'px-3 py-2 text-foreground hover:bg-surface-muted',
  icon: 'size-11 border border-border bg-surface text-foreground hover:bg-surface-muted',
};

export const Button = ({
  children,
  variant = 'primary',
  type = 'button',
  className,
  ...props
}: ButtonProps) => {
  const classes = [baseStyles, variantStyles[variant], className].filter(Boolean).join(' ');

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
};
