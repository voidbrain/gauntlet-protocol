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
  parseOllamaModelHtml,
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

// B-014-T01: neutral fragment of the current library markup: the date and downloads sit in title attributes.
const currentOllamaHtml = `
<li x-test-model>
  <a href="/library/inkling2-mini" class="group">
    <h2>inkling2-mini</h2>
    <p>Compact reasoning model</p>
    <span title="601,891 downloads">601.9K Pulls</span>
    <span title="Updated December 15, 2026">1 week ago</span>
  </a>
</li>
`;

test('B-014-T01: the current Ollama markup gives the date and downloads from title attributes', () => {
  const [entry, ...rest] = parseOllamaLibraryHtml(currentOllamaHtml, Date.parse('2026-12-22T00:00:00.000Z'));
  assert.equal(rest.length, 0);
  assert.equal(entry.name, 'inkling2-mini');
  assert.equal(entry.releasedAt, '2026-12-15T00:00:00.000Z');
  assert.equal(entry.downloads, 601_891);
  assert.equal(entry.sizeBasis, 'unknown');
});

// B-014-T01: neutral fragment of a current model page: a tag's row links to it and carries its size, context and date;
// each tag is linked a second time without a size, and a cloud tag has none.
const tagRow = (slug: string, tag: string, size: string) => `
<a href="/library/${slug}:${tag}" class="flex">
  <span class="flex"><p class="block">${slug}:${tag}</p><span class="ml-2">latest</span></span>
  <p class="flex text-neutral-500">${size} · 16K context window · Text · 2 weeks ago</p>
</a>
<a href="/library/${slug}:${tag}" class="group">${slug}:${tag}</a>`;

test('B-014-T01: a model page gives the size of each main tag, once', () => {
  assert.deepEqual(
    parseOllamaModelHtml(
      [
        tagRow('tiny', 'latest', '4.5GB'),
        tagRow('tiny', '4b', '4.5GB'),
        tagRow('tiny', '4b-q8_0', '7.9GB'),
        tagRow('tiny', '40b', '22GB - 24GB'),
        tagRow('tiny', '270m', '292MB'),
        tagRow('tiny', 'cloud', '-'),
      ].join('\n'),
      'tiny',
    ),
    [
      { tag: '4b', sizeBytes: 4_500_000_000 },
      // a range is one tag built for several runtimes: the larger one has to fit
      { tag: '40b', sizeBytes: 24_000_000_000 },
      { tag: '270m', sizeBytes: 292_000_000 },
    ],
  );
  assert.deepEqual(parseOllamaModelHtml(tagRow('solo', 'latest', '12GB'), 'solo'), [
    { tag: 'latest', sizeBytes: 12_000_000_000 },
  ]);
  assert.deepEqual(parseOllamaModelHtml(tagRow('far', 'cloud', '-'), 'far'), []);
  for (const html of ['<a href="/library/a:b">'.repeat(20000), '<p '.repeat(40000), '1GB - '.repeat(40000)]) {
    const started = Date.now();
    assert.deepEqual(parseOllamaModelHtml(html, 'a'), []);
    assert.ok(Date.now() - started < 1000, 'parse took ' + (Date.now() - started) + ' ms');
  }
});

test('B-014-T01: a page gives only its own model, and a size of 0 is no size', () => {
  const page = [
    tagRow('friend', '70b', '1GB'),
    tagRow('tiny-friend', '2b', '1GB'),
    tagRow('tiny', '4b', '4.5GB'),
    tagRow('tiny', '1b', '0GB'),
    tagRow('tiny', '2b', '0.0MB'),
  ].join('\n');
  assert.deepEqual(parseOllamaModelHtml(page, 'tiny'), [{ tag: '4b', sizeBytes: 4_500_000_000 }]);
  assert.deepEqual(parseOllamaModelHtml(tagRow('tinyx1', '4b', '1GB'), 'tiny.1'), []);
});

test('B-014-T01: a real model page, saved and trimmed, gives its tags and sizes', () => {
  const page = readFileSync(new URL('./fixtures/ollama/model-page.html', import.meta.url), 'utf8');
  assert.deepEqual(parseOllamaModelHtml(page, 'molmo3'), [
    { tag: '4b', sizeBytes: 4_500_000_000 },
    { tag: '8b', sizeBytes: 7_400_000_000 },
  ]);
});

