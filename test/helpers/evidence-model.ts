/** An invented model, a pack of one case and a stand-in for its server, for the tests of the evidence. */
import type { Pack, Profile } from '../../src/index.ts';

export const profile: Profile = {
  schemaVersion: 1,
  id: 'fixture',
  model: 'fixture:1b',
  quantization: 'Q4_K_M',
  endpoint: 'http://127.0.0.1:11434',
  context: 8192,
  maxOutputTokens: 64,
  temperature: 0.2,
  topP: null,
  topK: null,
  seed: 42,
  think: null,
  parallel: 1,
  hardware: 'neutral',
  cache: 'neutral',
};
export const pack: Pack = {
  schemaVersion: 1,
  id: 'indexed',
  version: '1.0.0',
  cases: [
    {
      id: 'json',
      area: 'general-assistant',
      layer: 'model',
      split: 'regression',
      capabilities: ['structured-output'],
      requirements: ['local-model-runtime'],
      critical: true,
      expensive: false,
      messages: [{ role: 'user', content: 'Return {"ok":true}' }],
      expected: { kind: 'json', value: { ok: true } },
    },
  ],
};
export function fake() {
  let calls = 0,
    resident = false,
    version = 'fixture-v1';
  const bodies: Record<string, unknown>[] = [];
  const fetcher = (async (url: unknown, init?: RequestInit) => {
    const path = new URL(String(url)).pathname;
    let value: unknown;
    if (path === '/api/version') value = { version };
    else if (path === '/api/show')
      value = {
        model_info: { 'general.file_type': 15 },
        details: { quantization_level: 'Q4_K_M' },
        capabilities: ['thinking'],
      };
    else if (path === '/api/tags') value = { models: [{ name: profile.model, size: 100, digest: 'a'.repeat(64) }] };
    else if (path === '/api/ps') value = { models: resident ? [{ name: profile.model, size_vram: 128 }] : [] };
    else if (path === '/api/generate') {
      resident = false;
      value = { done: true, done_reason: 'unload' };
    } else if (path === '/api/chat') {
      calls++;
      resident = true;
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      bodies.push(body);
      const final = {
        model: profile.model,
        message: { content: body.stream ? '' : '{"ok":true}' },
        done: true,
        eval_count: 3,
        prompt_eval_count: 5,
        load_duration: 1000000,
        prompt_eval_duration: 2000000,
        eval_duration: 3000000,
        total_duration: 6000000,
      };
      if (body.stream)
        return new Response(
          [
            { model: profile.model, message: { content: '', thinking: 'private reasoning' }, done: false },
            { model: profile.model, message: { content: '{"ok":true}' }, done: false },
            final,
          ]
            .map((x) => JSON.stringify(x))
            .join('\n') + '\n',
        );
      value = final;
    } else throw Error('Unexpected endpoint');
    return new Response(JSON.stringify(value));
  }) as typeof fetch;
  return {
    fetcher,
    bodies,
    get calls() {
      return calls;
    },
    setVersion: (v: string) => {
      version = v;
    },
    get resident() {
      return resident;
    },
  };
}
