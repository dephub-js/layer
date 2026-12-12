import { s } from '@dephub/schema';

import type { BuilderConfig, LayerConfig } from '#/core/types.ts';

import { logError } from './log.ts';

export const configSchema = s
  .object({
    configPath: s.string().optional(),
    contentDir: s.string().nonempty().optional(),
    defaultContentDir: s.string().nonempty().default('./content'),
    defaultDocType: s.string().nonempty().default('Content'),
    defaultOutDir: s.string().nonempty().default('./dist'),
    docType: s.string().nonempty().optional(),
    emptyOutDir: s.boolean().default(false),
    exclude: s
      .array(s.string().nonempty())
      .default([])
      .transform((data) => data.filter(Boolean)),
    name: s.string().nonempty(),
    ok: s.boolean().default(true),
    outDir: s.string().nonempty().optional(),
    outExtension: s.templateLiteral(['.', s.string().min(1)]),
    parser: s.function(),
    pattern: s.string().nonempty(),
    resolver: s.function().optional(),
    schemas: s.record(s.string(), s.any()).default({}),
    silent: s.boolean().default(false),
    tasks: s.array(s.function()).default([]),
    transformers: s.record(s.string(), s.function()).default({}),
    version: s.string().nonempty(),
  })
  .loose()
  .transform((data) => ({
    ...data,
    contentDir: data.contentDir ?? data.defaultContentDir,
    docType: data.docType ?? data.defaultDocType,
    outDir: data.outDir ?? data.defaultOutDir,
  }));

export type ConfigSchema = s.infer<typeof configSchema>;

export async function parseConfig<
  TSchemas extends Record<string, any> = Record<never, any>,
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
>(
  name: string,
  builderConfig: BuilderConfig<TParser, TExtra>,
  layerConfig: Partial<LayerConfig<TSchemas, TParser, TExtra>>,
): Promise<ConfigSchema | { ok: false }> {
  const parsedData = await configSchema.safeParseAsync({
    ...builderConfig,
    ...layerConfig,
  });

  if (parsedData.success) {
    return parsedData.data;
  }

  logError(name, `Config validation failed: ${parsedData.error.message}`);
  return { ok: parsedData.success };
}