test('B-014-T01: the scout sizes Ollama models from their pages, or says why it cannot', async () => {
  const listed = [
    'tiny',
    'far',
    'huge',
    'mixed',
    'broken',
    'plain',
    ...Array.from({ length: 20 }, (_, i) => `more-${i}`),
  ];
  const pages: Record<string, string> = {
    tiny: tagRow('tiny', '4b', '4.5GB') + tagRow('tiny', '40b', '30GB'),
    far: tagRow('far', 'cloud', '-'),
    huge: tagRow('huge', '1t-cloud', '-') + tagRow('friend', '4b', '1GB'),
    mixed: tagRow('mixed', '1t-cloud', '-') + tagRow('mixed', '4b', '-'),
    plain: '<p>No tags here</p>',
  };
  const asked: string[] = [];
  const report = await scoutCandidates({
    machines: [mac36],
    sources: ['ollama'],
    limit: 100,
    fetch: (async (input: unknown) => {
      const { pathname } = new URL(String(input));
      asked.push(pathname);
      if (pathname === '/search')
        return new Response(
          listed
            .map((slug) => `<a href="/library/${slug}"><span title="Updated December 15, 2026">1w</span></a>`)
            .join('\n'),
        );
      const slug = pathname.replace('/library/', '');
      if (slug === 'broken') return new Response('', { status: 500 });
      return new Response(pages[slug] ?? tagRow(slug, 'latest', '2GB'));
    }) as typeof fetch,
  });
  const byName = new Map(report.candidates.map((c) => [c.name, c]));
  const tiny = byName.get('tiny:4b');
  assert.equal(tiny?.sizeBytes, 4_500_000_000);
  assert.equal(tiny?.sizeBasis, 'exact');
  assert.deepEqual(tiny?.fitsMachines, [mac36.id]);
  assert.equal(tiny?.releasedAt, '2026-12-15T00:00:00.000Z');
  assert.equal(byName.has('tiny:40b'), false);
  assert.equal(report.skipped.tooLarge, 1);
  // a model with no other tag keeps its plain name, the one a pull and a profile use
  assert.equal(byName.get('more-0')?.sizeBytes, 2_000_000_000);
  assert.equal(byName.get('far')?.sizeUnknown, 'cloud only, no weights to download');
  assert.equal(byName.get('huge')?.sizeUnknown, 'cloud only, no weights to download');
  assert.equal(byName.get('mixed')?.sizeUnknown, 'no size on the model page');
  assert.equal(byName.get('broken')?.sizeUnknown, 'model page not read: HTTP 500');
  assert.equal(byName.get('plain')?.sizeUnknown, 'no size on the model page');
  // one page for each model, 20 at most
  assert.equal(asked.length, 21);
  assert.equal(new Set(asked).size, 21);
  assert.equal(byName.get('more-19')?.sizeUnknown, 'model page not read: 20 a run at most');
  assert.deepEqual(report.sourceErrors, []);
  const text = formatScoutReport(report);
  assert.match(text, /`tiny:4b`\]\([^)]+\) \(ollama, new, 4\.2 GiB,/);
  assert.match(text, /`far`\]\([^)]+\) \(ollama, new, size unknown: cloud only, no weights to download,/);
});

