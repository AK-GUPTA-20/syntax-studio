import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calculator,
  MessageSquare,
  Sparkles,
  X,
  ArrowRight,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import { STUDIO_SPRING } from '../motion/variants';
import { MagneticButton } from './MotionPrimitives';

export default function QuickActionPill() {
  const [isOpen, setIsOpen] = useState(false);
  const [showOnMobile, setShowOnMobile] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setShowOnMobile(window.scrollY > 220);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  // Don't render on admin dashboard
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <aside
      aria-label="Quick action reachout menu"
      className={`fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 transition-all duration-300 ${
        showOnMobile || isOpen
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-3 pointer-events-none sm:opacity-100 sm:translate-y-0 sm:pointer-events-auto'
      }`}
    >
      <AnimatePresence mode="wait">
        {isOpen ? (
          <motion.div
            key="expanded"
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={STUDIO_SPRING}
            className="glass-2 border border-border p-5 rounded-2xl shadow-elevated w-[calc(100vw-2rem)] max-w-xs relative"
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#6FCF97] motion-safe:animate-pulse" aria-hidden="true" />
                <span className="text-xs font-mono font-bold text-ink">Founders Available</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas-subtle transition-colors btn-micro"
                aria-label="Close reachout widget"
              >
                <X size={15} />
              </button>
            </div>

            <p className="text-xs text-ink-muted mb-4 font-sans leading-relaxed">
              Need an accurate timeline, architecture advice, or quick budget estimate?
            </p>

            <div className="space-y-2">
              <Link
                viewTransition
                to="/services#estimator"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl bg-canvas-subtle border border-border hover:border-emerald-300 hover:bg-emerald-50/70 dark:hover:border-[#E8A33D]/50 dark:hover:bg-[#E8A33D]/10 transition-all text-xs group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/35 dark:text-[#E8A33D] flex items-center justify-center">
                    <Calculator size={14} />
                  </div>
                  <div>
                    <div className="font-semibold text-ink group-hover:text-emerald-800 dark:group-hover:text-[#E8A33D] transition-colors">
                      Scope &amp; Cost Estimator
                    </div>
                    <div className="text-[11px] font-mono text-ink-muted">Instant price calculator</div>
                  </div>
                </div>
                <ArrowRight size={13} className="text-ink-subtle group-hover:text-emerald-700 dark:group-hover:text-[#E8A33D] arrow-nudge-icon" />
              </Link>

              <a
                href="https://wa.me/919027278481?text=Hi%20Syntax%20Studio%2C%20I%20would%20like%20to%20discuss%20a%20project%20scope."
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-canvas-subtle border border-border hover:border-teal-300 hover:bg-teal-50/60 dark:hover:border-[#5FC8C8]/50 dark:hover:bg-[#5FC8C8]/10 transition-all text-xs group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 dark:bg-[#5FC8C8]/15 dark:border-[#5FC8C8]/35 dark:text-[#5FC8C8] flex items-center justify-center">
                    <MessageSquare size={14} />
                  </div>
                  <div>
                    <div className="font-semibold text-ink group-hover:text-teal-700 dark:group-hover:text-[#5FC8C8] transition-colors">
                      Direct WhatsApp Chat
                    </div>
                    <div className="text-[11px] font-mono text-ink-muted">Chat with Akshat &amp; Vasu</div>
                  </div>
                </div>
                <ArrowRight size={13} className="text-ink-subtle group-hover:text-teal-700 dark:group-hover:text-[#5FC8C8] arrow-nudge-icon" />
              </a>

              <Link
                viewTransition
                to="/contact"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-between p-3 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-[#E8A33D] dark:text-[#0B0F14] dark:hover:bg-[#E8A33D]/90 font-semibold transition-all text-xs btn-micro shadow-emerald-sm dark:shadow-none"
              >
                <div className="flex items-center gap-2">
                  <Mail size={14} />
                  <span>Start a Project Inquiry</span>
                </div>
                <ArrowRight size={13} />
              </Link>
            </div>

            <div className="mt-3 pt-3 border-t border-border text-[11px] font-mono text-ink-muted flex items-center justify-between">
              <span className="flex items-center gap-1 text-emerald-700 dark:text-[#6FCF97] font-medium">
                <CheckCircle2 size={11} /> 24h Response SLA
              </span>
              <span>100% Confidential</span>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="collapsed"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={STUDIO_SPRING}
          >
            <MagneticButton strength={0.2}>
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="group flex items-center gap-2.5 px-4 py-2.5 rounded-full glass-2 border border-border hover:border-emerald-300 dark:hover:border-[#E8A33D]/60 text-ink hover:text-emerald-800 dark:hover:text-[#E8A33D] shadow-elevated transition-colors btn-micro"
                aria-label="Open reachout widget"
              >
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 dark:bg-[#6FCF97] opacity-60" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-[#6FCF97]" />
                </span>
                <span className="text-xs font-mono font-semibold text-ink group-hover:text-emerald-800 dark:group-hover:text-[#E8A33D] transition-colors flex items-center gap-1.5">
                  <Sparkles size={13} strokeWidth={1.75} aria-hidden="true" className="text-emerald-700 dark:text-[#E8A33D]" />
                  <span>Estimate Scope</span>
                </span>
              </button>
            </MagneticButton>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
}
