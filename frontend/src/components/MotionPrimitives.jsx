import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useScroll,
  useTransform,
} from 'framer-motion';
import { STUDIO_EASE, SNAPPY_SPRING } from '../motion/variants';

// Shared singleton IntersectionObserver per configuration avoids N observers and scroll listeners
let sharedObserver = null;
const observerCallbacks = new WeakMap();

function getSharedObserver() {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = observerCallbacks.get(entry.target);
            if (cb) {
              cb();
              observerCallbacks.delete(entry.target);
            }
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );
  }
  return sharedObserver;
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

export function isFinePointerDevice() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches);
}

/**
 * GPU-composited scroll-reveal container using a single shared IntersectionObserver.
 * Respects `prefers-reduced-motion` and guarantees final visible state.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
  variant = 'fade-up', // 'fade-up' | 'fade-scale' | 'fade-left'
  as: Component = 'div',
  ...rest
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }

    // Reveal immediately if already inside viewport above fold
    const rect = el.getBoundingClientRect();
    if (rect.height > 0 && rect.top <= window.innerHeight * 0.94 && rect.bottom >= 0) {
      setVisible(true);
      return;
    }

    const observer = getSharedObserver();
    if (!observer) {
      setVisible(true);
      return;
    }

    observerCallbacks.set(el, () => setVisible(true));
    observer.observe(el);

    return () => {
      observerCallbacks.delete(el);
      observer.unobserve(el);
    };
  }, [visible]);

  const hiddenTransform =
    variant === 'fade-scale'
      ? 'scale3d(0.97, 0.97, 1) translate3d(0, 14px, 0)'
      : variant === 'fade-left'
      ? 'translate3d(-16px, 0, 0)'
      : 'translate3d(0, 18px, 0)';

  const style = prefersReducedMotion()
    ? undefined
    : {
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale3d(1, 1, 1)' : hiddenTransform,
        transition: `opacity 520ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 520ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
      };

  return (
    <Component
      ref={ref}
      style={style}
      className={`motion-reduce:opacity-100 motion-reduce:transform-none ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}

/**
 * Counts numeric part of formatted metrics (e.g., "50+", "850+", "99.9%", "24h")
 * when entering the viewport, preserving original string verbatim when static or reduced-motion.
 */
export function AnimatedMetric({ value, className = '' }) {
  const ref = useRef(null);
  const strValue = String(value ?? '');
  const match = strValue.match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
  const [display, setDisplay] = useState(strValue);
  const animatedRef = useRef(false);

  useEffect(() => {
    setDisplay(strValue);
    animatedRef.current = false;
  }, [strValue]);

  useEffect(() => {
    if (!match || prefersReducedMotion() || animatedRef.current) return;
    const el = ref.current;
    if (!el) return;

    const [, prefix, numRaw, suffix] = match;
    const target = Number(numRaw);
    if (!Number.isFinite(target) || target === 0) return;

    const decimals = numRaw.includes('.') ? numRaw.split('.')[1].length : 0;
    let rafId = 0;

    const startCount = () => {
      if (animatedRef.current) return;
      animatedRef.current = true;
      const start = performance.now();
      const duration = 850;

      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = target * eased;
        const formatted = decimals > 0 ? current.toFixed(decimals) : Math.round(current).toString();
        setDisplay(`${prefix}${formatted}${suffix}`);
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          setDisplay(strValue);
        }
      };

      rafId = requestAnimationFrame(step);
    };

    const observer = getSharedObserver();
    if (!observer) return;

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.95 && rect.bottom >= 0) {
      startCount();
    } else {
      observerCallbacks.set(el, startCount);
      observer.observe(el);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observerCallbacks.delete(el);
      observer.unobserve(el);
    };
  }, [strValue]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}

/**
 * Interactive spotlight card: subtle emerald radial gradient tracks cursor via CSS vars on pointer-fine screens.
 * Zero idle timers or layout recalculations outside active hover.
 */
