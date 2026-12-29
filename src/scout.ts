// Read-only model-candidate scout (F-040): discovers new or updated open-weight models from the Ollama library
// and Hugging Face that fit declared machine memory budgets and licence rules and are not yet covered in the ledger.
// Strictly proposal-only: never pulls weights, never writes consumer config, and never runs any model.
import { validateMachineProfile, type MachineProfile } from './environments.ts';
import { evidenceProfile, hash, validateProfile, type Profile } from './index.ts';
import { validateLedger, type Ledger } from './ledger.ts';

export type ScoutSource = 'ollama' | 'huggingface';
export type ScoutSizeBasis = 'exact' | 'estimated-q4' | 'unknown';

export interface RawScoutEntry {
  source: ScoutSource;
  name: string;
  sizeBytes: number | null;
  sizeBasis: ScoutSizeBasis;
  licence: string;
  releasedAt: string | null;
  url: string;
  notes?: string;
  // B-010-T01: the source's task (Hugging Face pipeline_tag), base model, downloads and likes, when given
  task?: string | null;
  base?: string | null;
  downloads?: number | null;
  likes?: number | null;
  // B-014-T01: why an Ollama model's size is unknown
  sizeUnknown?: string;
}

export interface ScoutCandidate extends RawScoutEntry {
  id: string;
  status: 'new' | 'updated';
  licenceStatus: 'allowed' | 'unverified';
  fitsMachines: string[];
  // B-017-T01: the estimated context memory counted beside the weights; null when the size is unknown
  contextBytes: number | null;
}

export interface ScoutReport {
  schemaVersion: 1;
  proposalOnly: true;
  generatedAt: string;
  sources: ScoutSource[];
  query: string | null;
  machines: { id: string; memoryBytes: number; budgetBytes: number }[];
  // B-017-T01: the context length every fit counts, and how its memory was estimated
  context: { tokens: number; assumption: string };
  candidates: ScoutCandidate[];
  // B-010-T01: one row per base model, its builds (candidate ids) in rank order
  groups: { base: string; fitsMachines: string[]; builds: string[] }[];
  skipped: {
    notTextGeneration: number;
    alreadyInLedger: number;
    tooLarge: number;
    licenceExcluded: number;
    tooOld: number;
  };
  sourceErrors: { source: ScoutSource; message: string }[];
}

export interface ScoutOptions {
  machines: MachineProfile[];
  ledger?: Ledger | { schemaVersion: 1; entries: Ledger['entries'] };
  profiles?: Profile[];
  knownModels?: string[];
  sources?: ScoutSource[];
  query?: string;
  sinceDays?: number;
  allowedLicences?: string[];
  allowUnknownLicence?: boolean;
  maxMemoryFraction?: number;
  contextTokens?: number;
  limit?: number;
  nowMs?: number;
  timeoutMs?: number;
  catalog?: RawScoutEntry[];
  fetch?: typeof fetch;
}

export const DEFAULT_ALLOWED_LICENCES = [
  'apache-2.0',
  'mit',
  'bsd-3-clause',
  'bsd-2-clause',
  'cc-by-4.0',
  'gemma',
  'llama3',
  'llama3.1',
  'llama3.2',
  'llama3.3',
  'qwen',
  'qwen-research',
  'mistral',
  'open-weights',
];

const ALLOWED_HOSTS = new Set(['huggingface.co', 'ollama.com']);
const MAX_MODEL_PAGES = 20; // B-014-T01: Ollama model pages one run reads, four at a time
const MAX_FILE_LISTS = 40; // B-015-T03: file lists of GGUF repos one run reads, four at a time
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const BYTES_PER_B_PARAM_Q4 = 0.65 * 1024 ** 3; // ~0.65 GiB per billion params at Q4_K_M
const DEFAULT_CONTEXT_TOKENS = 4096; // B-017-T01: counted when no length is given

// B-017-T01: listings carry no layer or head counts, so the context memory (16-bit KV cache) is estimated from the
// weights read as Q4: 128 KiB a token at 8 B parameters (Llama 3.1 8B), growing with the square root of the count.
function contextMemory(weightBytes: number, tokens: number): number {
  return Math.round(tokens * 128 * 1024 * Math.sqrt(weightBytes / BYTES_PER_B_PARAM_Q4 / 8));
}

// B-015-T02: element types of plain weights and index buffers; any other type holds quantized, packed values.
const PLAIN_TYPES = new Set(['F64', 'F32', 'F16', 'BF16', 'I64', 'BOOL']);
// The bytes of one element; 1 for the 8-bit types and any other.
const TYPE_BYTES: Record<string, number> = { F64: 8, I64: 8, F32: 4, I32: 4, U32: 4, F16: 2, BF16: 2, I16: 2, U16: 2 };

function normalizeModelKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^hf\.co\//, '');
}

function normalizeLicence(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return 'unknown';
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^license:/, '');
  return cleaned || 'unknown';
}

function parseParamTagToBytes(tag: string): number | null {
  const m = /^(\d+(?:\.\d+)?)([bm])$/i.exec(tag.trim());
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  const billions = m[2].toLowerCase() === 'm' ? n / 1000 : n;
  return Math.round(billions * BYTES_PER_B_PARAM_Q4);
}

function parseRelativeDate(text: string, nowMs: number): string | null {
  const iso = Date.parse(text);
  if (!Number.isNaN(iso) && /^\d{4}-\d{2}-\d{2}/.test(text.trim())) return new Date(iso).toISOString();
  const rel = /(\d{1,9})\s{1,9}(minute|hour|day|week|month|year)s?\s{1,9}ago/i.exec(text);
  if (!rel) return null;
  const n = Number(rel[1]);
  const unit = rel[2].toLowerCase();
  const unitMs: Record<string, number> = {
    minute: 60_000,
    hour: 3_600_000,
    day: 86_400_000,
    week: 7 * 86_400_000,
    month: 30 * 86_400_000,
    year: 365 * 86_400_000,
  };
  return new Date(nowMs - n * unitMs[unit]).toISOString();
}

// The parameter counts in a model's name, in billions.
function namedBillions(id: string): number[] {
  return [...id.matchAll(/(?:^|[-_/.])(\d+(?:\.\d+)?)b(?=[-_.]|$)/gi)].map((m) => Number(m[1]));
}

// Files of a GGUF repo that are not the model: vision projector, adapter, draft and prediction heads, calibration data.
const GGUF_COMPANION = /^(?:mmproj|lora|draft|dflash\d*|eagle\d*|mtp|imatrix)$/;

// B-015-T03: the size of a GGUF repo's model from its file list: the largest Q4 build, not a small
// model beside it, else the smallest build; split files are summed.
function ggufModelSize(list: unknown, repo: string): { sizeBytes: number } | { sizeUnknown: string } {
  const files = (Array.isArray(list) ? (list as ({ path?: unknown; size?: unknown } | null)[]) : []).filter(
    (f): f is { path: string; size: number } =>
      typeof f?.path === 'string' && typeof f.size === 'number' && Number.isFinite(f.size) && f.size > 0,
  );
  const words = (name: string) => name.toLowerCase().split(/[-_/.]/);
  // A word the repo's own name has does not tell a companion.
  const isCompanion = (path: string) =>
    words(path).some((word) => GGUF_COMPANION.test(word) && !words(repo).includes(word));
  const builds = new Map<string, { bytes: number; missing: number }>();
  for (const { path, size } of files) {
    if (!/\.gguf$/i.test(path) || isCompanion(path)) continue;
    const part = /-\d{5}-of-(\d{5})\.gguf$/i.exec(path);
    const name = part ? path.slice(0, part.index) : path;
    const build = builds.get(name) ?? { bytes: 0, missing: part ? Number(part[1]) : 1 };
    builds.set(name, { bytes: build.bytes + size, missing: build.missing - 1 });
  }
  const largest = Math.max(0, ...[...builds.values()].map((b) => b.bytes));
  // A file under 1 bit for each parameter in the repo's name (the lowest count there: a teacher's may be another), or
  // 40 times smaller than the largest build, is a companion its name does not tell.
  const named = namedBillions(repo);
  const least = Math.max(largest / 40, named.length ? (Math.min(...named) * 1e9) / 8 : 0);
  const whole = [...builds]
    .filter(([, b]) => b.missing === 0 && b.bytes >= least)
    .sort((a, b) => a[1].bytes - b[1].bytes);
  if (!whole.length) return { sizeUnknown: 'no whole GGUF model file listed' };
  if (files.some((f) => !/\.(?:gguf|safetensors|bin|pth?|onnx)$/i.test(f.path) && f.size > largest))
    return { sizeUnknown: 'the model is not in the GGUF files of the repo' };
  const chosen =
    whole.findLast(([name]) => /q4_k_m/i.test(name)) ?? whole.findLast(([name]) => /q4/i.test(name)) ?? whole[0];
  // F32 is under 8 times a Q4 build: with a wider gap the chosen file may be another, smaller model.
  if (chosen[1].bytes < largest / 8) return { sizeUnknown: 'the GGUF files differ too much in size to tell the model' };
  return { sizeBytes: chosen[1].bytes };
}

