/**
 * The JSON Schema for a brand definition (`brand.json`), the small
 * definitional document beside a brand's `tokens.json`. It is generated
 * here so editors and the freshness gate share the writers' shape.
 */
export function spinBrandJsonSchema(): Record<string, unknown> {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://spin.dev/brand.schema.json",
    title: "Spin brand definition",
    type: "object",
    additionalProperties: true,
    required: ["name"],
    properties: {
      name: { type: "string" },
      description: { type: "string" },
      icons: {
        type: "object",
        additionalProperties: true,
        properties: {
          collection: { type: "string" },
          stroke: { type: "string" },
        },
      },
    },
  };
}
