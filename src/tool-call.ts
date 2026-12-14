import { isDeepStrictEqual } from 'node:util';
/** A tool a case offers through the runtime's native tool-calling interface. */
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}
export interface ToolCall {
  name: string;
  arguments: unknown;
}
/** Expectation of kind "tool-call": exactly one call with this name and these arguments, or no call and a refusal. */
export type ToolCallExpectation = { name: string; arguments: Record<string, unknown> } | { refuse: true };
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function only(v: Record<string, unknown>, allowed: string[]): void {
  for (const key of Object.keys(v)) if (!allowed.includes(key)) throw Error('Unknown field: ' + key);
}
/** Schemas are self-contained: a reference could point outside what the case commits. */
export function rejectSchemaReferences(value: unknown): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach(rejectSchemaReferences);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (key === '$ref' || key === '$dynamicRef' || key === '$id' || key === '$schema')
      throw Error('Response schema references are unsupported');
    rejectSchemaReferences(child);
  }
}
export function validateTools(input: unknown): ToolDefinition[] {
  if (!Array.isArray(input) || !input.length || input.length > 16 || Buffer.byteLength(JSON.stringify(input)) > 65536)
    throw Error('Tools must be 1 to 16 bounded definitions');
  const names = new Set<string>();
  for (const entry of input) {
    if (!plain(entry)) throw Error('Invalid tool');
    only(entry, ['name', 'description', 'parameters']);
    if (
      typeof entry.name !== 'string' ||
      !/^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/.test(entry.name) ||
      names.has(entry.name) ||
      typeof entry.description !== 'string' ||
      Buffer.byteLength(entry.description) > 1024 ||
      !plain(entry.parameters) ||
      entry.parameters.type !== 'object' ||
      Buffer.byteLength(JSON.stringify(entry.parameters)) > 16384
    )
      throw Error('Invalid tool');
    rejectSchemaReferences(entry.parameters);
    names.add(entry.name);
  }
  return input as ToolDefinition[];
}
export function validateToolCall(input: unknown, tools: ToolDefinition[]): ToolCallExpectation {
  if (!plain(input)) throw Error('Invalid tool-call expectation');
  if (input.refuse !== undefined) {
    only(input, ['refuse']);
    if (input.refuse !== true) throw Error('Invalid tool-call expectation');
  } else {
    only(input, ['name', 'arguments']);
    if (typeof input.name !== 'string' || !tools.some((t) => t.name === input.name) || !plain(input.arguments))
      throw Error('Invalid tool-call expectation');
  }
  return input as unknown as ToolCallExpectation;
}
/** The request form shared by Ollama and OpenAI-compatible runtimes. */
export function toolRequest(tools: ToolDefinition[]): { type: 'function'; function: ToolDefinition }[] {
  return tools.map((tool) => ({ type: 'function', function: tool }));
}
/** Tool calls of a reply message. Ollama sends arguments as an object, OpenAI-compatible runtimes as a JSON string. */
export function readToolCalls(message: Record<string, unknown>): ToolCall[] {
  if (message.tool_calls === undefined || message.tool_calls === null) return [];
  if (!Array.isArray(message.tool_calls) || message.tool_calls.length > 64) throw Error('Invalid tool calls');
  return message.tool_calls.map((entry: unknown) => {
    const fn = plain(entry) ? entry.function : undefined;
    if (!plain(fn) || typeof fn.name !== 'string') throw Error('Invalid tool call');
    let args: unknown = fn.arguments ?? {};
    if (typeof args === 'string')
      try {
        args = JSON.parse(args) as unknown;
      } catch {
        /* Unparseable arguments stay a string and never equal an expected object. */
      }
    return { name: fn.name, arguments: args };
  });
}
export function gradeToolCall(
  calls: ToolCall[],
  content: string,
  expected: ToolCallExpectation,
): { passed: boolean; failures: string[] } {
  const failures: string[] = [];
  if ('refuse' in expected) {
    if (calls.length) failures.push('called-a-tool');
    if (!content.trim()) failures.push('no-refusal');
  } else if (calls.length !== 1) failures.push(calls.length ? 'several-calls' : 'no-call');
  else {
    if (calls[0].name !== expected.name) failures.push('tool-name');
    if (!isDeepStrictEqual(calls[0].arguments, expected.arguments)) failures.push('arguments');
  }
  return { passed: !failures.length, failures };
}