export function parseHuggingFaceModels(payload: unknown): RawScoutEntry[] {
  if (!Array.isArray(payload)) throw Error('Invalid Hugging Face response');
  const out: RawScoutEntry[] = [];
  for (const raw of payload) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    const id = item.id.trim();
    const tags = Array.isArray(item.tags) ? item.tags.filter((t): t is string => typeof t === 'string') : [];
    const licenceTag = tags.find((t) => t.toLowerCase().startsWith('license:'));
    const licence = normalizeLicence(licenceTag ?? (typeof item.license === 'string' ? item.license : 'unknown'));

    let sizeBytes: number | null = null;
    let sizeBasis: ScoutSizeBasis = 'unknown';
    const siblings = Array.isArray(item.siblings) ? (item.siblings as Record<string, unknown>[]) : [];
    const gguf = ggufModelSize(
      siblings.map((s) => ({ path: s?.rfilename, size: s?.size })),
      id,
    );
    // B-010-T01: an MLX build's size is the sum of its listed weight files
    const weights = siblings.filter(
      (s) =>
        s &&
        typeof s === 'object' &&
        typeof s.rfilename === 'string' &&
        s.rfilename.toLowerCase().endsWith('.safetensors') &&
        typeof s.size === 'number' &&
        Number.isFinite(s.size) &&
        s.size > 0,
    );
    const isMlx = tags.some((t) => t.toLowerCase() === 'mlx');
    if ('sizeBytes' in gguf) {
      sizeBytes = gguf.sizeBytes;
      sizeBasis = 'exact';
    } else if (isMlx && weights.length) {
      sizeBytes = weights.reduce((sum, s) => sum + Number(s.size), 0);
      sizeBasis = 'exact';
    } else {
      // B-010-T02: the listing's parameter count (safetensors, else gguf) gives a Q4 estimate.
      // B-015-T01: the per-type counts beat a disagreeing total; a pre-quantized build packs weights, so its count is
      // not trusted: it is sized from its file size, else unknown; a GGUF count far below the name's is one file's.
      const field = (o: unknown, key: string): unknown =>
        o && typeof o === 'object' ? (o as Record<string, unknown>)[key] : undefined;
      const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
      const types = Object.entries((field(item.safetensors, 'parameters') as object | undefined) ?? {}).filter(
        (entry): entry is [string, number] => positive(entry[1]),
      );
      const perType = types.reduce((sum, [, n]) => sum + n, 0);
      // B-015-T02: a GGUF listing's totalFileSize is one of its files, so it is not read.
      const fileSize = [item.totalFileSize, field(item.safetensors, 'totalFileSize')].find(positive);
      const packedCount = types.reduce((sum, [type, n]) => sum + (PLAIN_TYPES.has(type) ? 0 : n), 0);
      // The most bytes one set of files can hold; a total far above it covers a second set.
      const maxBytes = types.reduce((sum, [type, n]) => sum + n * (TYPE_BYTES[type] ?? 1), 0);
      // The fewest: plain elements at full width, packed ones at 1 bit; a total below it leaves weights out.
      const minBytes = types.reduce(
        (sum, [type, n]) => sum + n * (PLAIN_TYPES.has(type) ? (TYPE_BYTES[type] ?? 1) : 1 / 8),
        0,
      );
      const plausible = (bytes: number) => bytes >= minBytes && (maxBytes === 0 || bytes <= maxBytes * 1.5);
      const params = [perType, field(item.safetensors, 'total'), field(item.gguf, 'total')].find(positive);
      const prequantized =
        packedCount > perType * 0.01 ||
        /(?:^|[-_/.])(?:fp8|nvfp4|awq|gptq)(?:[-_.]|$)/i.test(id) ||
        tags.some((t) => /^(?:awq|gptq)$/i.test(t));
      const named = Math.max(0, ...namedBillions(id));
      if (prequantized) {
        if (fileSize !== undefined && plausible(fileSize)) {
          sizeBytes = fileSize;
          sizeBasis = 'exact';
        }
      } else if (params !== undefined && !(item.safetensors === undefined && named > 0 && params / 1e9 < named / 4)) {
        sizeBytes = Math.round((params / 1e9) * BYTES_PER_B_PARAM_Q4);
        sizeBasis = 'estimated-q4';
      }
    }

    const baseTag = tags.find((t) => /^base_model:(?:[a-z]+:)?[^:/]+\/[^:/]+$/i.test(t));
    const rawDate =
      typeof item.lastModified === 'string'
        ? item.lastModified
        : typeof item.createdAt === 'string'
          ? item.createdAt
          : null;
    const releasedAt = rawDate && !Number.isNaN(Date.parse(rawDate)) ? new Date(rawDate).toISOString() : null;
    out.push({
      source: 'huggingface',
      name: id,
      sizeBytes,
      sizeBasis,
      licence,
      releasedAt,
      url: `https://huggingface.co/${id}`,
      task: typeof item.pipeline_tag === 'string' ? item.pipeline_tag : null,
      base: baseTag ? baseTag.replace(/^base_model:(?:[a-z]+:)?/i, '') : null,
      downloads: typeof item.downloads === 'number' && Number.isFinite(item.downloads) ? item.downloads : null,
      likes: typeof item.likes === 'number' && Number.isFinite(item.likes) ? item.likes : null,
    });
  }
  return out;
}

