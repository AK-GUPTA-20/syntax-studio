import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

let activeLenisInstance = null;

export function getLenisInstance() {
  return activeLenisInstance;
}

export function isReducedMotionPreferred() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

/**
 * Synchronizes Lenis smooth scrolling with GSAP ScrollTrigger.
 * Automatically disables smooth wheel interpolation when reduced-motion is requested
 * or on coarse-pointer touch screens to keep native touch physics crisp.
 */
export function useLenisGsapSync({ disabled = false } = {}) {
  useEffect(() => {
    if (typeof window === 'undefined' || disabled || isReducedMotionPreferred()) {
      return undefined;
    }

    const isTouchPrimary = window.matchMedia?.('(pointer: coarse)')?.matches;
    if (isTouchPrimary) {
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.2,
      autoRaf: false,
    });

    activeLenisInstance = lenis;

    const onScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onScroll);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', onScroll);
      lenis.destroy();
      if (activeLenisInstance === lenis) {
        activeLenisInstance = null;
      }
    };
  }, [disabled]);
}

/**
 * Coordinates GSAP ScrollTrigger choreography inside a scoped container ref.
 * Targets:
 * - [data-gsap-stagger]: children stagger-reveal on scroll
 * - [data-gsap-parallax="<yOffset>"]: subtle vertical parallax drift
 * - [data-gsap-draw]: SVG path stroke-dashoffset draw animation
 */
export function useGsapScrollChoreography(containerRef, deps = []) {
  useEffect(() => {
    if (typeof window === 'undefined' || isReducedMotionPreferred()) return undefined;
    const container = containerRef?.current;
    if (!container) return undefined;

    const ctx = gsap.context(() => {
      // Staggered grid/list children reveals
      const staggerGroups = container.querySelectorAll('[data-gsap-stagger]');
      staggerGroups.forEach((group) => {
        const items = group.querySelectorAll('[data-gsap-item]');
        if (!items.length) return;
        gsap.fromTo(
          items,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.58,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });

      // Subtle desktop-only parallax layers
      const isDesktopFine = window.matchMedia?.('(min-width: 1024px) and (pointer: fine)')?.matches;
      if (isDesktopFine) {
        const parallaxNodes = container.querySelectorAll('[data-gsap-parallax]');
        parallaxNodes.forEach((node) => {
          const offset = Number(node.getAttribute('data-gsap-parallax')) || -28;
          gsap.fromTo(
            node,
            { y: 0 },
            {
              y: offset,
              ease: 'none',
              scrollTrigger: {
                trigger: node.closest('section') || node,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });
      }

      // SVG stroke path reveal
      const svgPaths = container.querySelectorAll('[data-gsap-draw]');
      svgPaths.forEach((path) => {
        if (typeof path.getTotalLength !== 'function') return;
        const length = path.getTotalLength();
        if (!Number.isFinite(length) || length <= 0) return;
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: path.closest('svg') || path,
            start: 'top 85%',
            once: true,
          },
        });
      });
    }, container);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
