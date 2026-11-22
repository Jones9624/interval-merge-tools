import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  mergeIntervals,
  normalizeIntervals,
  subtractIntervals,
  intersectIntervals,
  splitInterval,
  totalLength,
  containsPoint,
  isValidInterval,
} from '../src/index.js';

test('mergeIntervals merges overlapping ranges', () => {
  assert.deepEqual(
    mergeIntervals([[1, 4], [2, 6], [8, 10]]),
    [[1, 6], [8, 10]],
  );
});

test('mergeIntervals merges touching half-open ranges', () => {
  assert.deepEqual(
    mergeIntervals([[0, 1], [1, 2], [2, 3]]),
    [[0, 3]],
  );
});

test('mergeIntervals keeps a contained range from shrinking the accumulator', () => {
  assert.deepEqual(
    mergeIntervals([[0, 10], [3, 5]]),
    [[0, 10]],
  );
});

test('mergeIntervals drops zero-length ranges', () => {
  assert.deepEqual(
    mergeIntervals([[3, 3], [1, 2]]),
    [[1, 2]],
  );
});

test('mergeIntervals returns an empty array for no input', () => {
  assert.deepEqual(mergeIntervals([]), []);
});

test('mergeIntervals does not mutate its input', () => {
  const input = [[5, 7], [1, 2]];
  const snapshot = input.map((r) => r.slice());
  mergeIntervals(input);
  assert.deepEqual(input, snapshot);
});

test('normalizeIntervals sorts by start then end and drops empties', () => {
  assert.deepEqual(
    normalizeIntervals([[5, 6], [1, 9], [1, 2], [4, 4]]),
    [[1, 2], [1, 9], [5, 6]],
  );
});

test('normalizeIntervals rejects a reversed range', () => {
  assert.throws(() => normalizeIntervals([[5, 1]]), TypeError);
});

test('subtractIntervals removes a covered middle', () => {
  assert.deepEqual(
    subtractIntervals([[0, 10]], [[3, 5]]),
    [[0, 3], [5, 10]],
  );
});

test('subtractIntervals handles a subtrahend that spans past the minuend', () => {
  assert.deepEqual(
    subtractIntervals([[2, 4]], [[0, 10]]),
    [],
  );
});

test('subtractIntervals leaves ranges untouched when there is no overlap', () => {
  assert.deepEqual(
    subtractIntervals([[0, 2], [5, 7]], [[3, 4]]),
    [[0, 2], [5, 7]],
  );
});

test('subtractIntervals merges its inputs before subtracting', () => {
  assert.deepEqual(
    subtractIntervals([[0, 5], [2, 8]], [[6, 7]]),
    [[0, 6], [7, 8]],
  );
});

test('intersectIntervals returns overlapping ranges', () => {
  assert.deepEqual(
    intersectIntervals([[0, 5], [7, 9]], [[3, 8]]),
    [[3, 5], [7, 8]],
  );
});

test('intersectIntervals returns empty when nothing overlaps', () => {
  assert.deepEqual(intersectIntervals([[0, 1]], [[2, 3]]), []);
});

test('intersectIntervals treats touching ranges as non-overlapping', () => {
  assert.deepEqual(intersectIntervals([[0, 1]], [[1, 2]]), []);
});

test('splitInterval cuts into chunks with a short tail', () => {
  assert.deepEqual(
    splitInterval([0, 10], 4),
    [[0, 4], [4, 8], [8, 10]],
  );
});

test('splitInterval returns an empty array for a zero-length interval', () => {
  assert.deepEqual(splitInterval([5, 5], 2), []);
});

test('splitInterval rejects a non-positive maxSize', () => {
  assert.throws(() => splitInterval([0, 1], 0), RangeError);
});

test('totalLength sums merged ranges without double counting', () => {
  assert.equal(totalLength([[0, 5], [3, 7], [10, 12]]), 9);
});

test('totalLength is zero for empty input', () => {
  assert.equal(totalLength([]), 0);
});

test('containsPoint respects half-open boundaries', () => {
  const set = [[0, 2], [4, 6]];
  assert.equal(containsPoint(set, 0), true);
  assert.equal(containsPoint(set, 2), false);
  assert.equal(containsPoint(set, 5), true);
  assert.equal(containsPoint(set, 6), false);
  assert.equal(containsPoint(set, 3), false);
});

test('isValidInterval accepts well-formed ranges and rejects the rest', () => {
  assert.equal(isValidInterval([0, 1]), true);
  assert.equal(isValidInterval([1, 1]), true);
  assert.equal(isValidInterval([2, 1]), false);
  assert.equal(isValidInterval([0, Infinity]), false);
  assert.equal(isValidInterval([0]), false);
  assert.equal(isValidInterval('nope'), false);
});