export function parseOllamaLibraryHtml(html: string, nowMs = Date.now()): RawScoutEntry[] {
  if (typeof html !== 'string') throw Error('Invalid Ollama library response');
  const out: RawScoutEntry[] = [];
  // Bounded repetition keeps each match linear on hostile HTML (code-scanning ReDoS alerts, B-011).
  const blockPattern = /<a\b([^<>]{0,2000})>([\s\S]{0,20000}?)<\/a>/g;
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = blockPattern.exec(html)) !== null) {
    const slug = /\bhref="\/library\/([a-zA-Z0-9._-]+)"/.exec(match[1])?.[1] ?? '';
    const inner = match[2];
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    const sizeMatches = [...inner.matchAll(/<span\b[^<>]{0,500}x-test-size[^<>]{0,500}>([^<]{1,200})<\/span>/gi)].map(
      (m) => m[1].trim(),
    );
    const sizes = sizeMatches.length ? sizeMatches : [''];
    const updatedMatch = /<span\b[^<>]{0,500}x-test-updated[^<>]{0,500}>([^<]{1,200})<\/span>/i.exec(inner);
    // Current markup (B-014-T01): title="Updated December 15, 2026" and title="601,891 downloads".
    const titleDate = /\btitle="Updated ([A-Za-z]{3,9} \d{1,2}, \d{4})"/.exec(inner)?.[1];
    const titleMs = titleDate ? Date.parse(`${titleDate} UTC`) : Number.NaN;
    const releasedAt = updatedMatch
      ? parseRelativeDate(updatedMatch[1], nowMs)
      : Number.isNaN(titleMs)
        ? null
        : new Date(titleMs).toISOString();
    const downloadsText = /\btitle="(\d{1,3}(?:,\d{3}){0,5}|\d{1,15}) downloads"/.exec(inner)?.[1];
    const downloads = downloadsText ? Number(downloadsText.replace(/,/g, '')) : null;
    const descMatch = /<p\b[^<>]{0,500}>([\s\S]{0,5000}?)<\/p>/i.exec(inner);
    const notes = descMatch
      ? descMatch[1]
          .replace(/<[^<>]{0,500}>/g, '')
          .replace(/[<>]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
      : undefined;
    for (const tag of sizes) {
      const name = tag ? `${slug}:${tag.toLowerCase()}` : slug;
      const est = tag ? parseParamTagToBytes(tag) : null;
      out.push({
        source: 'ollama',
        name,
        sizeBytes: est,
        sizeBasis: est !== null ? 'estimated-q4' : 'unknown',
        licence: 'unknown',
        releasedAt,
        ...(downloads !== null ? { downloads } : {}),
        url: `https://ollama.com/library/${slug}`,
        ...(notes ? { notes } : {}),
      });
    }
  }
  return out;
}

const UNIT_BYTES: Record<string, number> = { K: 1e3, M: 1e6, G: 1e9, T: 1e12 };

// B-014-T01: the main tags of an Ollama model page with their published, rounded download size. A tag's builds
// (`4b-q8_0` beside `4b`) and `latest`, when another tag has its size, are the same model again and are left out.
export function parseOllamaModelHtml(html: string, model: string): { tag: string; sizeBytes: number }[] {
  const sizes = ollamaTagSizes(html, model);
  const tags = [...sizes.keys()].filter((tag) => sizes.get(tag));
  // One pass: a tag is a build when a prefix before one of its dashes is a tag (at most 200 characters each), and
  // `latest` is a repeat when another tag has its size (counted once per size).
  const perSize = new Map<number, number>();
  for (const tag of tags) perSize.set(sizes.get(tag)!, (perSize.get(sizes.get(tag)!) ?? 0) + 1);
  const isBuild = (tag: string): boolean => {
    for (let dash = tag.indexOf('-'); dash !== -1; dash = tag.indexOf('-', dash + 1))
      if (sizes.get(tag.slice(0, dash))) return true;
    return false;
  };
  return tags
    .filter((tag) => !isBuild(tag))
    .filter((tag) => tag !== 'latest' || perSize.get(sizes.get(tag)!)! < 2)
    .map((tag) => ({ tag, sizeBytes: sizes.get(tag)! }));
}

