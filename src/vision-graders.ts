// Deterministic graders for the image-understanding pack (docs/decisions/vision-pack.md, "Answer kinds").
//   ocr        printed text read from an image, compared after normalisation within an edit-distance ratio
//   checklist  a JSON object of yes/no answers (yes, sì/si, no) where every item must match
// Failure reasons name only ids, check kinds and the ratio, never candidate text.
export interface OcrExpectation {
  text: string;
  maxEditRatio?: number;
}

export interface ChecklistExpectation {
  items: Record<string, boolean>;
}

export interface VisionGradeResult {
  passed: boolean;
  failures: string[];
}

const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const itemId = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const unaccent = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '');
const normalise = (s: string) => unaccent(s).toLowerCase().replace(/\p{P}/gu, '').replace(/\s+/g, ' ').trim();

function distance(a: string[], b: string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

export function validateOcr(input: unknown): OcrExpectation {
  if (!isRecord(input) || Object.keys(input).some((k) => !['text', 'maxEditRatio'].includes(k)))
    throw Error('Invalid ocr expectation');
  const { text, maxEditRatio } = input;
  if (typeof text !== 'string' || text.length > 1000 || !normalise(text)) throw Error('Invalid ocr expectation');
  if (
    maxEditRatio !== undefined &&
    (typeof maxEditRatio !== 'number' || !Number.isFinite(maxEditRatio) || maxEditRatio < 0 || maxEditRatio > 0.5)
  )
    throw Error('Invalid ocr expectation');
  return input as unknown as OcrExpectation;
}

export function gradeOcr(observed: string, spec: OcrExpectation): VisionGradeResult {
  const reference = [...normalise(spec.text)];
  const reply = [...normalise(observed)];
  if (!reply.length) return { passed: false, failures: ['empty'] };
  if (reply.length > 4 * reference.length) return { passed: false, failures: ['oversize'] };
  const ratio = distance(reference, reply) / reference.length;
  return ratio <= (spec.maxEditRatio ?? 0.1)
    ? { passed: true, failures: [] }
    : { passed: false, failures: ['edit-ratio:' + ratio.toFixed(2)] };
}

export function validateChecklist(input: unknown): ChecklistExpectation {
  if (!isRecord(input) || Object.keys(input).some((k) => k !== 'items') || !isRecord(input.items))
    throw Error('Invalid checklist expectation');
  const entries = Object.entries(input.items);
  if (!entries.length || entries.length > 10 || entries.some(([k, v]) => !itemId.test(k) || typeof v !== 'boolean'))
    throw Error('Invalid checklist expectation');
  return input as unknown as ChecklistExpectation;
}

const answers: Record<string, boolean> = { yes: true, si: true, no: false };

export function gradeChecklist(observed: unknown, spec: ChecklistExpectation): VisionGradeResult {
  if (!isRecord(observed)) return { passed: false, failures: ['not-object'] };
  const failures: string[] = [];
  for (const [id, expected] of Object.entries(spec.items)) {
    if (!Object.hasOwn(observed, id)) {
      failures.push('missing:' + id);
      continue;
    }
    const answer = observed[id];
    const word = typeof answer === 'string' ? unaccent(answer.trim().toLowerCase()) : '';
    if (!Object.hasOwn(answers, word)) failures.push('answer:' + id);
    else if (answers[word] !== expected) failures.push('value:' + id);
  }
  if (Object.keys(observed).some((k) => !Object.hasOwn(spec.items, k))) failures.push('extra');
  return { passed: !failures.length, failures };
}
