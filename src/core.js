// Core interval algebra for half-open ranges [start, end).
//
// Design decisions worth stating up front:
//
// 1. Half-open semantics. A range [start, end) contains start but not end. This
//    makes adjacent ranges [0, 1) and [1, 2) merge cleanly into [0, 2) without a
//    special case, which is the whole reason the brief asks for half-open ranges.
//
// 2. Zero-length ranges are dropped. [3, 3) contains no points, so keeping it in
//    the output would produce spurious entries after merging. normalizeIntervals
//    removes them; every other function assumes normalized input where it matters.
//
// 3. Invalid ranges (start > end) throw rather than being silently reordered.
//    Reordering would hide a caller bug; throwing surfaces it at the boundary.
//
// 4. Endpoints are compared with the plain `<`/`<=` operators on numbers. We do
//    not attempt to support arbitrary comparable objects because that would drag
//    in a comparator parameter and a lot of branchy code for no gain here.

/**
 * Returns true when the value is a finite number and start <= end.
 *
 * Non-finite values are rejected because Infinity endpoints make length and
 * subtraction arithmetic produce NaN, which then silently propagates.
 *
 * @param {unknown} interval
 * @returns {boolean}
 */
export function isValidInterval(interval) {
  if (!Array.isArray(interval) || interval.length !== 2) return false;
  const [start, end] = interval;
  if (typeof start !== 'number' || typeof end !== 'number') return false;
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  return start <= end;
}

function assertInterval(interval) {
  if (!isValidInterval(interval)) {
    throw new TypeError(
      `invalid interval: expected [start, end) with finite numbers and start <= end, got ${JSON.stringify(interval)}`,
    );
  }
}

/**
 * Validates and sorts intervals, dropping zero-length ranges.
 *
 * Sorting is by start ascending, then by end ascending. The secondary key makes
 * the output deterministic when two ranges share a start, which matters because
 * mergeIntervals relies on a stable order to decide adjacency.
 *
 * @param {ReadonlyArray<readonly [number, number]>} intervals
 * @returns {Array<[number, number]>}
 */
export function normalizeIntervals(intervals) {
  if (!Array.isArray(intervals)) {
    throw new TypeError('intervals must be an array');
  }
  const kept = [];
  for (const interval of intervals) {
    assertInterval(interval);
    const [start, end] = interval;
    if (start < end) kept.push([start, end]);
  }
  kept.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  return kept;
}

/**
 * Combines overlapping and touching ranges into a minimal set of disjoint ranges.
 *
 * Touching ranges merge: [0, 1) and [1, 2) become [0, 2) because the union has no
 * gap. This is the half-open payoff and is the behaviour most callers want.
 *
 * @param {ReadonlyArray<readonly [number, number]>} intervals
 * @returns {Array<[number, number]>}
 */
export function mergeIntervals(intervals) {
  const sorted = normalizeIntervals(intervals);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last !== undefined && start <= last[1]) {
      // Extend only when the new end reaches past the current one; a fully
      // contained range must not shrink the accumulator.
      if (end > last[1]) last[1] = end;
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}

/**
 * Returns the parts of `a` that are not covered by `b`.
 *
 * Both inputs are merged first, so callers can pass raw, unsorted, overlapping
 * lists. The result is normalized and sorted.
 *
 * @param {ReadonlyArray<readonly [number, number]>} a
 * @param {ReadonlyArray<readonly [number, number]>} b
 * @returns {Array<[number, number]>}
 */
export function subtractIntervals(a, b) {
  const minuend = mergeIntervals(a);
  const subtrahend = mergeIntervals(b);
  const result = [];
  let j = 0;
  for (const [start, end] of minuend) {
    let cursor = start;
    // Advance past subtrahend ranges that end at or before the cursor.
    while (j < subtrahend.length && subtrahend[j][1] <= cursor) j += 1;
    let k = j;
    while (k < subtrahend.length && subtrahend[k][0] < end) {
      const [bs, be] = subtrahend[k];
      if (bs > cursor) result.push([cursor, Math.min(bs, end)]);
      if (be > cursor) cursor = be;
      if (cursor >= end) break;
      k += 1;
    }
    if (cursor < end) result.push([cursor, end]);
  }
  return result;
}

/**
 * Returns the intersection of two interval sets.
 *
 * Both inputs are merged first. The result is the set of maximal ranges present
 * in both inputs, normalized and sorted.
 *
 * @param {ReadonlyArray<readonly [number, number]>} a
 * @param {ReadonlyArray<readonly [number, number]>} b
 * @returns {Array<[number, number]>}
 */
export function intersectIntervals(a, b) {
  const left = mergeIntervals(a);
  const right = mergeIntervals(b);
  const result = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const [as, ae] = left[i];
    const [bs, be] = right[j];
    const start = Math.max(as, bs);
    const end = Math.min(ae, be);
    if (start < end) result.push([start, end]);
    // Advance whichever range ends first; the other may still overlap the next.
    if (ae < be) i += 1;
    else if (be < ae) j += 1;
    else { i += 1; j += 1; }
  }
  return result;
}

/**
 * Splits an interval into consecutive pieces of at most `maxSize`.
 *
 * The last piece may be shorter. A non-positive or non-finite maxSize throws
 * because an infinite loop is worse than a loud failure. Zero-length input
 * returns an empty array, matching the normalization rule used elsewhere.
 *
 * @param {readonly [number, number]} interval
 * @param {number} maxSize
 * @returns {Array<[number, number]>}
 */
export function splitInterval(interval, maxSize) {
  assertInterval(interval);
  if (typeof maxSize !== 'number' || !Number.isFinite(maxSize) || maxSize <= 0) {
    throw new RangeError(`maxSize must be a positive finite number, got ${maxSize}`);
  }
  const [start, end] = interval;
  const pieces = [];
  for (let cursor = start; cursor < end; cursor += maxSize) {
    pieces.push([cursor, Math.min(cursor + maxSize, end)]);
  }
  return pieces;
}

/**
 * Total measure of a set of intervals.
 *
 * Inputs are merged first so overlapping ranges are not double counted.
 *
 * @param {ReadonlyArray<readonly [number, number]>} intervals
 * @returns {number}
 */
export function totalLength(intervals) {
  let sum = 0;
  for (const [start, end] of mergeIntervals(intervals)) sum += end - start;
  return sum;
}

/**
 * Returns true when any interval in the set contains the point.
 *
 * Half-open semantics: the start is included, the end is not.
 *
 * @param {ReadonlyArray<readonly [number, number]>} intervals
 * @param {number} point
 * @returns {boolean}
 */
export function containsPoint(intervals, point) {
  if (typeof point !== 'number' || Number.isNaN(point)) {
    throw new TypeError(`point must be a number, got ${point}`);
  }
  for (const interval of intervals) {
    assertInterval(interval);
    const [start, end] = interval;
    if (point >= start && point < end) return true;
  }
  return false;
}
