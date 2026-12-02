// Contract and unit tests for `gauntlet scout` (F-040).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import {
  emptyLedger,
  evidenceProfile,
  formatScoutReport,
  hash,
  parseHuggingFaceModels,
  parseOllamaLibraryHtml,
  scoutCandidates,
  type Ledger,
  type MachineProfile,
  type Profile,
} from '../src/index.ts';

const mac36: MachineProfile = {
  schemaVersion: 1,
  id: 'mac-m3-36g',
  version: '1.0.0',
  platform: 'darwin',
  arch: 'arm64',
  cpu: 'Apple M3 Pro',
  memoryBytes: 36 * 1024 ** 3,
  accelerator: 'unified-memory-gpu',
};

const small16: MachineProfile = {
  schemaVersion: 1,
  id: 'host-16g',
  version: '1.0.0',
  platform: 'linux',
  arch: 'x64',
  cpu: 'Neutral 8-core',
  memoryBytes: 16 * 1024 ** 3,
  accelerator: 'cpu',
};

const knownProfile: Profile = {
  schemaVersion: 1,
  id: 'gemma4-12b-baseline',
  model: 'gemma4:12b',
  quantization: 'Q4_K_M',
  endpoint: 'http://127.0.0.1:11434',
  context: 8192,
  maxOutputTokens: 2048,
  temperature: 0,
  topP: null,
  topK: null,
  seed: 42,
  think: null,
  parallel: 1,
  hardware: 'mac-m3-36g',
  cache: 'neutral',
};

const knownLedger: Ledger = {
  schemaVersion: 2,
  entries: [
    {
      pack: 'neutral-smoke',
      packVersion: '1.0.0',
      case: 'json',
      caseHash: 'a'.repeat(64),
      profileHash: hash(evidenceProfile(knownProfile)),
      status: 'passed',
      reportHash: 'b'.repeat(64),
      finished: '2026-11-28T10:00:00.000Z',
    },
  ],
};

const sampleHfPayload = [
  {
    id: 'prism-ml/Ternary-Bonsai-8B-GGUF',
    lastModified: '2026-12-01T14:00:00.000Z',
    tags: ['gguf', 'license:apache-2.0', 'text-generation'],
    siblings: [
      { rfilename: 'README.md', size: 4096 },
      { rfilename: 'ternary-bonsai-8b-Q4_K_M.gguf', size: 4_800_000_000 },
    ],
  },
  {
    id: 'vendor/giant-405b-gguf',
    lastModified: '2026-12-01T12:00:00.000Z',
    tags: ['gguf', 'license:mit'],
    siblings: [{ rfilename: 'giant-405b-Q4_K_M.gguf', size: 220_000_000_000 }],
  },
  {
    id: 'vendor/closed-8b',
    lastModified: '2026-12-01T10:00:00.000Z',
    tags: ['gguf', 'license:proprietary'],
    siblings: [{ rfilename: 'closed-8b-Q4_K_M.gguf', size: 5_000_000_000 }],
  },
  {
    id: 'vendor/old-7b',
    lastModified: '2025-01-01T00:00:00.000Z',
    tags: ['gguf', 'license:mit'],
    safetensors: { total: 7_000_000_000 },
  },
];

const sampleOllamaHtml = `
<ul>
  <li x-test-model>
    <a href="/library/inkling2-mini">
      <h2>inkling2-mini</h2>
      <p>Compact reasoning model</p>
      <span x-test-size>14b</span>
      <span x-test-updated>Updated 2 days ago</span>
    </a>
  </li>
  <li x-test-model>
    <a href="/library/gemma4">
      <h2>gemma4</h2>
      <p>Multimodal baseline</p>
      <span x-test-size>12b</span>
      <span x-test-updated>Updated 10 days ago</span>
    </a>
  </li>
  <li x-test-model>
    <a href="/library/gemma4-updated">
      <h2>gemma4-updated</h2>
      <p>Updated baseline</p>
      <span x-test-size>12b</span>
      <span x-test-updated>Updated 1 day ago</span>
    </a>
  </li>
</ul>
`;

