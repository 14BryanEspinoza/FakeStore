import type { ComponentPropsWithRef, ReactNode } from 'react';
import { buttonClasses, type ButtonVariant } from './buttonStyles';

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  children?: ReactNode;
  variant?: ButtonVariant;
}

export const Button = ({
  children,
  variant = 'primary',
  type = 'button',
  className,
  ...props
}: ButtonProps) => {
  return (
    <button type={type} className={buttonClasses(variant, className)} {...props}>
      {children}
    </button>
  );
};
