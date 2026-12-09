import { countActive, noteChatter } from '../src/lib/active-chatters';

const assert = (cond: boolean, label: string) => {
  if (!cond) throw new Error(`active-chatters self-check failed: ${label}`);
};

const MIN = 60_000;
const seen = new Map<string, number>();
noteChatter(seen, 'a', 0);
noteChatter(seen, 'a', 50 * MIN);
noteChatter(seen, 'a', 10 * MIN); // an older replayed chat must not move 'a' back
noteChatter(seen, 'b', 40 * MIN);
noteChatter(seen, 'c', 5 * MIN);
noteChatter(seen, '', 55 * MIN);
const now = 60 * MIN;
assert(countActive(seen, now, 15 * MIN, 60 * MIN) === 1, '15 min: a only');
assert(countActive(seen, now, 30 * MIN, 60 * MIN) === 2, '30 min: a and b, each once');
assert(countActive(seen, now, 60 * MIN, 60 * MIN) === 3, '60 min: everyone with an id');
countActive(seen, 70 * MIN, 15 * MIN, 60 * MIN);
assert(!seen.has('c') && seen.has('a'), 'quiet longer than the longest window is forgotten');

console.log('active-chatters self-check: ok');
