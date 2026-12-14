// Stale tool references: a case whose expected reply names an MCP tool or argument that a
// tools/list snapshot no longer has. Failures name the case id, the tool and the argument only.
const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

export type ToolsSnapshot = Map<string, Set<string>>;

// Accepts a tools/list result ({"tools": [...]}) or the bare array; each tool has a name and an inputSchema.
export function parseToolsSnapshot(input: unknown): ToolsSnapshot {
  const list = isRecord(input) ? input.tools : input;
  if (!Array.isArray(list)) throw Error('Invalid tools snapshot');
  const snapshot: ToolsSnapshot = new Map();
  for (const tool of list) {
    if (!isRecord(tool) || typeof tool.name !== 'string' || !tool.name || snapshot.has(tool.name))
      throw Error('Invalid tools snapshot');
    const schema = tool.inputSchema;
    if (schema !== undefined && !isRecord(schema)) throw Error('Invalid tools snapshot');
    const properties = schema?.properties;
    if (properties !== undefined && !isRecord(properties)) throw Error('Invalid tools snapshot');
    snapshot.set(tool.name, new Set(Object.keys(properties ?? {})));
  }
  return snapshot;
}

// The reference call of a case: a json or json-match reference value with a string `tool`.
function referenceCall(c: unknown): { id: string; tool: string; args: unknown } | null {
  if (!isRecord(c) || !isRecord(c.expected)) return null;
  const kind = c.expected.kind;
  let value = c.expected.value;
  if (kind === 'json-match' && isRecord(value)) value = value.expected;
  else if (kind !== 'json') return null;
  if (!isRecord(value) || typeof value.tool !== 'string') return null;
  return { id: String(c.id), tool: value.tool, args: value.arguments };
}

/** How many cases name a tool, so a consumer can tell "nothing stale" from "nothing checked". */
export function countToolReferences(pack: { cases: unknown[] }): number {
  return pack.cases.filter((c) => referenceCall(c) !== null).length;
}

export function checkToolReferences(pack: { cases: unknown[] }, snapshot: ToolsSnapshot): string[] {
  const failures: string[] = [];
  for (const c of pack.cases) {
    const call = referenceCall(c);
    if (!call) continue;
    const known = snapshot.get(call.tool);
    if (!known) {
      failures.push(`${call.id}: tool "${call.tool}" is not in the tools snapshot`);
      continue;
    }
    if (!isRecord(call.args)) continue;
    for (const name of Object.keys(call.args))
      if (!known.has(name))
        failures.push(`${call.id}: tool "${call.tool}" has no argument "${name}" in the tools snapshot`);
  }
  return failures;
}
