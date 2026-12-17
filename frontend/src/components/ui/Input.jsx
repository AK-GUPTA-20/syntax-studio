import React, { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

function FieldChrome({
  id,
  label,
  hint,
  error,
  required,
  labelRight,
  className = '',
  children,
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || labelRight) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={id} className="block text-xs font-semibold text-ink">
              {label}
              {required && (
                <span className="text-red-600 ml-0.5" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          )}
          {labelRight && <div className="text-xs text-ink-muted">{labelRight}</div>}
        </div>
      )}

      {/* Place hint above the control so autocomplete popovers do not obscure it */}
      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-muted leading-snug">
          {hint}
        </p>
      )}

      {children({ describedBy: [errorId, hintId].filter(Boolean).join(' ') || undefined })}

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700 leading-snug">
          {error}
        </p>
      )}
    </div>
  );
}

const BASE_CONTROL_CLASSES =
  'w-full rounded-xl border bg-surface text-sm text-ink placeholder:text-ink-subtle/70 transition-colors ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D] ' +
  'disabled:bg-canvas-subtle disabled:text-ink-muted disabled:cursor-not-allowed';

/**
 * Accessible text Input with label, hint, error state, and optional left/right adornments.
 */
export const Input = forwardRef(function Input(
  {
    id: providedId,
    label,
    hint,
    error,
    required,
    labelRight,
    leftIcon,
    rightElement,
    containerClassName = '',
    className = '',
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldChrome
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      labelRight={labelRight}
      className={containerClassName}
    >
      {({ describedBy }) => (
        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="absolute left-3.5 text-ink-subtle pointer-events-none inline-flex items-center"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={id}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={[
              BASE_CONTROL_CLASSES,
              'min-h-[40px] py-2',
              leftIcon ? 'pl-10' : 'pl-3.5',
              rightElement ? 'pr-10' : 'pr-3.5',
              error
                ? 'border-red-400 focus-visible:outline-red-600 dark:border-[#EF6E6E] dark:focus-visible:outline-[#EF6E6E]'
                : 'border-border hover:border-border-strong focus:border-emerald-600 dark:focus:border-[#E8A33D]',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            {...rest}
          />
          {rightElement && (
            <div className="absolute right-2.5 flex items-center">{rightElement}</div>
          )}
        </div>
      )}
    </FieldChrome>
  );
});

/**
 * Accessible Textarea primitive.
 */
export const Textarea = forwardRef(function Textarea(
  {
    id: providedId,
    label,
    hint,
    error,
    required,
    labelRight,
    rows = 4,
    containerClassName = '',
    className = '',
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldChrome
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      labelRight={labelRight}
      className={containerClassName}
    >
      {({ describedBy }) => (
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={[
            BASE_CONTROL_CLASSES,
            'px-3.5 py-2.5 leading-relaxed resize-y',
            error
              ? 'border-red-400 focus-visible:outline-red-600'
              : 'border-border hover:border-border-strong focus:border-emerald-600',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        />
      )}
    </FieldChrome>
  );
});

/**
 * Accessible native Select primitive.
 */
export const Select = forwardRef(function Select(
  {
    id: providedId,
    label,
    hint,
    error,
    required,
    labelRight,
    options = [],
    placeholder,
    containerClassName = '',
    className = '',
    children,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldChrome
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      labelRight={labelRight}
      className={containerClassName}
    >
      {({ describedBy }) => (
        <div className="relative">
          <select
            ref={ref}
            id={id}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={[
              BASE_CONTROL_CLASSES,
              'min-h-[40px] pl-3.5 pr-9 py-2 appearance-none cursor-pointer',
              error
                ? 'border-red-400 focus-visible:outline-red-600 dark:border-[#EF6E6E] dark:focus-visible:outline-[#EF6E6E]'
                : 'border-border hover:border-border-strong focus:border-emerald-600 dark:focus:border-[#E8A33D]',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            {...rest}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {children ||
              options.map((opt) =>
                typeof opt === 'string' ? (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ) : (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                )
              )}
          </select>
          <ChevronDown
            className="w-4 h-4 text-ink-subtle pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
      )}
    </FieldChrome>
  );
});

/**
 * Accessible toggle Switch primitive using native button[role="switch"].
 */
export const Switch = forwardRef(function Switch(
  {
    id: providedId,
    checked = false,
    onCheckedChange,
    onChange,
    label,
    description,
    disabled = false,
    className = '',
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = providedId || autoId;
  const labelId = label ? `${id}-label` : undefined;
  const descId = description ? `${id}-desc` : undefined;

  const handleToggle = (e) => {
    if (disabled) return;
    const next = !checked;
    onCheckedChange?.(next);
    onChange?.({ ...e, target: { ...e.target, checked: next } });
  };

  return (
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      {(label || description) && (
        <div className="space-y-0.5">
          {label && (
            <label
              id={labelId}
              htmlFor={id}
              className={`text-sm font-medium text-ink select-none ${
                disabled ? 'opacity-50' : 'cursor-pointer'
              }`}
            >
              {label}
            </label>
          )}
          {description && (
            <p id={descId} className="text-xs text-ink-muted leading-snug">
              {description}
            </p>
          )}
        </div>
      )}

      <button
        ref={ref}
        id={id}
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        onClick={handleToggle}
        className={[
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          checked ? 'bg-emerald-600 dark:bg-[#E8A33D]' : 'bg-border-strong',
        ].join(' ')}
        {...rest}
      >
        <span
          aria-hidden="true"
          className={[
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white dark:bg-[#0B0F14] shadow-sm ring-0 transition-transform duration-200',
            checked ? 'translate-x-5' : 'translate-x-0 dark:bg-[#E8EDF2]',
          ].join(' ')}
        />
      </button>
    </div>
  );
});

export default Input;