test('F-040-T01: parsers extract size, licence, release date and source URLs from HF JSON and Ollama HTML', () => {
  const hf = parseHuggingFaceModels(sampleHfPayload);
  assert.equal(hf.length, 4);
  assert.equal(hf[0].name, 'prism-ml/Ternary-Bonsai-8B-GGUF');
  assert.equal(hf[0].licence, 'apache-2.0');
  assert.equal(hf[0].sizeBytes, 4_800_000_000);
  assert.equal(hf[0].sizeBasis, 'exact');
  assert.equal(hf[0].url, 'https://huggingface.co/prism-ml/Ternary-Bonsai-8B-GGUF');
  assert.equal(hf[3].sizeBasis, 'estimated-q4');
  assert.ok((hf[3].sizeBytes ?? 0) > 3_500_000_000 && (hf[3].sizeBytes ?? 0) < 6_000_000_000);

  const ollama = parseOllamaLibraryHtml(sampleOllamaHtml, Date.parse('2026-12-02T00:00:00.000Z'));
  assert.equal(ollama.length, 3);
  assert.equal(ollama[0].name, 'inkling2-mini:14b');
  assert.equal(ollama[0].url, 'https://ollama.com/library/inkling2-mini');
  assert.equal(ollama[0].sizeBasis, 'estimated-q4');
  assert.equal(ollama[0].releasedAt, '2026-11-30T00:00:00.000Z');
});