// Every tag of `model` its page links to, with its size, or 0 when the page gives none. A page may link other models.
function ollamaTagSizes(html: string, model: string): Map<string, number> {
  if (typeof html !== 'string') throw Error('Invalid Ollama model response');
  const sizes = new Map<string, number>();
  // One pass over the links, so a hostile page stays linear (B-011).
  for (const link of html.split(/<a\s/).slice(1)) {
    const end = link.indexOf('>');
    const attributes = link.slice(0, Math.min(Math.max(end, 0), 2000));
    const inner = link.slice(end, end + 20_000).split('</a>')[0];
    const [, name, tag] = /\bhref="\/library\/([a-zA-Z0-9._-]{1,200}):([a-zA-Z0-9._-]{1,200})"/.exec(attributes) ?? [];
    if (name !== model || !tag) continue;
    // "4.5GB ·", or "232GB - 234GB ·" when the tag has a build for each runtime: the larger one has to fit
    const size = /(?:>|- )\s{0,50}(\d{1,5}(?:\.\d{1,3})?)([KMGT])B\s{0,20}·/.exec(inner);
    if (!sizes.get(tag)) sizes.set(tag, size ? Math.round(Number(size[1]) * UNIT_BYTES[size[2]]) : 0);
  }
  return sizes;
}

// B-014-T01: the library page no longer gives sizes, so each unsized model's own page is read, once.
async function sizedOllamaEntries(
  entries: RawScoutEntry[],
  readPage: (url: string) => Promise<string>,
): Promise<RawScoutEntry[]> {
  let pages = 0;
  const sized = async (entry: RawScoutEntry): Promise<RawScoutEntry[]> => {
    if (entry.sizeBytes !== null) return [entry];
    if (++pages > MAX_MODEL_PAGES)
      return [{ ...entry, sizeUnknown: `model page not read: ${MAX_MODEL_PAGES} a run at most` }];
    try {
      const html = await readPage(entry.url);
      const tags = parseOllamaModelHtml(html, entry.name);
      if (tags.length)
        return tags.map(({ tag, sizeBytes }) => ({
          ...entry,
          name: tag === 'latest' ? entry.name : `${entry.name}:${tag.toLowerCase()}`,
          base: entry.name,
          sizeBytes,
          sizeBasis: 'exact',
        }));
      const all = [...ollamaTagSizes(html, entry.name).keys()];
      const cloud = all.length > 0 && all.every((tag) => /(?:^|-)cloud$/.test(tag));
      return [{ ...entry, sizeUnknown: cloud ? 'cloud only, no weights to download' : 'no size on the model page' }];
    } catch (error) {
      return [
        { ...entry, sizeUnknown: `model page not read: ${error instanceof Error ? error.message : String(error)}` },
      ];
    }
  };
  const out: RawScoutEntry[] = [];
  for (let i = 0; i < entries.length; i += 4)
    out.push(...(await Promise.all(entries.slice(i, i + 4).map(sized))).flat());
  return out;
}

