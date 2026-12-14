import React from 'react';
import { cn } from '@/lib/cn';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'base' | 'lg';
}

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'base',
  className,
  ...props
}: IconButtonProps) {
  const variants = {
    primary: 'btn btn-primary',
    secondary: 'btn btn-secondary',
    ghost: 'btn btn-ghost',
  };

  const sizes = {
    sm: 'btn-sm',
    base: '',
    lg: 'btn-lg',
  };

  return (
    <button
      className={cn(variants[variant], sizes[size], className)}
      aria-label={label}
      {...props}
    >
      {icon}
      <span className="visually-hidden">{label}</span>
    </button>
  );
}

IconButton.displayName = 'IconButton';