test('F-040-T01: scoutCandidates filters by machine memory, licence, recency and ledger coverage without downloading', async () => {
  const seenUrls: string[] = [];
  const fakeFetch = (async (input: unknown) => {
    const url = String(input);
    seenUrls.push(url);
    if (url.startsWith('https://huggingface.co/api/models')) {
      return new Response(JSON.stringify(sampleHfPayload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (url.startsWith('https://ollama.com/')) {
      return new Response(sampleOllamaHtml, { status: 200, headers: { 'content-type': 'text/html' } });
    }
    throw Error('Unexpected URL: ' + url);
  }) as typeof fetch;

  const updatedProfile: Profile = { ...knownProfile, id: 'gemma4-updated', model: 'gemma4-updated:12b' };
  const ledgerWithUpdated: Ledger = {
    schemaVersion: 2,
    entries: [
      ...knownLedger.entries,
      {
        pack: 'neutral-smoke',
        packVersion: '1.0.0',
        case: 'json',
        caseHash: 'a'.repeat(64),
        profileHash: hash(evidenceProfile(updatedProfile)),
        status: 'passed',
        reportHash: 'd'.repeat(64),
        finished: '2026-11-20T00:00:00.000Z',
      },
    ],
  };

  const report = await scoutCandidates({
    machines: [mac36, small16],
    ledger: ledgerWithUpdated,
    profiles: [knownProfile, updatedProfile],
    sinceDays: 30,
    nowMs: Date.parse('2026-12-02T00:00:00.000Z'),
    fetch: fakeFetch,
  });

  assert.equal(report.proposalOnly, true);
  assert.equal(report.sourceErrors.length, 0);
  assert.ok(seenUrls.every((u) => !u.includes('/api/pull') && !u.includes('/api/chat')));

  const names = report.candidates.map((c) => c.name);
  assert.ok(names.includes('prism-ml/Ternary-Bonsai-8B-GGUF'));
  assert.ok(names.includes('inkling2-mini:14b'));
  assert.ok(names.includes('gemma4-updated:12b'));
  // Already in ledger and not updated since finish
  assert.ok(!names.includes('gemma4:12b'));
  // Too large (220 GB), proprietary licence, and too old (2025) are excluded
  assert.ok(!names.includes('vendor/giant-405b-gguf'));
  assert.ok(!names.includes('vendor/closed-8b'));
  assert.ok(!names.includes('vendor/old-7b'));

  assert.equal(report.skipped.alreadyInLedger, 1);
  assert.equal(report.skipped.tooLarge, 1);
  assert.equal(report.skipped.licenceExcluded, 1);
  assert.equal(report.skipped.tooOld, 1);

  const updated = report.candidates.find((c) => c.name === 'gemma4-updated:12b')!;
  assert.equal(updated.status, 'updated');
  const bonsai = report.candidates.find((c) => c.name === 'prism-ml/Ternary-Bonsai-8B-GGUF')!;
  assert.deepEqual(bonsai.fitsMachines, ['mac-m3-36g', 'host-16g']);
  assert.equal(bonsai.licenceStatus, 'allowed');

  const md = formatScoutReport(report);
  assert.match(md, /Proposal list only/);
  assert.match(md, /Ternary-Bonsai-8B-GGUF/);
  assert.match(md, /https:\/\/huggingface\.co\/prism-ml\/Ternary-Bonsai-8B-GGUF/);
});

test('F-040-T01: partial source failure is recorded without losing the other source', async () => {
  const fakeFetch = (async (input: unknown) => {
    const url = String(input);
    if (url.startsWith('https://ollama.com/')) throw Error('network down');
    return new Response(JSON.stringify([sampleHfPayload[0]]), { status: 200 });
  }) as typeof fetch;

  const report = await scoutCandidates({
    machines: [mac36],
    ledger: emptyLedger(),
    nowMs: Date.parse('2026-12-02T00:00:00.000Z'),
    fetch: fakeFetch,
  });
  assert.equal(report.candidates.length, 1);
  assert.equal(report.sourceErrors.length, 1);
  assert.equal(report.sourceErrors[0].source, 'ollama');
});

test('F-040-T02: CLI `gauntlet scout` prints Markdown or JSON from --catalog and refuses invalid flags', () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-scout-cli-'));
  try {
    const machinePath = join(root, 'mac.json');
    const ledgerPath = join(root, 'ledger.json');
    const profilePath = join(root, 'profile.json');
    const catalogPath = join(root, 'catalog.json');
    const outPath = join(root, 'proposals.md');
    writeFileSync(machinePath, JSON.stringify(mac36));
    writeFileSync(ledgerPath, JSON.stringify(knownLedger));
    writeFileSync(profilePath, JSON.stringify(knownProfile));
    writeFileSync(
      catalogPath,
      JSON.stringify([
        {
          source: 'huggingface',
          name: 'prism-ml/Ternary-Bonsai-8B-GGUF',
          sizeBytes: 4_800_000_000,
          sizeBasis: 'exact',
          licence: 'apache-2.0',
          releasedAt: '2026-12-01T14:00:00.000Z',
          url: 'https://huggingface.co/prism-ml/Ternary-Bonsai-8B-GGUF',
        },
        {
          source: 'ollama',
          name: 'gemma4:12b',
          sizeBytes: 8_000_000_000,
          sizeBasis: 'exact',
          licence: 'gemma',
          releasedAt: '2026-11-20T00:00:00.000Z',
          url: 'https://ollama.com/library/gemma4',
        },
      ]),
    );

    const jsonRun = spawnSync(
      process.execPath,
      [
        'bin/gauntlet.mjs',
        'scout',
        '--machines=' + machinePath,
        '--ledger=' + ledgerPath,
        '--profiles=' + profilePath,
        '--catalog=' + catalogPath,
        '--json',
      ],
      { encoding: 'utf8' },
    );
    assert.equal(jsonRun.status, 0, jsonRun.stderr);
    const parsed = JSON.parse(jsonRun.stdout);
    assert.equal(parsed.proposalOnly, true);
    assert.deepEqual(
      parsed.candidates.map((c: { name: string }) => c.name),
      ['prism-ml/Ternary-Bonsai-8B-GGUF'],
    );

    const mdRun = spawnSync(
      process.execPath,
      [
        'bin/gauntlet.mjs',
        'scout',
        '--machines=' + machinePath,
        '--ledger=' + ledgerPath,
        '--profiles=' + profilePath,
        '--catalog=' + catalogPath,
        '--out=' + outPath,
      ],
      { encoding: 'utf8' },
    );
    assert.equal(mdRun.status, 0, mdRun.stderr);
    assert.match(readFileSync(outPath, 'utf8'), /Ternary-Bonsai-8B-GGUF/);

    const badRun = spawnSync(process.execPath, ['bin/gauntlet.mjs', 'scout', '--since-days=abc'], { encoding: 'utf8' });
    assert.notEqual(badRun.status, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
