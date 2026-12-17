import React, { createContext, useCallback, useContext, useId, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { SNAPPY_SPRING } from '../../motion/variants';

const TabsContext = createContext(null);

function useTabsContext(componentName) {
  const ctx = useContext(TabsContext);
  if (!ctx) {
    throw new Error(`${componentName} must be used inside <Tabs>.`);
  }
  return ctx;
}

/**
 * Accessible Tabs with Framer Motion layoutId animated indicator.
 * Supports both declarative `items` prop and compositional `<TabList>/<Tab>/<TabPanel>`.
 */
export function Tabs({
  items,
  value: controlledValue,
  defaultValue,
  onChange,
  onValueChange,
  variant = 'segmented', // 'segmented' | 'underline'
  ariaLabel = 'Tabs',
  activationMode = 'automatic', // 'automatic' | 'manual'
  className = '',
  tabListClassName = '',
  children,
}) {
  const scopeId = useId();
  const initial = defaultValue ?? items?.[0]?.id ?? '';
  const [internalValue, setInternalValue] = useState(initial);
  const isControlled = controlledValue !== undefined;
  const activeValue = isControlled ? controlledValue : internalValue;
  const tabRefs = useRef(new Map());

  const selectValue = useCallback(
    (next) => {
      if (!isControlled) {
        setInternalValue(next);
      }
      onChange?.(next);
      onValueChange?.(next);
    },
    [isControlled, onChange, onValueChange]
  );

  const registerTabRef = useCallback((val, node) => {
    if (node) {
      tabRefs.current.set(val, node);
    } else {
      tabRefs.current.delete(val);
    }
  }, []);

  const ctxValue = useMemo(
    () => ({
      scopeId,
      activeValue,
      selectValue,
      variant,
      activationMode,
      registerTabRef,
      tabRefs,
    }),
    [scopeId, activeValue, selectValue, variant, activationMode, registerTabRef]
  );

  return (
    <TabsContext.Provider value={ctxValue}>
      <LayoutGroup id={`tabs-${scopeId}`}>
        <div className={className}>
          {Array.isArray(items) ? (
            <>
              <TabList ariaLabel={ariaLabel} className={tabListClassName}>
                {items.map((item) => (
                  <Tab
                    key={item.id}
                    value={item.id}
                    disabled={item.disabled}
                    icon={item.icon}
                    badge={item.badge}
                  >
                    {item.label}
                  </Tab>
                ))}
              </TabList>
              {items.map((item) =>
                item.content !== undefined ? (
                  <TabPanel key={item.id} value={item.id} className="mt-4">
                    {item.content}
                  </TabPanel>
                ) : null
              )}
            </>
          ) : (
            children
          )}
        </div>
      </LayoutGroup>
    </TabsContext.Provider>
  );
}

export function TabList({ ariaLabel = 'Tabs', className = '', children }) {
  const { variant, activeValue, selectValue, activationMode } = useTabsContext('TabList');
  const listRef = useRef(null);

  const handleKeyDown = (e) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(e.key)) return;

    const list = listRef.current;
    if (!list) return;
    const enabledTabs = Array.from(
      list.querySelectorAll('[role="tab"]:not([disabled])')
    );
    if (enabledTabs.length === 0) return;

    const currentIndex = enabledTabs.indexOf(document.activeElement);
    let nextIndex = 0;

    if (e.key === 'ArrowRight') {
      nextIndex = currentIndex >= 0 ? (currentIndex + 1) % enabledTabs.length : 0;
    } else if (e.key === 'ArrowLeft') {
      nextIndex =
        currentIndex >= 0
          ? (currentIndex - 1 + enabledTabs.length) % enabledTabs.length
          : enabledTabs.length - 1;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = enabledTabs.length - 1;
    }

    e.preventDefault();
    const target = enabledTabs[nextIndex];
    target?.focus();
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    if (activationMode === 'automatic') {
      const nextVal = target?.dataset?.tabValue;
      if (nextVal !== undefined && nextVal !== activeValue) {
        selectValue(nextVal);
      }
    }
  };

  const containerStyle =
    variant === 'underline'
      ? 'flex items-center gap-1 border-b border-border overflow-x-auto'
      : 'inline-flex max-w-full items-center gap-1 p-1 rounded-xl bg-canvas-subtle border border-border overflow-x-auto';

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`${containerStyle} ${className}`}
    >
      {children}
    </div>
  );
}

export function Tab({ value, disabled = false, icon = null, badge = null, className = '', children }) {
  const { scopeId, activeValue, selectValue, variant, registerTabRef } = useTabsContext('Tab');
  const shouldReduceMotion = useReducedMotion();
  const isSelected = activeValue === value;
  const tabId = `${scopeId}-tab-${value}`;
  const panelId = `${scopeId}-panel-${value}`;

  return (
    <button
      ref={(node) => registerTabRef(value, node)}
      id={tabId}
      type="button"
      role="tab"
      data-tab-value={value}
      aria-selected={isSelected}
      aria-controls={panelId}
      tabIndex={isSelected ? 0 : -1}
      disabled={disabled}
      onClick={() => !disabled && selectValue(value)}
      className={[
        'relative flex-none inline-flex items-center justify-center gap-2 min-h-[36px] whitespace-nowrap select-none transition-colors',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]',
        'disabled:opacity-45 disabled:cursor-not-allowed',
        variant === 'underline'
          ? `px-3.5 py-2.5 text-sm font-medium ${
              isSelected ? 'text-emerald-800 dark:text-[#E8A33D]' : 'text-ink-muted hover:text-ink'
            }`
          : `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${
              isSelected ? 'text-ink' : 'text-ink-muted hover:text-ink'
            }`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isSelected && variant === 'segmented' && (
        <motion.span
          layoutId={`tab-pill-${scopeId}`}
          aria-hidden="true"
          transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
          className="absolute inset-0 rounded-lg bg-surface border border-border shadow-card"
        />
      )}

      {isSelected && variant === 'underline' && (
        <motion.span
          layoutId={`tab-underline-${scopeId}`}
          aria-hidden="true"
          transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
          className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-emerald-600 dark:bg-[#E8A33D]"
        />
      )}

      <span className="relative z-10 inline-flex items-center gap-1.5">
        {icon && <span className="inline-flex shrink-0" aria-hidden="true">{icon}</span>}
        <span>{children}</span>
        {badge !== null && badge !== undefined && (
          <span
            className={`px-1.5 py-0.5 text-[11px] font-mono rounded-full leading-none ${
              isSelected
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-[#E8A33D]/15 dark:text-[#E8A33D] dark:border-[#E8A33D]/35'
                : 'bg-surface border border-border text-ink-muted'
            }`}
          >
            {badge}
          </span>
        )}
      </span>
    </button>
  );
}

export function TabPanel({ value, keepMounted = false, className = '', children }) {
  const { scopeId, activeValue } = useTabsContext('TabPanel');
  const isSelected = activeValue === value;
  const tabId = `${scopeId}-tab-${value}`;
  const panelId = `${scopeId}-panel-${value}`;

  if (!isSelected && !keepMounted) {
    return null;
  }

  return (
    <div
      id={panelId}
      role="tabpanel"
      aria-labelledby={tabId}
      hidden={!isSelected}
      tabIndex={isSelected ? 0 : undefined}
      className={className}
    >
      {children}
    </div>
  );
}

export default Tabs;
