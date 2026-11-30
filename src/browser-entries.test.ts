import { expect, test } from "bun:test";
import { dirname, resolve } from "node:path";
import { existsSync, readFileSync } from "node:fs";

const SRC = dirname(new URL(import.meta.url).pathname);
const BROWSER_ENTRIES = ["index.ts", "starknet/index.ts"];
const VALUE_FROM = /(?:^|\n)\s*(?:import|export)\s+(?!type\b)([^;]*?)\s+from\s+["']([^"']+)["']/g;

function valueImports(source: string): string[] {
  return [...source.matchAll(VALUE_FROM)]
    .filter(([, clause]) => !/^\{\s*(type\s+\w+\s*(as\s+\w+\s*)?,?\s*)+\}$/.test(clause!.trim()))
    .map(([, , spec]) => spec!);
}

function resolveLocal(from: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null;
  const base = resolve(dirname(from), spec).replace(/\.js$/, "");
  for (const candidate of [`${base}.ts`, `${base}/index.ts`]) if (existsSync(candidate)) return candidate;
  return null;
}

function modulesImportingZod(entry: string): string[] {
  const seen = new Set<string>();
  const offenders: string[] = [];
  const queue = [resolve(SRC, entry)];
  while (queue.length) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of valueImports(readFileSync(file, "utf8"))) {
      if (spec === "zod" || spec.startsWith("zod/")) offenders.push(file.slice(SRC.length + 1));
      const next = resolveLocal(file, spec);
      if (next) queue.push(next);
    }
  }
  return offenders;
}

test("the browser entry points never load zod", () => {
  for (const entry of BROWSER_ENTRIES) expect(modulesImportingZod(entry)).toEqual([]);
});
