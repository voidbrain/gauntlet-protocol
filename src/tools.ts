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

export function checkToolReferences(pack: { cases: unknown[] }, snapshot: ToolsSnapshot): string[] {
  const failures: string[] = [];
  for (const c of pack.cases) {
    if (!isRecord(c) || !isRecord(c.expected)) continue;
    const kind = c.expected.kind;
    let value = c.expected.value;
    if (kind === 'json-match' && isRecord(value)) value = value.expected;
    else if (kind !== 'json') continue;
    if (!isRecord(value) || typeof value.tool !== 'string') continue;
    const known = snapshot.get(value.tool);
    if (!known) {
      failures.push(`${String(c.id)}: tool "${value.tool}" is not in the tools snapshot`);
      continue;
    }
    if (!isRecord(value.arguments)) continue;
    for (const name of Object.keys(value.arguments))
      if (!known.has(name))
        failures.push(`${String(c.id)}: tool "${value.tool}" has no argument "${name}" in the tools snapshot`);
  }
  return failures;
}
