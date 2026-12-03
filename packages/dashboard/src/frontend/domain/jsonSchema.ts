import type { JsonSchema } from "queuert";

type SchemaNode = {
  type?: string | string[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: JsonSchema;
  items?: JsonSchema | JsonSchema[];
  prefixItems?: JsonSchema[];
  additionalItems?: JsonSchema;
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  allOf?: JsonSchema[];
  enum?: unknown[];
  const?: unknown;
  $ref?: string;
};

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

export const schemaShape = (schema: JsonSchema): string => {
  if (schema === true) return "unknown";
  if (schema === false) return "never";
  const node = schema as SchemaNode;
  if ("const" in node) return JSON.stringify(node.const);
  if (node.enum !== undefined) return node.enum.map((value) => JSON.stringify(value)).join(" | ");
  const union = node.anyOf ?? node.oneOf;
  if (union !== undefined) return union.map(schemaShape).join(" | ");
  if (node.allOf !== undefined) return node.allOf.map(schemaShape).join(" & ");
  if (node.$ref !== undefined) return "…";
  if (Array.isArray(node.type)) {
    return node.type.map((type) => schemaShape({ ...node, type })).join(" | ");
  }
  if (node.type === "object" || (node.type === undefined && node.properties !== undefined)) {
    const required = new Set(node.required ?? []);
    const fields = Object.entries(node.properties ?? {}).map(
      ([key, value]) =>
        `${IDENTIFIER.test(key) ? key : JSON.stringify(key)}${required.has(key) ? "" : "?"}: ${schemaShape(value)}`,
    );
    if (fields.length > 0) return `{ ${fields.join("; ")} }`;
    return node.additionalProperties !== undefined && node.additionalProperties !== false
      ? `Record<string, ${schemaShape(node.additionalProperties)}>`
      : "{}";
  }
  if (node.type === "array") {
    const fixed = node.prefixItems ?? (Array.isArray(node.items) ? node.items : undefined);
    if (fixed !== undefined) {
      const rest =
        node.prefixItems !== undefined
          ? Array.isArray(node.items)
            ? undefined
            : node.items
          : node.additionalItems;
      const items = fixed.map(schemaShape);
      if (rest !== undefined && rest !== false) items.push(`...${schemaShape(rest)}[]`);
      return `[${items.join(", ")}]`;
    }
    const item = schemaShape((node.items as JsonSchema | undefined) ?? true);
    return item.includes(" | ") || item.includes(" & ") ? `(${item})[]` : `${item}[]`;
  }
  if (node.type === "integer") return "number";
  return node.type ?? "unknown";
};
