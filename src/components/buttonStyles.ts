export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon' | 'danger' | 'cart';

const baseStyles =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors duration-200 disabled:pointer-events-none disabled:opacity-60';

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-accent px-5 py-2 text-accent-foreground hover:bg-accent-hover active:bg-accent-hover',
  secondary:
    'border border-border-strong bg-surface px-5 py-2 text-foreground hover:bg-surface-muted active:bg-surface-muted',
  ghost: 'px-3 py-2 text-foreground hover:bg-surface-muted active:bg-surface-muted',
  icon: 'size-11 border border-border-strong bg-surface text-foreground hover:bg-surface-muted active:bg-surface-muted',
  danger: 'px-3 py-2 text-danger hover:bg-surface-muted active:bg-surface-muted',
  cart: 'gap-1.5 border border-border-strong bg-surface px-3 text-foreground hover:bg-surface-muted active:bg-surface-muted',
};

export function buttonClasses(variant: ButtonVariant = 'primary', className?: string): string {
  return [baseStyles, variantStyles[variant], className].filter(Boolean).join(' ');
}
