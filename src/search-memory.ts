// Scores one search-memory-v1 answer (F-079): `correct` when it equals the case's expected value (declines and
// conflicts included); otherwise `declined` (answer UNKNOWN), `conflict` (answer CONFLICT) or `wrong`. A consumer
// scores a search engine's answers to the pack's questions with it, beside the pass or fail of `gauntlet run`.
import { isDeepStrictEqual } from 'node:util';

export type SearchMemoryScore = 'correct' | 'wrong' | 'declined' | 'conflict';

export function scoreSearchMemory(expected: unknown, observed: unknown): SearchMemoryScore {
  if (isDeepStrictEqual(observed, expected)) return 'correct';
  const answer = observed && typeof observed === 'object' ? (observed as { answer?: unknown }).answer : undefined;
  return answer === 'UNKNOWN' ? 'declined' : answer === 'CONFLICT' ? 'conflict' : 'wrong';
}