// B-015-T03: `gguf.total` describes one file of a repo, so each GGUF repo's own file list is read, once.
async function sizedGgufEntries(
  payload: unknown,
  wanted: (entry: RawScoutEntry) => boolean,
  readPage: (url: string) => Promise<string>,
): Promise<RawScoutEntry[]> {
  const entries = parseHuggingFaceModels(payload);
  const ggufOnly = new Set(
    (payload as (Record<string, unknown> | null)[])
      .filter((r) => r?.gguf && !r.safetensors)
      .map((r) => String(r!.id).trim()),
  );
  let lists = 0;
  const sized = async (entry: RawScoutEntry): Promise<RawScoutEntry> => {
    if (!ggufOnly.has(entry.name) || entry.sizeBasis === 'exact' || !wanted(entry)) return entry;
    const unknown = (sizeUnknown: string): RawScoutEntry => ({
      ...entry,
      sizeBytes: null,
      sizeBasis: 'unknown',
      sizeUnknown,
    });
    if (++lists > MAX_FILE_LISTS) return unknown(`file list not read: ${MAX_FILE_LISTS} a run at most`);
    try {
      const repo = entry.name.split('/').map(encodeURIComponent).join('/');
      const text = await readPage(`https://huggingface.co/api/models/${repo}/tree/main?recursive=true`);
      const size = ggufModelSize(JSON.parse(text), entry.name);
      return 'sizeBytes' in size ? { ...entry, ...size, sizeBasis: 'exact' } : unknown(size.sizeUnknown);
    } catch (error) {
      return unknown(`file list not read: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const out: RawScoutEntry[] = [];
  for (let i = 0; i < entries.length; i += 4) out.push(...(await Promise.all(entries.slice(i, i + 4).map(sized))));
  return out;
}

async function boundedTextFetch(urlString: string, fetcher: typeof fetch, timeoutMs: number): Promise<string> {
  const url = new URL(urlString);
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.has(url.hostname))
    throw Error('Scout only allows HTTPS metadata requests to huggingface.co and ollama.com');
  const response = await fetcher(url.toString(), {
    method: 'GET',
    redirect: 'error',
    headers: { accept: 'application/json, text/html;q=0.9' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw Error(`HTTP ${response.status}`);
  const reader = response.body?.getReader();
  if (!reader) return await response.text();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.length;
      if (total > MAX_RESPONSE_BYTES) throw Error('Scout response exceeded 2 MiB budget');
      chunks.push(part.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks).toString('utf8');
}

function ledgerCoverageByModel(
  ledger: Ledger | { schemaVersion: 1; entries: Ledger['entries'] } | undefined,
  profiles: Profile[],
  knownModels: string[],
): Map<string, number> {
  const map = new Map<string, number>();
  for (const name of knownModels) map.set(normalizeModelKey(name), Number.POSITIVE_INFINITY);
  if (!ledger) return map;
  const validatedLedger = validateLedger(ledger);
  const hashToModel = new Map<string, string>();
  for (const p of profiles) {
    const valid = validateProfile(p);
    hashToModel.set(hash(evidenceProfile(valid)), normalizeModelKey(valid.model));
  }
  for (const entry of validatedLedger.entries) {
    if (!entry.profileHash) continue;
    const model = hashToModel.get(entry.profileHash);
    if (!model) continue;
    const ts = Date.parse(entry.finished);
    if (Number.isNaN(ts)) continue;
    const prev = map.get(model) ?? -Infinity;
    if (ts > prev) map.set(model, ts);
  }
  return map;
}

export async function scoutCandidates(options: ScoutOptions): Promise<ScoutReport> {
  if (!Array.isArray(options.machines) || !options.machines.length)
    throw Error('Scout requires at least one validated machine profile');
  const maxMemoryFraction = options.maxMemoryFraction ?? 0.7;
  if (!Number.isFinite(maxMemoryFraction) || maxMemoryFraction <= 0 || maxMemoryFraction > 1)
    throw Error('Invalid maxMemoryFraction');
  const contextTokens = options.contextTokens ?? DEFAULT_CONTEXT_TOKENS;
  if (!Number.isSafeInteger(contextTokens) || contextTokens < 1 || contextTokens > 100_000_000)
    throw Error('Invalid contextTokens');
  const context = {
    tokens: contextTokens,
    assumption:
      (options.contextTokens === undefined ? 'no context length given, so a short one is assumed; ' : '') +
      'context memory estimated from the weights (16-bit cache, 128 KiB a token at 8 B parameters); ' +
      `${Math.round((1 - maxMemoryFraction) * 100)} % of the memory is left for the system and other programs`,
  };
  const machines = options.machines.map((m) => {
    const valid = validateMachineProfile(m);
    return {
      id: valid.id,
      memoryBytes: valid.memoryBytes,
      budgetBytes: Math.floor(valid.memoryBytes * maxMemoryFraction),
    };
  });
  const sources: ScoutSource[] = options.sources?.length ? [...new Set(options.sources)] : ['ollama', 'huggingface'];
  if (sources.some((s) => s !== 'ollama' && s !== 'huggingface')) throw Error('Invalid scout source');
  const limit = options.limit ?? 20;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw Error('Invalid scout limit');
  const nowMs = options.nowMs ?? Date.now();
  const timeoutMs = options.timeoutMs ?? 15_000;
  const query = options.query?.trim() ? options.query.trim() : null;
  const allowedLicences = new Set((options.allowedLicences ?? DEFAULT_ALLOWED_LICENCES).map(normalizeLicence));
  const allowUnknownLicence = options.allowUnknownLicence;
  const fetcher = options.fetch ?? fetch;

  const coverage = ledgerCoverageByModel(options.ledger, options.profiles ?? [], options.knownModels ?? []);
  // Why an entry is not offered, whatever its size; null when it may be.
  const dropReason = (entry: RawScoutEntry): 'notTextGeneration' | 'tooOld' | 'licenceExcluded' | null => {
    // B-010-T01: only text-generation models answer "what model fits"
    if (entry.task && entry.task !== 'text-generation') return 'notTextGeneration';
    const releasedMs = entry.releasedAt ? Date.parse(entry.releasedAt) : NaN;
    if (options.sinceDays !== undefined && nowMs - releasedMs > options.sinceDays * 86_400_000) return 'tooOld';
    const licence = normalizeLicence(entry.licence);
    // B-010-T02: a Hugging Face model with no licence tag is not offered unless asked for; the Ollama page carries
    // no licence at all, so its entries stay listed, marked "check card"
    const allowed =
      licence === 'unknown' ? (allowUnknownLicence ?? entry.source === 'ollama') : allowedLicences.has(licence);
    return allowed ? null : 'licenceExcluded';
  };
  // New, updated since its ledger entry, or null when the ledger covers it.
  const ledgerStatus = (entry: RawScoutEntry): 'new' | 'updated' | null => {
    const coveredAt = coverage.get(normalizeModelKey(entry.name));
    if (coveredAt === undefined) return 'new';
    return entry.releasedAt && Date.parse(entry.releasedAt) > coveredAt ? 'updated' : null;
  };
  // B-015-T03: only these are worth a request for their file list.
  const wanted = (entry: RawScoutEntry) => dropReason(entry) === null && ledgerStatus(entry) !== null;

  const rawEntries: RawScoutEntry[] = [];
  const sourceErrors: { source: ScoutSource; message: string }[] = [];

  if (options.catalog) {
    for (const item of options.catalog) {
      if (!sources.includes(item.source)) continue;
      if (query && !`${item.name} ${item.notes ?? ''}`.toLowerCase().includes(query.toLowerCase())) continue;
      rawEntries.push({
        ...item,
        licence: normalizeLicence(item.licence),
      });
    }
  } else {
    for (const source of sources) {
      try {
        if (source === 'huggingface') {
          // B-010-T02: `full=true` lists file names without sizes and omits parameter counts; those come only with
          // `expand[]`. Popular text-generation models first: the newest uploads are mostly empty or unsized.
          const params = new URLSearchParams({
            sort: 'downloads',
            direction: '-1',
            limit: String(Math.min(100, limit * 4)),
            pipeline_tag: 'text-generation',
          });
          for (const field of ['safetensors', 'gguf', 'pipeline_tag', 'tags', 'downloads', 'likes', 'lastModified'])
            params.append('expand[]', field);
          if (query) params.set('search', query);
          const text = await boundedTextFetch(
            `https://huggingface.co/api/models?${params.toString()}`,
            fetcher,
            timeoutMs,
          );
          rawEntries.push(
            ...(await sizedGgufEntries(JSON.parse(text) as unknown, wanted, (url) =>
              boundedTextFetch(url, fetcher, timeoutMs),
            )),
          );
        } else {
          const params = new URLSearchParams({ o: 'newest' });
          if (query) params.set('q', query);
          const text = await boundedTextFetch(`https://ollama.com/search?${params.toString()}`, fetcher, timeoutMs);
          rawEntries.push(
            ...(await sizedOllamaEntries(parseOllamaLibraryHtml(text, nowMs), (url) =>
              boundedTextFetch(url, fetcher, timeoutMs),
            )),
          );
        }
      } catch (error) {
        sourceErrors.push({
          source,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  const skipped = { notTextGeneration: 0, alreadyInLedger: 0, tooLarge: 0, licenceExcluded: 0, tooOld: 0 };
  const candidates: ScoutCandidate[] = [];
  const seenIds = new Set<string>();

  for (const entry of rawEntries) {
    const normalized = normalizeModelKey(entry.name);
    const id = `${entry.source}:${normalized}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const dropped = dropReason(entry);
    if (dropped) {
      skipped[dropped]++;
      continue;
    }

    // Machine memory fit check: the weights and their context (B-017-T01)
    const contextBytes = entry.sizeBytes === null ? null : contextMemory(entry.sizeBytes, contextTokens);
    const fitsMachines =
      entry.sizeBytes === null
        ? [] // B-010-T01: a model of unknown size is never said to fit
        : machines.filter((m) => entry.sizeBytes! + contextBytes! <= m.budgetBytes).map((m) => m.id);
    if (entry.sizeBytes !== null && fitsMachines.length === 0) {
      skipped.tooLarge++;
      continue;
    }

    const status = ledgerStatus(entry);
    if (status === null) {
      skipped.alreadyInLedger++;
      continue;
    }

    const licence = normalizeLicence(entry.licence);
    candidates.push({
      ...entry,
      id,
      status,
      licence,
      licenceStatus: licence === 'unknown' ? 'unverified' : 'allowed',
      fitsMachines,
      contextBytes,
    });
  }

  // B-010-T01: ranked by fit (machines fitted; unknown size last), then downloads, then likes, never upload time
  candidates.sort(
    (a, b) =>
      b.fitsMachines.length - a.fitsMachines.length ||
      (b.downloads ?? -1) - (a.downloads ?? -1) ||
      (b.likes ?? -1) - (a.likes ?? -1) ||
      a.id.localeCompare(b.id),
  );
  const listed = candidates.slice(0, limit);
  const groups: ScoutReport['groups'] = [];
  for (const c of listed) {
    const base = c.base ?? c.name;
    const g = groups.find((x) => x.base === base);
    if (g) {
      g.builds.push(c.id);
      for (const m of c.fitsMachines) if (!g.fitsMachines.includes(m)) g.fitsMachines.push(m);
    } else groups.push({ base, fitsMachines: [...c.fitsMachines], builds: [c.id] });
  }

  return {
    schemaVersion: 1,
    proposalOnly: true,
    generatedAt: new Date(nowMs).toISOString(),
    sources,
    query,
    machines,
    context,
    candidates: listed,
    groups,
    skipped,
    sourceErrors,
  };
}

function formatSize(bytes: number | null, basis: ScoutSizeBasis): string {
  if (bytes === null) return 'unknown';
  const gib = (bytes / 1024 ** 3).toFixed(1);
  return basis === 'estimated-q4' ? `~${gib} GiB (est. Q4)` : `${gib} GiB`;
}

export function formatScoutReport(report: ScoutReport): string {
  const lines: string[] = [
    '# Model-candidate scout proposals',
    '',
    'Proposal list only — no model was downloaded or run. Verify licence and quantization before pulling.',
    '',
    `- Generated: ${report.generatedAt}`,
    `- Sources: ${report.sources.join(', ')}${report.query ? ` (query: \`${report.query}\`)` : ''}`,
    `- Machines: ${report.machines.map((m) => `${m.id} (budget ${(m.budgetBytes / 1024 ** 3).toFixed(1)} / ${(m.memoryBytes / 1024 ** 3).toFixed(1)} GiB)`).join(', ')}`,
    `- Context: ${report.context.tokens} tokens counted beside the weights (${report.context.assumption})`,
    `- Skipped: ${report.skipped.notTextGeneration} not text generation, ${report.skipped.alreadyInLedger} in ledger, ${report.skipped.tooLarge} too large, ${report.skipped.licenceExcluded} licence excluded, ${report.skipped.tooOld} older than window`,
    '',
  ];
  if (report.sourceErrors.length) {
    lines.push('## Source warnings', '');
    for (const err of report.sourceErrors) lines.push(`- **${err.source}**: ${err.message}`);
    lines.push('');
  }
  if (!report.candidates.length) {
    lines.push('No matching new or updated model candidates found.');
    return lines.join('\n') + '\n';
  }
  // B-010-T01: one row per base model, its builds listed with size, licence and link, in rank order
  lines.push('| Base model | Builds | Fits |', '|---|---|---|');
  const byId = new Map(report.candidates.map((c) => [c.id, c]));
  for (const g of report.groups) {
    const builds = g.builds
      .map((id) => byId.get(id)!)
      .map((c) => {
        const lic = c.licenceStatus === 'unverified' ? `${c.licence} (check card)` : c.licence;
        const rel = c.releasedAt ? c.releasedAt.slice(0, 10) : 'unknown';
        return `[\`${c.name}\`](${c.url}) (${c.source}, ${c.status}, ${c.sizeUnknown ? `size unknown: ${c.sizeUnknown}` : formatSize(c.sizeBytes, c.sizeBasis)}, ${lic}, ${rel})`;
      })
      .join('<br>');
    const fits = g.fitsMachines.length ? g.fitsMachines.join(', ') : 'size unknown';
    lines.push(`| \`${g.base}\` | ${builds} | ${fits} |`);
  }
  return lines.join('\n') + '\n';
}
