// Public entry point for interval-merge-tools.
// Keeping the barrel separate from core.js lets callers import from a single stable
// path while core stays free of re-export concerns.
export {
  mergeIntervals,
  normalizeIntervals,
  subtractIntervals,
  intersectIntervals,
  splitInterval,
  totalLength,
  containsPoint,
  isValidInterval,
} from './core.js';
