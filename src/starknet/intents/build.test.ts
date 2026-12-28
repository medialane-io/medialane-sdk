import { describe, expect, test } from "bun:test";
import type { ZodObject } from "zod";
import { resolveConfig } from "../../config.js";
import * as schemas from "../../contract/intents.js";
import { fakeReaders } from "../../testing/intent-readers.js";
import { buildIntent, canBuildIntent, resolveIntentInputs, UnknownIntentKindError } from "./build.js";

const readers = fakeReaders();

describe("intent builder table", () => {
  test("an intent kind with no builder is refused", async () => {
    expect(canBuildIntent("comment")).toBe(false);
    expect(() => buildIntent("comment", {}, {}, resolveConfig({}))).toThrow(UnknownIntentKindError);
    await expect(resolveIntentInputs("comment", {}, readers)).rejects.toThrow(UnknownIntentKindError);
  });

  test("every kind the app builds is sent to the backend for comparison", () => {
    const schemaOf = (kind: string) =>
      (schemas as unknown as Record<string, ZodObject>)[`${kind.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())}Schema`]!;
    const unchecked = schemas.INTENT_KINDS.filter((kind) => canBuildIntent(kind)).filter((kind) => !("built" in schemaOf(kind).shape));
    expect(unchecked).toEqual([]);
  });
});
