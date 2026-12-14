import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import React from 'react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'base' | 'lg';
  isLoading?: boolean;
  asChild?: boolean;
}

export function Button({
  className,
  variant = 'primary',
  size = 'base',
  isLoading = false,
  asChild = false,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const Component = asChild ? (React as any).Fragment : 'button';

  const variants = {
    primary: 'btn btn-primary',
    secondary: 'btn btn-secondary',
    ghost: 'btn btn-ghost',
    danger: 'btn btn-primary',
  };

  const sizes = {
    sm: 'btn-sm',
    base: '',
    lg: 'btn-lg',
  };

  const baseProps: any = { ...props };
  if (!asChild) {
    baseProps.className = cn(variants[variant], sizes[size], className);
    baseProps.disabled = disabled || isLoading;
  }

  return (
    <Component {...baseProps}>
      {isLoading ? (
        <>
          <span className="spinner" style={{ width: 16, height: 16 }} />
          <span className="visually-hidden">Loading...</span>
        </>
      ) : (
        children
      )}
    </Component>
  );
}

Button.displayName = 'Button';
