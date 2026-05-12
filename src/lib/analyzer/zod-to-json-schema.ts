import { zodToJsonSchema as zToJ } from "zod-to-json-schema";
import type { ZodSchema } from "zod";

export function zodToJsonSchema(schema: ZodSchema) {
  // target: openApi3 produz schema compativel com Anthropic structured outputs
  // (sem $ref no topo, sem $schema metadata)
  const result = zToJ(schema, { target: "openApi3", $refStrategy: "none" });
  // Estrutura padrao requer additionalProperties: false em todos os objetos.
  return forceAdditionalPropertiesFalse(result as Record<string, unknown>);
}

function forceAdditionalPropertiesFalse(node: unknown): any {
  if (Array.isArray(node)) return node.map(forceAdditionalPropertiesFalse);
  if (node && typeof node === "object") {
    const obj = node as Record<string, unknown>;
    if (obj.type === "object" && obj.properties) {
      obj.additionalProperties = false;
    }
    for (const key of Object.keys(obj)) {
      obj[key] = forceAdditionalPropertiesFalse(obj[key]);
    }
    return obj;
  }
  return node;
}