export function SpotlightCard({ children, className = '', accent = 'emerald', ...rest }) {
  const cardRef = useRef(null);
  const rafRef = useRef(0);

  const handlePointerMove = (e) => {
    if (prefersReducedMotion() || !isFinePointerDevice()) return;
    const el = cardRef.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${Math.round(clientX - rect.left)}px`);
      el.style.setProperty('--spot-y', `${Math.round(clientY - rect.top)}px`);
    });
  };

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      data-spotlight-accent={accent}
      className={`spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

/**
 * Top reading/scroll progress bar backed by native CSS scroll-driven animations where supported,
 * falling back cleanly to rAF-throttled transform scaleX.
 */
export function ReadingProgressBar({ className = '' }) {
  const barRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const supportsScrollTimeline =
      typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'scroll()');
    if (supportsScrollTimeline) return;

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      el.style.transform = `scale3d(${ratio}, 1, 1)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 h-[2.5px] z-[60] pointer-events-none bg-transparent ${className}`}
    >
      <div
        ref={barRef}
        className="reading-progress-fill h-full w-full origin-left bg-gradient-to-r from-emerald-700 via-emerald-500 to-teal-600 dark:from-[#E8A33D] dark:via-[#5FC8C8] dark:to-[#E8A33D]"
      />
    </div>
  );
}

/**
 * Magnetic attraction wrapper for primary CTA buttons & interactive pills.
 * Disabled automatically on touch devices and when reduced-motion is enabled.
 */
export function MagneticButton({
  children,
  className = '',
  strength = 0.22,
  maxOffset = 8,
  as = 'div',
  ...rest
}) {
  const wrapperRef = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SNAPPY_SPRING);
  const springY = useSpring(y, SNAPPY_SPRING);
  const MotionTag = motion[as] || motion.div;

  const handlePointerMove = (e) => {
    if (prefersReducedMotion() || !isFinePointerDevice()) return;
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    x.set(Math.max(-maxOffset, Math.min(maxOffset, dx)));
    y.set(Math.max(-maxOffset, Math.min(maxOffset, dy)));
  };

  const handlePointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <MotionTag
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ x: springX, y: springY }}
      whileTap={prefersReducedMotion() ? undefined : { scale: 0.98 }}
      className={`inline-block ${className}`}
      {...rest}
    >
      {children}
    </MotionTag>
  );
}

/**
 * Accessible, SEO-safe Kinetic Typography heading reveal.
 * Renders full semantic text in DOM while masking/staggering individual words cleanly.
 */
export function KineticText({
  text = '',
  highlightWords = [],
  highlightClassName = 'gradient-text-emerald',
  className = '',
  stagger = 0.04,
  initialDelay = 0,
  immediate = true,
}) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const highlightSet = new Set(highlightWords.map((w) => w.toLowerCase()));
  const reduced = prefersReducedMotion();

  if (reduced) {
    return (
      <span className={className}>
        {words.map((word, idx) => {
          const isHighlighted = highlightSet.has(word.replace(/[.,!?]/g, '').toLowerCase());
          return (
            <React.Fragment key={idx}>
              <span className={isHighlighted ? highlightClassName : undefined}>{word}</span>
              {idx < words.length - 1 ? ' ' : ''}
            </React.Fragment>
          );
        })}
      </span>
    );
  }

  return (
    <span className={className}>
      {words.map((word, idx) => {
        const cleanWord = word.replace(/[.,!?]/g, '').toLowerCase();
        const isHighlighted = highlightSet.has(cleanWord);
        return (
          <React.Fragment key={`${word}-${idx}`}>
            <span className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]">
              <motion.span
                className={`inline-block ${isHighlighted ? highlightClassName : ''}`}
                initial={immediate ? { y: '90%', opacity: 0.25 } : false}
                animate={immediate ? { y: '0%', opacity: 1 } : undefined}
                whileInView={immediate ? undefined : { y: '0%', opacity: 1 }}
                viewport={immediate ? undefined : { once: true, amount: 0.2 }}
                transition={{
                  duration: 0.5,
                  delay: initialDelay + Math.min(idx * stagger, 0.45),
                  ease: STUDIO_EASE,
                }}
              >
                {word}
              </motion.span>
            </span>
            {idx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        );
      })}
    </span>
  );
}

/**
 * Lightweight scroll-linked parallax wrapper using Framer Motion useScroll/useTransform.
 * Disabled on coarse pointer (touch) or reduced motion.
 */
export function ParallaxDepth({ children, offset = 24, className = '' }) {
  const ref = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const update = () => setEnabled(!prefersReducedMotion() && isFinePointerDevice());
    update();
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    mq?.addEventListener?.('change', update);
    return () => {
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={enabled ? { y } : undefined}>{children}</motion.div>
    </div>
  );
}
