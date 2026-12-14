// Deterministic structured-match grader (expected kind "json-match").
// The reply is compared with a reference JSON value. Per-path rules relax the strict comparison:
//   ignore    paths whose value is not graded (free text in any language, accents included)
//   numbers   paths graded as a number in a range {min?, max?} or within {tolerance} of the reference
//   unordered paths whose array is compared as a set, in any order
// A path is "." separated object keys; "*" matches any array index or object key; "$" is the root.
// Failure reasons name only paths and check kinds, never candidate values.
export interface JsonMatchNumberRule {
  min?: number;
  max?: number;
  tolerance?: number;
}

export interface JsonMatchExpectation {
  expected: unknown;
  ignore?: string[];
  numbers?: Record<string, JsonMatchNumberRule>;
  unordered?: string[];
}

export interface JsonMatchGradeResult {
  passed: boolean;
  failures: string[];
}

const pathPattern = /^(\$|[^.\s$]+(\.[^.\s$]+)*)$/;
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

function paths(input: unknown): string[] {
  if (!Array.isArray(input) || input.length > 64 || input.some((p) => typeof p !== 'string' || !pathPattern.test(p)))
    throw Error('Invalid json-match expectation');
  return input as string[];
}

export function validateJsonMatch(input: unknown): JsonMatchExpectation {
  if (!isRecord(input) || !Object.hasOwn(input, 'expected')) throw Error('Invalid json-match expectation');
  if (Object.keys(input).some((k) => !['expected', 'ignore', 'numbers', 'unordered'].includes(k)))
    throw Error('Invalid json-match expectation');
  const out: JsonMatchExpectation = { expected: input.expected };
  if (input.ignore !== undefined) out.ignore = paths(input.ignore);
  if (input.unordered !== undefined) out.unordered = paths(input.unordered);
  if (input.numbers !== undefined) {
    if (!isRecord(input.numbers) || Object.keys(input.numbers).length > 64)
      throw Error('Invalid json-match expectation');
    out.numbers = {};
    for (const [path, raw] of Object.entries(input.numbers)) {
      paths([path]);
      if (!isRecord(raw) || Object.keys(raw).some((k) => !['min', 'max', 'tolerance'].includes(k)))
        throw Error('Invalid json-match number rule');
      const { min, max, tolerance } = raw;
      const range = min !== undefined || max !== undefined;
      if (
        (min !== undefined && !finite(min)) ||
        (max !== undefined && !finite(max)) ||
        (tolerance !== undefined && (!finite(tolerance) || tolerance < 0)) ||
        range === (tolerance !== undefined) ||
        (finite(min) && finite(max) && min > max)
      )
        throw Error('Invalid json-match number rule');
      out.numbers[path] = raw as JsonMatchNumberRule;
    }
  }
  return out;
}

const covers = (pattern: string, path: string[]): boolean => {
  if (pattern === '$') return path.length === 0;
  const parts = pattern.split('.');
  return parts.length === path.length && parts.every((p, i) => p === '*' || p === path[i]);
};

export function gradeJsonMatch(observed: unknown, expectation: JsonMatchExpectation): JsonMatchGradeResult {
  const spec = validateJsonMatch(expectation);
  const matching = (list: string[] | undefined, path: string[]) => (list ?? []).some((p) => covers(p, path));
  const rule = (path: string[]) => Object.entries(spec.numbers ?? {}).find(([p]) => covers(p, path))?.[1];

  const compare = (want: unknown, got: unknown, path: string[], failures: string[]): void => {
    if (matching(spec.ignore, path)) return;
    const name = path.length ? path.join('.') : '$';
    const numberRule = rule(path);
    if (numberRule) {
      if (!finite(got)) failures.push('type:' + name);
      else if (
        (numberRule.min !== undefined && got < numberRule.min) ||
        (numberRule.max !== undefined && got > numberRule.max) ||
        (numberRule.tolerance !== undefined && (!finite(want) || Math.abs(got - want) > numberRule.tolerance + 1e-12))
      )
        failures.push('out-of-range:' + name);
      return;
    }
    if (Array.isArray(want)) {
      if (!Array.isArray(got)) failures.push('type:' + name);
      else if (got.length !== want.length) failures.push('length:' + name);
      else if (matching(spec.unordered, path)) {
        // Bipartite matching (augmenting paths): polynomial, so a hostile reply cannot stall the run.
        const fits = want.map((w, i) =>
          got.map((g) => {
            const trial: string[] = [];
            compare(w, g, [...path, String(i)], trial);
            return trial.length === 0;
          }),
        );
        const owner: number[] = got.map(() => -1);
        const assign = (i: number, seen: boolean[]): boolean => {
          for (let j = 0; j < got.length; j++) {
            if (!fits[i]![j] || seen[j]) continue;
            seen[j] = true;
            if (owner[j] === -1 || assign(owner[j]!, seen)) {
              owner[j] = i;
              return true;
            }
          }
          return false;
        };
        if (
          !want.every((_, i) =>
            assign(
              i,
              got.map(() => false),
            ),
          )
        )
          failures.push('unordered:' + name);
      } else want.forEach((w, i) => compare(w, got[i], [...path, String(i)], failures));
    } else if (isRecord(want)) {
      if (!isRecord(got)) {
        failures.push('type:' + name);
        return;
      }
      for (const key of Object.keys(want)) {
        if (!Object.hasOwn(got, key)) {
          if (!matching(spec.ignore, [...path, key])) failures.push('missing:' + [...path, key].join('.'));
        } else compare(want[key], got[key], [...path, key], failures);
      }
      for (const key of Object.keys(got))
        if (!Object.hasOwn(want, key) && !matching(spec.ignore, [...path, key])) failures.push('extra:' + name);
    } else if (want !== got) failures.push('value:' + name);
  };

  const failures: string[] = [];
  compare(spec.expected, observed, [], failures);
  return { passed: failures.length === 0, failures };
}
