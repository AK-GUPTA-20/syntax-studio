import React, { useState, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { FaqSkeleton } from './SkeletonLoader';
import { Link } from 'react-router-dom';
import { accordionContentVariants } from '../motion/variants';

export default function FaqAccordion({ customFaqs, faqs: faqsProp, loading = false }) {
  const [openIndex, setOpenIndex] = useState(0);
  const baseId = useId();

  if (loading) {
    return <FaqSkeleton />;
  }

  const faqs =
    faqsProp && faqsProp.length > 0
      ? faqsProp
      : customFaqs && customFaqs.length > 0
      ? customFaqs
      : [];

  if (!faqs || faqs.length === 0) {
    return (
      <div className="p-8 rounded-2xl border border-border bg-surface text-center space-y-3 font-mono text-xs shadow-card">
        <HelpCircle size={24} className="text-emerald-700 dark:text-[#E8A33D] mx-auto" aria-hidden="true" />
        <p className="text-ink font-semibold">No published FAQs at this moment.</p>
        <p className="text-ink-muted text-xs font-sans">
          Have specific technical questions about your project scope or sprint timelines?
        </p>
        <Link
          viewTransition
          to="/contact"
          className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-900 dark:text-[#E8A33D] dark:hover:text-[#5FC8C8] font-semibold hover:underline pt-1"
        >
          <span>Ask our engineers directly →</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;
        const questionText = faq.q || faq.question || '';
        const answerText = faq.a || faq.answer || '';
        const btnId = `${baseId}-faq-btn-${idx}`;
        const panelId = `${baseId}-faq-panel-${idx}`;

        return (
          <div
            key={idx}
            className={`rounded-2xl border transition-all ${
              isOpen
                ? 'bg-surface border-emerald-300 dark:border-[#E8A33D]/55 shadow-card'
                : 'bg-surface border-border hover:border-border-strong'
            }`}
          >
            <button
              id={btnId}
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 font-display font-semibold text-ink text-base sm:text-lg rounded-2xl"
              aria-expanded={isOpen}
              aria-controls={panelId}
            >
              <div className="flex items-center gap-3 min-w-0">
                <HelpCircle
                  size={18}
                  className={`shrink-0 transition-colors ${
                    isOpen
                      ? 'text-emerald-700 dark:text-[#E8A33D]'
                      : 'text-teal-700 dark:text-[#5FC8C8]'
                  }`}
                  aria-hidden="true"
                />
                <span>{questionText}</span>
              </div>
              <ChevronDown
                size={18}
                className={`text-ink-muted shrink-0 transition-transform duration-300 ${
                  isOpen ? 'rotate-180 text-emerald-700 dark:text-[#E8A33D]' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  key="content"
                  variants={accordionContentVariants}
                  initial="collapsed"
                  animate="expanded"
                  exit="collapsed"
                  className="overflow-hidden"
                >
                  <div className="px-5 sm:px-6 pb-6 pt-3 text-sm text-ink-muted font-sans leading-relaxed border-t border-border/70 pl-12">
                    {answerText}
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
