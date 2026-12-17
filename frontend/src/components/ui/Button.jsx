import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-emerald-700 text-white border border-emerald-700 hover:bg-emerald-800 hover:border-emerald-800 shadow-emerald-sm active:bg-emerald-900 dark:bg-[#E8A33D] dark:text-[#0B0F14] dark:border-[#E8A33D] dark:hover:bg-[#E8A33D]/90 dark:hover:border-[#E8A33D]/90 dark:shadow-none dark:font-semibold',
  secondary:
    'bg-canvas-subtle text-ink border border-border hover:bg-surface3 hover:border-border-strong',
  outline:
    'bg-surface text-ink border border-border hover:border-emerald-600/50 hover:bg-emerald-50/50 hover:text-emerald-800 dark:hover:border-[#5FC8C8]/60 dark:hover:bg-[#1A2230] dark:hover:text-[#5FC8C8]',
  ghost:
    'bg-transparent text-ink-muted border border-transparent hover:bg-canvas-subtle hover:text-ink',
  soft:
    'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 dark:bg-[#E8A33D]/15 dark:text-[#E8A33D] dark:border-[#E8A33D]/35 dark:hover:bg-[#E8A33D]/25',
  danger:
    'bg-red-600 text-white border border-red-600 hover:bg-red-700 hover:border-red-700 dark:bg-[#EF6E6E] dark:text-[#0B0F14] dark:border-[#EF6E6E] dark:hover:bg-[#EF6E6E]/90',
  'danger-outline':
    'bg-surface text-red-700 border border-red-200 hover:bg-red-50 hover:border-red-300 dark:text-[#EF6E6E] dark:border-[#EF6E6E]/35 dark:hover:bg-[#EF6E6E]/10',
};

const SIZE_CLASSES = {
  xs: 'min-h-[28px] px-2.5 py-1 text-xs rounded-md gap-1.5',
  sm: 'min-h-[34px] px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'min-h-[40px] px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'min-h-[46px] px-5 py-2.5 text-sm rounded-xl gap-2',
  icon: 'min-h-[36px] min-w-[36px] p-2 rounded-lg',
};

/**
 * Accessible Button primitive with Light & Green editorial styling.
 * Supports polymorphic rendering via `as` (e.g., `as={Link}`) and loading states.
 */
export const Button = forwardRef(function Button(
  {
    as: Component = 'button',
    type,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    leftIcon = null,
    rightIcon = null,
    className = '',
    children,
    ...rest
  },
  ref
) {
  const isNativeButton = Component === 'button';
  const isDisabled = Boolean(disabled || loading);

  const classes = [
    'inline-flex items-center justify-center font-medium transition-colors duration-150 btn-micro',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]',
    'disabled:opacity-50 disabled:pointer-events-none select-none',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    fullWidth ? 'w-full' : '',
    isDisabled && !isNativeButton ? 'opacity-50 pointer-events-none' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      ref={ref}
      type={isNativeButton ? type || 'button' : undefined}
      disabled={isNativeButton ? isDisabled : undefined}
      aria-disabled={!isNativeButton && isDisabled ? true : undefined}
      aria-busy={loading ? true : undefined}
      className={classes}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0" aria-hidden="true">{leftIcon}</span>
      )}
      {children}
      {!loading && rightIcon && (
        <span className="inline-flex shrink-0" aria-hidden="true">{rightIcon}</span>
      )}
    </Component>
  );
});

export default Button;
