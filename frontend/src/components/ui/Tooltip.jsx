import React, { useEffect, useId, useRef, useState } from 'react';

const SIDE_CLASSES = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

/**
 * Lightweight, accessible Tooltip triggered on hover & keyboard focus and dismissed on Escape.
 */
export function Tooltip({
  content,
  side = 'top',
  delayMs = 150,
  className = '',
  children,
}) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef(0);
  const tooltipId = useId();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!content) return children;

  const show = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setOpen(true), delayMs);
  };

  const hide = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      hide();
    }
  };

  const trigger = React.isValidElement(children)
    ? React.cloneElement(children, {
        'aria-describedby': open ? tooltipId : children.props?.['aria-describedby'],
      })
    : children;

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={handleKeyDown}
    >
      {trigger}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={[
            'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-slate-900 text-white dark:bg-[#1A2230] dark:text-[#E8EDF2] dark:border dark:border-[#26303F] px-2.5 py-1.5 text-xs font-medium shadow-elevated',
            SIDE_CLASSES[side] || SIDE_CLASSES.top,
          ].join(' ')}
        >
          {content}
        </span>
      )}
    </span>
  );
}

export default Tooltip;
