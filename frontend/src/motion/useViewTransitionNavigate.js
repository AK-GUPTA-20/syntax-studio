import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { isReducedMotionPreferred } from './useSmoothScrollAndGsap';

/**
 * Progressive-enhancement View Transitions navigation helper for React Router.
 * Preserves normal router history, direct URLs, and accessibility focus routing.
 */
export function triggerViewTransition(callback) {
  if (
    typeof document === 'undefined' ||
    typeof document.startViewTransition !== 'function' ||
    isReducedMotionPreferred()
  ) {
    callback();
    return null;
  }

  return document.startViewTransition(() => {
    callback();
  });
}

export function useViewTransitionNavigate() {
  const navigate = useNavigate();

  return useCallback(
    (to, options = {}) => {
      if (
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function' &&
        !isReducedMotionPreferred()
      ) {
        return navigate(to, { viewTransition: true, ...options });
      }
      return navigate(to, options);
    },
    [navigate]
  );
}
