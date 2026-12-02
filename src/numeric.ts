// Deterministic numeric tolerance grader (expected kind "numeric").
// Candidate replies must be JSON objects of the form { "answer": { "<field>": <number>, ... } }.
// Each expected field checks finite numeric type, optional sign agreement (default true when target !== 0)
// and tolerance = max(absTol ?? 0, (relTol ?? 0) * |target|).
// Failure reasons name only field keys and check kinds, never candidate values.
export interface NumericFieldSpec {
  target: number;
  relTol?: number;
  absTol?: number;
  signMustMatch?: boolean;
}

export interface NumericExpectation {
  fields: Record<string, NumericFieldSpec>;
  allowExtraFields?: boolean;
}

export interface NumericGradeResult {
  passed: boolean;
  failures: string[];
}

const fieldKeyPattern = /^[a-zA-Z][a-zA-Z0-9_.-]{0,63}$/;

export function validateNumeric(input: unknown): NumericExpectation {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Invalid numeric expectation');
  const v = input as Record<string, unknown>;
  const keys = Object.keys(v);
  if (
    !keys.length ||
    keys.some((key) => key !== 'fields' && key !== 'allowExtraFields') ||
    (v.allowExtraFields !== undefined && typeof v.allowExtraFields !== 'boolean') ||
    !v.fields ||
    typeof v.fields !== 'object' ||
    Array.isArray(v.fields)
  )
    throw Error('Invalid numeric expectation');
  const entries = Object.entries(v.fields as Record<string, unknown>);
  if (!entries.length || entries.length > 64) throw Error('Invalid numeric expectation');
  const fields: Record<string, NumericFieldSpec> = {};
  for (const [name, raw] of entries) {
    if (!fieldKeyPattern.test(name) || !raw || typeof raw !== 'object' || Array.isArray(raw))
      throw Error('Invalid numeric field specification');
    const s = raw as Record<string, unknown>;
    if (
      Object.keys(s).some((k) => !['target', 'relTol', 'absTol', 'signMustMatch'].includes(k)) ||
      typeof s.target !== 'number' ||
      !Number.isFinite(s.target) ||
      (s.relTol !== undefined && (typeof s.relTol !== 'number' || !Number.isFinite(s.relTol) || s.relTol < 0)) ||
      (s.absTol !== undefined && (typeof s.absTol !== 'number' || !Number.isFinite(s.absTol) || s.absTol < 0)) ||
      (s.relTol === undefined && s.absTol === undefined) ||
      (s.signMustMatch !== undefined && typeof s.signMustMatch !== 'boolean')
    )
      throw Error('Invalid numeric field specification');
    fields[name] = {
      target: s.target,
      ...(s.relTol !== undefined ? { relTol: s.relTol } : {}),
      ...(s.absTol !== undefined ? { absTol: s.absTol } : {}),
      ...(s.signMustMatch !== undefined ? { signMustMatch: s.signMustMatch } : {}),
    };
  }
  return {
    fields,
    allowExtraFields: (v.allowExtraFields as boolean | undefined) ?? false,
  };
}

export function gradeNumeric(input: unknown, expectation: NumericExpectation): NumericGradeResult {
  const validated = validateNumeric(expectation);
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return { passed: false, failures: ['malformed-answer'] };
  const root = input as Record<string, unknown>;
  const rootKeys = Object.keys(root);
  if (
    rootKeys.length !== 1 ||
    rootKeys[0] !== 'answer' ||
    !root.answer ||
    typeof root.answer !== 'object' ||
    Array.isArray(root.answer)
  )
    return { passed: false, failures: ['malformed-answer'] };
  const answer = root.answer as Record<string, unknown>;
  const failures: string[] = [];
  if (!validated.allowExtraFields) {
    for (const key of Object.keys(answer)) {
      if (!Object.hasOwn(validated.fields, key)) failures.push('extra:' + key);
    }
  }
  for (const [name, spec] of Object.entries(validated.fields)) {
    if (!Object.hasOwn(answer, name)) {
      failures.push('missing:' + name);
      continue;
    }
    const actual = answer[name];
    if (typeof actual !== 'number' || !Number.isFinite(actual)) {
      failures.push('type:' + name);
      continue;
    }
    const checkSign = spec.signMustMatch ?? spec.target !== 0;
    if (checkSign && spec.target !== 0 && Math.sign(actual) !== Math.sign(spec.target)) {
      failures.push('sign:' + name);
      continue;
    }
    const tolerance = Math.max(spec.absTol ?? 0, (spec.relTol ?? 0) * Math.abs(spec.target));
    if (Math.abs(actual - spec.target) > tolerance + 1e-12) failures.push('out-of-tolerance:' + name);
  }
  return { passed: failures.length === 0, failures };
}
