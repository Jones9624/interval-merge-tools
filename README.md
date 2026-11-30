# interval-merge-tools

Combine and split half-open `[start, end)` numeric ranges.

```js
import {
  mergeIntervals,
  subtractIntervals,
  intersectIntervals,
  splitInterval,
  totalLength,
  containsPoint,
} from 'interval-merge-tools';

mergeIntervals([[1, 4], [2, 6], [8, 10]]);
// => [[1, 6], [8, 10]]

subtractIntervals([[0, 10]], [[3, 5]]);
// => [[0, 3], [5, 10]]

intersectIntervals([[0, 5], [7, 9]], [[3, 8]]);
// => [[3, 5], [7, 8]]

splitInterval([0, 10], 4);
// => [[0, 4], [4, 8], [8, 10]]

totalLength([[0, 5], [3, 7], [10, 12]]);
// => 9

containsPoint([[0, 2], [4, 6]], 2);
// => false
```

Every function is exported from the package root. The full set of names is
`mergeIntervals`, `normalizeIntervals`, `subtractIntervals`,
`intersectIntervals`, `splitInterval`, `totalLength`, `containsPoint`, and
`isValidInterval`.

## Why this exists

Merging a list of ranges sounds trivial until the ranges touch. With closed
ranges `[a, b]` you need a special case to decide whether `[0, 1]` and `[1, 2]`
overlap, and every caller ends up re-deriving that rule. This library commits to
half-open ranges `[start, end)` instead: a range contains its start and excludes
its end, so `[0, 1)` and `[1, 2)` are adjacent and merge into `[0, 2)` with no
special case. The trade-off is that a single point is expressed as a zero-length
range, which contains nothing, so this library drops zero-length ranges during
normalization rather than pretending they are meaningful.

## The awkward edge

Zero-length ranges disappear. `mergeIntervals([[3, 3]])` returns `[]`, and
`splitInterval([5, 5], 2)` returns `[]`, because `[3, 3)` and `[5, 5)` cover no
points. If you need to represent an isolated point, use a tiny non-empty range
or a separate point set. Relatedly, invalid ranges such as `[5, 1]` throw a
`TypeError` instead of being silently reordered, so a caller bug surfaces at the
call site rather than as confusing output later.

## Performance

The window keeps a bounded buffer, so `push` is constant time and memory does not
grow with the length of the stream. `peak` and `trough` are linear in the window
size, which is the trade that keeps `push` cheap.