test('B-011-T01: the Ollama library parser stays fast on hostile HTML and leaves no angle bracket in notes', () => {
  const hostile = [
    '<a ' + 'href="/library/-"'.repeat(20000),
    '<span'.repeat(20000),
    '<p'.repeat(20000),
    '9'.repeat(40000),
  ];
  for (const html of hostile) {
    const started = Date.now();
    assert.deepEqual(parseOllamaLibraryHtml(html), []);
    assert.ok(Date.now() - started < 1000, 'parse took ' + (Date.now() - started) + ' ms');
  }
  const [entry] = parseOllamaLibraryHtml(
    '<a href="/library/tiny"><p>Small <<script>script> model</p><span x-test-size>1b</span></a>',
  );
  assert.equal(entry.notes, 'Small script model');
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

// B-010-T01 (NERV owner 2026-12-04): unknown sizes never fit, only text-generation models are listed, MLX sizes come
// from the listed files, and proposals are grouped by base model and ranked by fit then downloads, not upload time.
test('B-010-T01: unknown size never fits, non-text models are skipped, rows are grouped by base and ranked', async () => {
  const hf = [
    {
      id: 'newest/tts-voice',
      lastModified: '2026-12-04T12:00:00.000Z',
      pipeline_tag: 'text-to-speech',
      tags: ['license:apache-2.0'],
      siblings: [{ rfilename: 'voice-Q4_K_M.gguf', size: 300_000_000 }],
    },
    {
      id: 'newest/mystery-model',
      lastModified: '2026-12-04T11:00:00.000Z',
      pipeline_tag: 'text-generation',
      tags: ['license:apache-2.0'],
      downloads: 5,
    },
    {
      id: 'quant/alpha-14b-GGUF',
      lastModified: '2026-12-01T00:00:00.000Z',
      pipeline_tag: 'text-generation',
      tags: ['license:apache-2.0', 'base_model:quantized:lab/alpha-14b'],
      downloads: 900,
      likes: 10,
      siblings: [{ rfilename: 'alpha-14b-Q4_K_M.gguf', size: 13_000_000_000 }],
    },
    {
      id: 'mlx-community/alpha-14b-4bit',
      lastModified: '2026-12-02T00:00:00.000Z',
      pipeline_tag: 'text-generation',
      tags: ['license:apache-2.0', 'mlx', 'base_model:lab/alpha-14b'],
      downloads: 400,
      siblings: [
        { rfilename: 'model-00001-of-00002.safetensors', size: 6_000_000_000 },
        { rfilename: 'model-00002-of-00002.safetensors', size: 7_000_000_000 },
      ],
    },
    {
      id: 'quant/beta-3b-GGUF',
      lastModified: '2026-12-03T00:00:00.000Z',
      pipeline_tag: 'text-generation',
      tags: ['license:mit', 'base_model:lab/beta-3b'],
      downloads: 50,
      siblings: [{ rfilename: 'beta-3b-Q4_K_M.gguf', size: 2_000_000_000 }],
    },
  ];
  const entries = parseHuggingFaceModels(hf);
  const mlx = entries.find((e) => e.name === 'mlx-community/alpha-14b-4bit')!;
  assert.equal(mlx.sizeBytes, 13_000_000_000);
  assert.equal(mlx.sizeBasis, 'exact');
  const fakeFetch = (async () => new Response(JSON.stringify(hf), { status: 200 })) as typeof fetch;
  const report = await scoutCandidates({
    machines: [mac36, small16],
    sources: ['huggingface'],
    nowMs: Date.parse('2026-12-05T00:00:00.000Z'),
    fetch: fakeFetch,
  });
  const names = report.candidates.map((c) => c.name);
  assert.ok(!names.includes('newest/tts-voice'));
  assert.equal(report.skipped.notTextGeneration, 1);
  const mystery = report.candidates.find((c) => c.name === 'newest/mystery-model')!;
  assert.deepEqual(mystery.fitsMachines, []);
  // ranked by fit (machines fitted), then downloads; unknown size last, whatever its upload time
  assert.deepEqual(names, [
    'quant/beta-3b-GGUF',
    'quant/alpha-14b-GGUF',
    'mlx-community/alpha-14b-4bit',
    'newest/mystery-model',
  ]);
  assert.deepEqual(
    report.groups.map((g) => [g.base, g.builds]),
    [
      ['lab/beta-3b', ['huggingface:quant/beta-3b-gguf']],
      ['lab/alpha-14b', ['huggingface:quant/alpha-14b-gguf', 'huggingface:mlx-community/alpha-14b-4bit']],
      ['newest/mystery-model', ['huggingface:newest/mystery-model']],
    ],
  );
  const md = formatScoutReport(report);
  assert.match(md, /`lab\/alpha-14b`[^\n]*alpha-14b-GGUF[^\n]*alpha-14b-4bit/);
  assert.match(md, /`newest\/mystery-model`[^\n]*\| size unknown \|/);
});

// B-015-T01: rows shaped like the F-040-T03 live run (docs/evaluations/2026-12-21-scout-mac-36gb.md), invented names.
const hfRow = (id: string, extra: Record<string, unknown>) => ({
  id,
  lastModified: '2026-12-10T00:00:00.000Z',
  pipeline_tag: 'text-generation',
  tags: ['license:apache-2.0'],
  ...extra,
});
const GIB = 1024 ** 3;

test('B-015-T01: the parameter count is the sum of safetensors.parameters when the total disagrees', () => {
  const [wrong, right] = parseHuggingFaceModels([
    hfRow('lab/Big-1.0-35B', {
      safetensors: { parameters: { BF16: 35_100_000_000 }, total: 664_944 },
      totalFileSize: 70_200_000_000,
    }),
    hfRow('lab/Plain-9B', { safetensors: { parameters: { BF16: 9_000_000_000 }, total: 9_000_000_000 } }),
  ]);
  assert.equal(wrong.sizeBasis, 'estimated-q4');
  assert.equal(Math.round(wrong.sizeBytes! / GIB), Math.round(35.1 * 0.65));
  assert.equal(right.sizeBytes, Math.round(9 * 0.65 * GIB));
});

test('B-015-T01: a pre-quantized build is sized from totalFileSize, a plain one is not', () => {
  const [packed, awq, noFileSize, plain] = parseHuggingFaceModels([
    hfRow('vendor/Model-35B-A3B-NVFP4', {
      safetensors: { parameters: { U8: 18_700_000_000 }, total: 18_700_000_000 },
      totalFileSize: 23_400_000_000,
    }),
    hfRow('vendor/Model-8B-AWQ', {
      tags: ['license:mit', 'awq'],
      safetensors: { parameters: { I32: 1_000_000_000 }, total: 1_000_000_000 },
      totalFileSize: 5_700_000_000,
    }),
    hfRow('vendor/Model-8B-FP8', { safetensors: { parameters: { F8_E4M3: 8_000_000_000 }, total: 8_000_000_000 } }),
    hfRow('lab/Plain-8B', {
      safetensors: { parameters: { BF16: 8_000_000_000 }, total: 8_000_000_000 },
      totalFileSize: 16_000_000_000,
    }),
  ]);
  assert.deepEqual([packed.sizeBytes, packed.sizeBasis], [23_400_000_000, 'exact']);
  assert.deepEqual([awq.sizeBytes, awq.sizeBasis], [5_700_000_000, 'exact']);
  // no file size recorded: the count is not trusted for a packed build
  assert.deepEqual([noFileSize.sizeBytes, noFileSize.sizeBasis], [null, 'unknown']);
  assert.equal(plain.sizeBasis, 'estimated-q4');
});

test("B-015-T01: a GGUF repo whose metadata is far below the name's parameter count reads size unknown", () => {
  const [tiny, ok] = parseHuggingFaceModels([
    hfRow('quant/Model-35B-A3B-Heretic-GGUF', {
      gguf: { total: 49_900_000, architecture: 'llama' },
      totalFileSize: 200_000_000,
    }),
    hfRow('quant/Model-9B-GGUF', { gguf: { total: 9_000_000_000, architecture: 'llama' } }),
  ]);
  assert.deepEqual([tiny.sizeBytes, tiny.sizeBasis], [null, 'unknown']);
  assert.equal(ok.sizeBasis, 'estimated-q4');
  assert.equal(ok.sizeBytes, Math.round(9 * 0.65 * GIB));
});

// B-015-T02: `safetensors` as the live listing gave it on 2026-12-22, one row per packed format, invented names.
const packedRows: [string, Record<string, number>, number][] = [
  ['lab/Coder-int4-AutoRound', { I32: 10_243_186_176, BF16: 623_832_320, F16: 635_236_352 }, 43_539_075_047],
  ['lab/Coder-W4A16', { I32: 4_235_493_120, BF16: 1_485_903_216, F16: 262_666_240 }, 20_461_828_243],
  ['lab/Coder-30B-MLX-4bit', { U32: 30_531_911_680, BF16: 210_944 }, 17_174_900_266],
  ['lab/Small-27B-mlx-1bit', { U32: 840_417_280, F16: 883_584_240 }, 5_129_115_752],
  ['lab/Light-30B-A3B-mlx-8bit', { U32: 31_569_076_224, BF16: 8_861_120, F32: 2_944 }, 32_573_459_715],
  ['lab/Model-14B-bnb-4bit', { BF16: 2_358_410_240, F32: 831_152, U8: 12_797_799_708 }, 11_119_426_817],
  ['lab/Flash-MXFP8', { F32: 9_984, BF16: 8_295_282_688, F8_E4M3: 40_990_801_920, U8: 1_280_962_560 }, 58_874_520_967],
  // nothing in the name says it is packed
  ['lab/open-20b', { BF16: 1_804_459_584, U8: 19_110_297_600 }, 13_761_353_259],
];

test('B-015-T02: packed weights are sized from totalFileSize, whatever the build is called', () => {
  const rows = packedRows.map(([id, parameters, totalFileSize]) =>
    hfRow(id, { safetensors: { parameters, totalFileSize } }),
  );
  assert.deepEqual(
    parseHuggingFaceModels(rows).map((r) => [r.name, r.sizeBytes, r.sizeBasis]),
    packedRows.map(([id, , totalFileSize]) => [id, totalFileSize, 'exact']),
  );
});

test('B-015-T02: a plain build keeps its Q4 estimate, also with a few integer buffers', () => {
  const [plain] = parseHuggingFaceModels([
    hfRow('lab/Plain-35B', {
      safetensors: { parameters: { BF16: 56_823_261_808, I64: 35 }, totalFileSize: 113_646_872_640 },
    }),
  ]);
  assert.equal(plain.sizeBasis, 'estimated-q4');
  assert.equal(Math.round(plain.sizeBytes! / GIB), Math.round(56.8 * 0.65));
});

test('B-015-T02: a packed build without a file size it can trust reads size unknown', () => {
  const parameters = { U32: 4_000_000_000, BF16: 1_000_000 };
  const rows = parseHuggingFaceModels([
    hfRow('lab/None-4bit', { safetensors: { parameters } }),
    // more bytes than its weights can hold: the total covers a second set of files
    hfRow('lab/Two-sets-4bit', { safetensors: { parameters, totalFileSize: 32_100_000_000 } }),
    // a GGUF listing's file size is that of one of its files, whichever it is
    hfRow('lab/Model-24B-AWQ-GGUF', { gguf: { total: 23_572_403_200, totalFileSize: 8_114_050_016 } }),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.sizeBytes, r.sizeBasis]),
    rows.map(() => [null, 'unknown']),
  );
});

test('B-015-T02: a file size too small for the packed weights reads size unknown', () => {
  const parameters = { U8: 30_000_000_000, BF16: 1_000_000_000 };
  // the least one set can be: 2 bytes per BF16 element and 1 bit per packed one, 5.75 GB
  const [tiny, below, least] = parseHuggingFaceModels(
    [100_000_000, 5_749_999_999, 5_750_000_000].map((totalFileSize, i) =>
      hfRow(`lab/Model-30B-4bit-${i}`, { safetensors: { parameters, totalFileSize } }),
    ),
  );
  assert.deepEqual([tiny.sizeBytes, tiny.sizeBasis], [null, 'unknown']);
  assert.deepEqual([below.sizeBytes, below.sizeBasis], [null, 'unknown']);
  assert.deepEqual([least.sizeBytes, least.sizeBasis], [5_750_000_000, 'exact']);
});

test('B-015-T02: the scout does not offer a 43.5 GB int4 build to a 36 GB machine', async () => {
  const [id, parameters, totalFileSize] = packedRows[0];
  const row = hfRow(id, { safetensors: { parameters, totalFileSize } });
  const report = await scoutCandidates({
    machines: [mac36],
    sources: ['huggingface'],
    nowMs: Date.parse('2026-12-22T00:00:00.000Z'),
    fetch: (async () => new Response(JSON.stringify([row]), { status: 200 })) as typeof fetch,
  });
  assert.equal(report.candidates.length, 0);
  assert.equal(report.skipped.tooLarge, 1);
});

// B-015-T03: `gguf.total` describes one file of a repo, so a GGUF repo is sized from its own file list. File lists
// shaped like the live ones of 2026-12-22, invented names.
const GB = 1_000_000_000;
const split = (name: string, ...sizes: number[]): [string, number][] =>
  sizes.map((size, i) => [`${name}-0000${i + 1}-of-0000${sizes.length}.gguf`, size * GB]);
const ggufRepos: Record<string, { total: number; files: [string, number][] | 'broken' }> = {
  // the count is a draft model's, and no parameter count in the name gives it away
  'quant/Flash-Maya-GGUF': {
    total: 1_171_080_448,
    files: [
      ['DFlash2/Flash-DFlash2-Q4_K_M.gguf', 0.7 * GB],
      ...split('XS/Flash-Maya-XS-IQ1_S', 47.6, 25.8),
      ...split('L/Flash-Maya-L-IQ3_S', 47.7, 48, 60.6),
      ['vision/mmproj-Flash-F16.gguf', 1.1 * GB],
    ],
  },
  // the GGUF files are a companion part, the model itself is in another format
  'engine/Model-35B-A3B-Strata': {
    total: 20_480_395_008,
    files: [
      ['Model-35B-PLE-Q4.gguf', 11.5 * GB],
      ['Model-35B-PLE-Q8_0.gguf', 21.8 * GB],
      ['Model-35B-Ultra.strata', 28.1 * GB],
    ],
  },
  'quant/Split-20B-GGUF': {
    total: 20 * GB,
    files: [
      ['lora/Split-20B-LoRA-Q4_K_M.gguf', 0.2 * GB],
      ['Split-20B-Q2_K.gguf', 8 * GB],
      ...split('Split-20B-Q4_K_M', 9, 4),
      ['model.safetensors', 40 * GB],
    ],
  },
  // a draft model whose name does not tell: too small for the 20 B of the repo's name even at 1 bit
  'quant/Helper-20B-GGUF': {
    total: 20 * GB,
    files: [
      ['helper-20b-Q4_0.gguf', 0.9 * GB],
      ['eagle3-model-20b-Q4_K_M.gguf', 2.6 * GB],
      ['model-20b-MXFP4.gguf', 12.1 * GB],
    ],
  },
  // a part is missing from the list, so the build's size is not known
  'quant/Partial-20B-GGUF': { total: 20 * GB, files: split('Partial-20B-Q4_K_M', 9, 4).slice(0, 1) },
  'quant/Plain-9B-GGUF': { total: 9 * GB, files: [['Plain-9B-Q4_K_M.gguf', 5.6 * GB]] },
  'quant/Broken-9B-GGUF': { total: 9 * GB, files: 'broken' },
};

async function scoutGgufRepos(
  repos: typeof ggufRepos,
  options: { knownModels?: string[]; sinceDays?: number; nowMs?: number } = {},
  extra: (id: string) => Record<string, unknown> = () => ({}),
) {
  const trees: string[] = [];
  const report = await scoutCandidates({
    machines: [mac36],
    sources: ['huggingface'],
    limit: 100,
    ...options,
    fetch: (async (input: unknown) => {
      const { pathname } = new URL(String(input));
      if (pathname === '/api/models')
        return new Response(
          JSON.stringify(Object.entries(repos).map(([id, r]) => hfRow(id, { gguf: { total: r.total }, ...extra(id) }))),
        );
      trees.push(pathname);
      const files = repos[pathname.slice('/api/models/'.length, -'/tree/main'.length)].files;
      if (files === 'broken') return new Response('', { status: 500 });
      return new Response(JSON.stringify(files.map(([path, size]) => ({ type: 'file', path, size }))));
    }) as typeof fetch,
  });
  return { report, trees };
}

test('B-015-T03: a GGUF repo is sized from its own model files, or says why it cannot', async () => {
  const { report, trees } = await scoutGgufRepos(ggufRepos);
  const byName = new Map(report.candidates.map((c) => [c.name, c]));
  // the smallest build is 73.4 GB: no 36 GB machine is offered it
  assert.equal(byName.has('quant/Flash-Maya-GGUF'), false);
  assert.equal(report.skipped.tooLarge, 1);
  const size = (name: string) => {
    const c = byName.get(name);
    return [c?.sizeBytes, c?.sizeBasis, c?.fitsMachines.length, c?.sizeUnknown];
  };
  assert.deepEqual(size('engine/Model-35B-A3B-Strata'), [
    null,
    'unknown',
    0,
    'the model is not in the GGUF files of the repo',
  ]);
  assert.deepEqual(size('quant/Split-20B-GGUF'), [13 * GB, 'exact', 1, undefined]);
  assert.deepEqual(size('quant/Helper-20B-GGUF'), [12.1 * GB, 'exact', 1, undefined]);
  assert.deepEqual(size('quant/Partial-20B-GGUF'), [null, 'unknown', 0, 'no whole GGUF model file listed']);
  assert.deepEqual(size('quant/Plain-9B-GGUF'), [5.6 * GB, 'exact', 1, undefined]);
  assert.deepEqual(size('quant/Broken-9B-GGUF'), [null, 'unknown', 0, 'file list not read: HTTP 500']);
  assert.equal(trees.length, Object.keys(ggufRepos).length);
  assert.deepEqual(report.sourceErrors, []);
});

test('B-015-T03: a small model beside the real one, whatever its name, is never the size', async () => {
  const { report } = await scoutGgufRepos({
    'quant/Huge-GGUF': {
      total: 2 * GB,
      files: [
        ['small-Q4_K_M.gguf', 2 * GB],
        ['Huge-Q4_K_M.gguf', 70 * GB],
      ],
    },
    'quant/Middle-GGUF': {
      total: GB,
      files: [
        ['small-Q4_0.gguf', GB],
        ['Middle-Q4_0.gguf', 20 * GB],
        ['Middle-F32.gguf', 140 * GB],
      ],
    },
    // no Q4 build of the model itself
    'quant/Eight-GGUF': {
      total: GB,
      files: [
        ['small-Q4_K_M.gguf', GB],
        ['Eight-Q8_0.gguf', 30 * GB],
      ],
    },
    'quant/None-GGUF': {
      total: GB,
      files: [
        ['small-Q8_0.gguf', GB],
        ['None-Q8_0.gguf', 30 * GB],
      ],
    },
  });
  assert.equal(report.skipped.tooLarge, 1);
  const unknown = 'the GGUF files differ too much in size to tell the model';
  assert.deepEqual(report.candidates.map((c) => [c.name, c.sizeBytes, c.sizeUnknown]).sort(), [
    ['quant/Eight-GGUF', null, unknown],
    ['quant/Middle-GGUF', 20 * GB, undefined],
    ['quant/None-GGUF', null, unknown],
  ]);
});

test("B-015-T03: a companion word or a teacher's count in the repo's name does not hide the model", async () => {
  const { report } = await scoutGgufRepos({
    'quant/Glm-9B-MTP-GGUF': { total: 9 * GB, files: [['Glm-9B-MTP-Q4_K_M.gguf', 5.6 * GB]] },
    'quant/Distill-671b-8B-GGUF': { total: 8 * GB, files: [['Distill-671b-8B-Q4_K_M.gguf', 5 * GB]] },
  });
  assert.deepEqual(report.candidates.map((c) => [c.name, c.sizeBytes]).sort(), [
    ['quant/Distill-671b-8B-GGUF', 5 * GB],
    ['quant/Glm-9B-MTP-GGUF', 5.6 * GB],
  ]);
});

test('B-015-T03: no file list is read for a repo the licence, date or ledger drops', async () => {
  const good = { total: 9 * GB, files: [['Good-9B-Q4_K_M.gguf', 5 * GB]] as [string, number][] };
  const names = [
    ...Array.from({ length: 45 }, (_, i) => `quant/Closed-${i}-GGUF`),
    'quant/Known-9B-GGUF',
    'quant/Good-9B-GGUF',
  ];
  const { report, trees } = await scoutGgufRepos(
    Object.fromEntries(names.map((name) => [name, good])),
    { knownModels: ['quant/Known-9B-GGUF'] },
    (id) => (id.includes('Closed') ? { tags: ['license:other'] } : {}),
  );
  assert.deepEqual(trees, ['/api/models/quant/Good-9B-GGUF/tree/main']);
  assert.deepEqual(
    report.candidates.map((c) => [c.name, c.sizeBytes]),
    [['quant/Good-9B-GGUF', 5 * GB]],
  );
  assert.equal(report.skipped.licenceExcluded, 45);
  assert.equal(report.skipped.alreadyInLedger, 1);
  const old = await scoutGgufRepos(
    { 'quant/Good-9B-GGUF': good },
    { sinceDays: 1, nowMs: Date.parse('2026-12-22T00:00:00.000Z') },
  );
  assert.deepEqual([old.trees.length, old.report.skipped.tooOld], [0, 1]);
});

test('B-015-T03: at most 40 file lists are read in a run', async () => {
  const { report, trees } = await scoutGgufRepos(
    Object.fromEntries(
      Array.from({ length: 42 }, (_, i) => [
        `quant/Many-${i}-GGUF`,
        { total: 9 * GB, files: [['Many-Q4_K_M.gguf', 5 * GB]] as [string, number][] },
      ]),
    ),
  );
  assert.equal(trees.length, 40);
  assert.deepEqual(
    report.candidates.filter((c) => c.sizeBytes === null).map((c) => c.sizeUnknown),
    Array(2).fill('file list not read: 40 a run at most'),
  );
});

// B-010-T02: the Hugging Face list endpoint answers `full=true` with file names only (no sizes) and the parameter counts
// only when asked for with `expand[]`. This fake answers the way the live endpoint does.
function liveShapedHuggingFace(url: string): unknown[] {
  // B-015-T03: the file list of the one GGUF repo below
  if (new URL(url).pathname.endsWith('/tree/main'))
    return [{ type: 'file', path: 'alpha-14b-Q4_K_M.gguf', size: 9_000_000_000 }];
  const params = new URL(url).searchParams;
  const expand = params.getAll('expand[]');
  const rows = [
    {
      id: 'lab/alpha-14b-instruct',
      base: { pipeline_tag: 'text-generation', tags: ['license:apache-2.0', 'safetensors'], downloads: 9000 },
      safetensors: { parameters: { BF16: 14_000_000_000 }, total: 14_000_000_000 },
    },
    {
      id: 'quant/alpha-14b-GGUF',
      base: { pipeline_tag: 'text-generation', tags: ['license:apache-2.0', 'gguf'], downloads: 500 },
      gguf: { total: 14_000_000_000, architecture: 'llama', context_length: 32768 },
    },
    {
      id: 'lab/no-licence-3b',
      base: { pipeline_tag: 'text-generation', tags: ['safetensors'], downloads: 99999 },
      safetensors: { parameters: { BF16: 3_000_000_000 }, total: 3_000_000_000 },
    },
  ];
  return rows.map((r) => ({
    id: r.id,
    lastModified: '2026-12-09T10:00:00.000Z',
    ...r.base,
    ...(params.get('full') === 'true' ? { siblings: [{ rfilename: 'model.safetensors' }] } : {}),
    ...(expand.includes('safetensors') && 'safetensors' in r ? { safetensors: r.safetensors } : {}),
    ...(expand.includes('gguf') && 'gguf' in r ? { gguf: r.gguf } : {}),
  }));
}

test('B-010-T02: a live-shaped listing is asked for parameter counts and yields sized, fitting, downloads-ranked candidates', async () => {
  const urls: string[] = [];
  const fakeFetch = (async (input: unknown) => {
    const url = String(input);
    urls.push(url);
    return new Response(JSON.stringify(liveShapedHuggingFace(url)), { status: 200 });
  }) as typeof fetch;
  const report = await scoutCandidates({
    machines: [mac36],
    sources: ['huggingface'],
    nowMs: Date.parse('2026-12-10T00:00:00.000Z'),
    fetch: fakeFetch,
  });
  const params = new URL(urls[0]).searchParams;
  assert.equal(params.get('full'), null);
  assert.equal(params.get('pipeline_tag'), 'text-generation');
  assert.equal(params.get('sort'), 'downloads');
  assert.ok(params.getAll('expand[]').includes('safetensors'));
  assert.ok(params.getAll('expand[]').includes('gguf'));
  assert.deepEqual(
    report.candidates.map((c) => [c.name, c.sizeBasis, c.fitsMachines]),
    [
      ['lab/alpha-14b-instruct', 'estimated-q4', ['mac-m3-36g']],
      ['quant/alpha-14b-GGUF', 'exact', ['mac-m3-36g']], // from its file list since B-015-T03
    ],
  );
});

// Decision (B-010-T02): a Hugging Face model with no licence tag is not listed unless asked for; the Ollama library page
// carries no licence at all, so its entries stay listed and are marked to check.
test('B-010-T02: an unknown Hugging Face licence is not listed by default, and is when asked for', async () => {
  const fakeFetch = (async (input: unknown) =>
    new Response(JSON.stringify(liveShapedHuggingFace(String(input))), { status: 200 })) as typeof fetch;
  const base = {
    machines: [mac36],
    sources: ['huggingface' as const],
    nowMs: Date.parse('2026-12-10T00:00:00.000Z'),
    fetch: fakeFetch,
  };
  const byDefault = await scoutCandidates(base);
  assert.ok(!byDefault.candidates.some((c) => c.name === 'lab/no-licence-3b'));
  assert.equal(byDefault.skipped.licenceExcluded, 1);
  const asked = await scoutCandidates({ ...base, allowUnknownLicence: true });
  const row = asked.candidates.find((c) => c.name === 'lab/no-licence-3b')!;
  assert.equal(row.licenceStatus, 'unverified');
  const ollama = await scoutCandidates({
    machines: [mac36],
    sources: ['ollama'],
    nowMs: Date.parse('2026-12-02T00:00:00.000Z'),
    fetch: (async () => new Response(sampleOllamaHtml, { status: 200 })) as typeof fetch,
  });
  assert.ok(ollama.candidates.length > 0);
  assert.ok(ollama.candidates.every((c) => c.licenceStatus === 'unverified'));
});

// B-017-T01: the weights are not the whole memory; a stated context length adds an estimated context memory
test('scout counts context memory beside the weights and says what it assumed', async () => {
  const catalog = [
    {
      source: 'ollama' as const,
      name: 'lab/fits-10g',
      sizeBytes: 10 * 1024 ** 3,
      sizeBasis: 'exact' as const,
      licence: 'mit',
      releasedAt: '2026-12-01T00:00:00.000Z',
      url: 'https://ollama.com/lab/fits-10g',
    },
    {
      source: 'ollama' as const,
      name: 'lab/tiny-1g',
      sizeBytes: 1024 ** 3,
      sizeBasis: 'exact' as const,
      licence: 'mit',
      releasedAt: '2026-12-01T00:00:00.000Z',
      url: 'https://ollama.com/lab/tiny-1g',
    },
  ];
  const base = { machines: [small16], catalog, nowMs: Date.parse('2026-12-02T00:00:00.000Z') };
  // 16 GiB at the default 0.7 is an 11.2 GiB budget: 10 GiB of weights fit alone
  const without = await scoutCandidates(base);
  assert.deepEqual(without.candidates.map((c) => c.name).sort(), ['lab/fits-10g', 'lab/tiny-1g']);
  // a very long context cannot fit beside 10 GiB of weights, so that build is not offered as fitting
  const long = await scoutCandidates({ ...base, contextTokens: 1_000_000 });
  assert.equal(long.context?.tokens, 1_000_000);
  assert.ok(long.context!.assumption.length > 0, 'the report says what it assumed');
  assert.ok(!long.candidates.some((c) => c.name === 'lab/fits-10g'));
  assert.ok(long.skipped.tooLarge >= 1);
  // a short context still fits, and the candidate carries its context estimate
  const short = await scoutCandidates({ ...base, contextTokens: 1 });
  const row = short.candidates.find((c) => c.name === 'lab/fits-10g')!;
  assert.deepEqual(row.fitsMachines, ['host-16g']);
  assert.ok(row.contextBytes! > 0);
  assert.match(formatScoutReport(short), /context/i);
});

const oneBuild = (name: string, sizeBytes: number | null) => ({
  source: 'ollama' as const,
  name,
  sizeBytes,
  sizeBasis: 'exact' as const,
  licence: 'mit',
  releasedAt: '2026-12-01T00:00:00.000Z',
  url: `https://ollama.com/lab/${name}`,
});

test('B-017-T01: the context estimate is near the published layout of known models', async () => {
  // KV cache at 16 bits: 2 (key, value) x layers x KV heads x head size x 2 bytes, for each token
  const known: [string, number, number][] = [
    ['llama-3.1-8b', 8, 2 * 32 * 8 * 128 * 2],
    ['qwen3-14b', 14.8, 2 * 40 * 8 * 128 * 2],
    ['qwen3-32b', 32.8, 2 * 64 * 8 * 128 * 2],
    ['llama-3.3-70b', 70.6, 2 * 80 * 8 * 128 * 2],
  ];
  const huge: MachineProfile = { ...mac36, id: 'huge', memoryBytes: 1024 * GIB };
  const report = await scoutCandidates({
    machines: [huge],
    contextTokens: 8192,
    catalog: known.map(([name, billions]) => oneBuild(name, Math.round(billions * 0.65 * GIB))),
  });
  for (const [name, , bytesPerToken] of known) {
    const ratio = report.candidates.find((c) => c.name === name)!.contextBytes! / (bytesPerToken * 8192);
    assert.ok(ratio > 0.95 && ratio < 1.25, `${name}: ${ratio}`);
  }
  // Llama 3.1 8B at 8,192 tokens: 1 GiB
  assert.equal(Math.round(report.candidates.find((c) => c.name === 'llama-3.1-8b')!.contextBytes! / 1024 ** 2), 1024);
});

test('B-017-T01: with no context length given one is assumed and counted, never left out', async () => {
  // the record's example: 27 GB of weights are within 70 % of 36 GiB, but not with any context
  const report = await scoutCandidates({
    machines: [mac36],
    catalog: [oneBuild('big-27g', 27_000_000_000), oneBuild('mid-18g', 18_000_000_000), oneBuild('unsized', null)],
  });
  assert.deepEqual(report.candidates.map((c) => c.name).sort(), ['mid-18g', 'unsized']);
  assert.equal(report.skipped.tooLarge, 1);
  assert.equal(report.context.tokens, 4096);
  assert.match(report.context.assumption, /no context length given/);
  assert.match(report.context.assumption, /30 % of the memory/);
  assert.equal(report.candidates.find((c) => c.name === 'unsized')!.contextBytes, null);
  assert.match(formatScoutReport(report), /4096 tokens/);
});

test('B-017-T01: a context length that is not a positive whole number is refused', async () => {
  for (const contextTokens of [0, -1, 1.5, Number.NaN, 100_000_001])
    await assert.rejects(scoutCandidates({ machines: [mac36], catalog: [], contextTokens }), /Invalid contextTokens/);
});

test('B-017-T01: the CLI takes --context and refuses a wrong one', () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-context-'));
  try {
    writeFileSync(join(dir, 'm.json'), JSON.stringify(mac36));
    writeFileSync(join(dir, 'c.json'), JSON.stringify([oneBuild('mid-18g', 18_000_000_000)]));
    const run = (context: string) =>
      spawnSync(
        process.execPath,
        [
          'bin/gauntlet.mjs',
          'scout',
          `--machines=${join(dir, 'm.json')}`,
          `--catalog=${join(dir, 'c.json')}`,
          `--context=${context}`,
          '--json',
        ],
        { encoding: 'utf8' },
      );
    const small = JSON.parse(run('8192').stdout);
    assert.equal(small.context.tokens, 8192);
    assert.equal(small.candidates.length, 1);
    assert.equal(JSON.parse(run('131072').stdout).candidates.length, 0);
    const wrong = run('8k');
    assert.equal(wrong.status, 1);
    assert.match(wrong.stderr, /Invalid --context/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('B-024: a model page of 2 MiB with tens of thousands of different tags is read within 0.5 s', () => {
  const count = 40_000;
  const links = Array.from({ length: count }, (_, i) => `<a href="/library/m:t${i}">1.5GB ·</a>`);
  links.push('<a href="/library/m:t5-q8_0">1.5GB ·</a>', '<a href="/library/m:latest">1.5GB ·</a>');
  const html = links.join('\n');
  assert.ok(html.length < 2 * 1024 * 1024);
  const started = performance.now();
  const tags = parseOllamaModelHtml(html, 'm');
  assert.ok(performance.now() - started < 500);
  // `t5-q8_0` is a build of `t5`, and `latest` has the size of other tags: both are left out.
  assert.equal(tags.length, count);
  assert.deepEqual(tags[0], { tag: 't0', sizeBytes: 1.5e9 });
  assert.ok(!tags.some((entry) => entry.tag === 't5-q8_0' || entry.tag === 'latest'));
});
