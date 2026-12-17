import React, { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { accordionContentVariants } from '../../motion/variants';

/**
 * Accessible Accordion built with heading + native <button aria-expanded> (not <details>/<summary>).
 */
export function Accordion({
  items = [],
  multiple = false,
  defaultOpenIds = [],
  headingLevel = 'h3',
  className = '',
}) {
  const baseId = useId();
  const [openIds, setOpenIds] = useState(() => new Set(defaultOpenIds));
  const shouldReduceMotion = useReducedMotion();
  const Heading = headingLevel;

  const toggle = (id) => {
    setOpenIds((prev) => {
      const next = new Set(multiple ? prev : []);
      if (prev.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {items.map((item, idx) => {
        const id = item.id ?? idx;
        const isOpen = openIds.has(id);
        const buttonId = `${baseId}-btn-${id}`;
        const panelId = `${baseId}-panel-${id}`;

        return (
          <div
            key={id}
            className={`rounded-2xl border transition-colors ${
              isOpen
                ? 'border-emerald-300 dark:border-[#E8A33D]/50 bg-surface shadow-card'
                : 'border-border bg-surface hover:border-border-strong'
            }`}
          >
            <Heading className="m-0">
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(id)}
                className="w-full min-h-[52px] px-5 py-4 flex items-center justify-between gap-4 text-left font-display font-semibold text-sm sm:text-base text-ink rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
              >
                <span className="flex items-center gap-3 min-w-0">
                  {item.icon && (
                    <span className="text-emerald-700 dark:text-[#E8A33D] shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span>{item.title}</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-emerald-700 dark:text-[#E8A33D]' : 'text-ink-subtle'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </Heading>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  variants={shouldReduceMotion ? undefined : accordionContentVariants}
                  initial={shouldReduceMotion ? { opacity: 1 } : 'collapsed'}
                  animate={shouldReduceMotion ? { opacity: 1 } : 'expanded'}
                  exit={shouldReduceMotion ? { opacity: 0 } : 'collapsed'}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 pt-1 text-sm text-ink-muted leading-relaxed border-t border-border/60">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export default Accordion;
