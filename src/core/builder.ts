import { hasContentDir } from '#/utils/access.ts';
import { buildLayer } from '#/utils/build.ts';
import {
  logBuildSummary,
  logError,
  logHeader,
  setSilent,
} from '#/utils/log.ts';
import { removeOutDir } from '#/utils/remove.ts';
import { parseConfig } from '#/utils/schema.ts';

import type { Builder, BuilderConfig, LayerConfig } from './types.ts';

/**
 * Creates a configured builder function that parses source entries, validates
 * schemas, applies transformers, writes output files, and executes optional
 * post-build tasks with incremental caching.
 *
 * The returned builder can be reused to build different layers; each invocation
 * accepts an optional Layer configuration that is merged over the builder config.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields exposed through context objects.
 * @param builderConfig - Builder configuration (parser, glob pattern, tasks, etc.).
 * @returns A promise resolving to an async builder function that accepts an optional Layer configuration.
 * @throws If a non-`Error` value is thrown by the parser, a schema, a transformer, a resolver, or a task.
 *
 * @example
 * ```ts
 * import path from 'node:path';
 * import { readFile } from '@dephub/read';
 * import { s } from '@dephub/schema';
 * import { writeFile } from '@dephub/write';
 * import { useBuilder } from '@dephub/layer';
 *
 * const builder = await useBuilder({
 *   defaultOutDir: './dist',
 *   name: 'my-docs',
 *   outExtension: '.json',
 *   parser: async (entry) => {
 *     const raw = await readFile(entry);
 *
 *     return JSON.parse(raw);
 *   },
 *   pattern: '**\/*.json',
 *   tasks: [
 *     async (ctx) => {
 *       const manifestPath = path.join(ctx.outDir, 'manifest.json');
 *       await writeFile(manifestPath, JSON.stringify(ctx.importsMap, null, 2));
 *       console.log(`> Manifest successfully generated at: ${manifestPath}`);
 *     },
 *   ],
 *   version: '1.0.0',
 * });
 *
 * await builder({
 *   contentDir: './content/services',
 *   docType: 'Service',
 *   exclude: ['temp'],
 *   outDir: './dist/services',
 *   schemas: {
 *     'tech-support': s.object({
 *       name: s.string(),
 *       pages: s.number(),
 *     }),
 *     'web-development': s.object({
 *       title: s.string(),
 *     }),
 *   },
 *   transformers: {
 *     'tech-support': (data) =>
 *       // `data` is fully typed as `{ name: string, pages: number }`
 *       ({ ...data, processed: true }),
 *     'web-development': (data) =>
 *       // `data` is fully typed as `{ title: string }`
 *       ({ ...data, processed: true }),
 *   },
 * });
 * ```
 */
export async function useBuilder<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
>(
  builderConfig: BuilderConfig<TParser, TExtra>,
): Promise<Builder<TParser, TExtra>> {
  return async function builder<
    TSchemas extends Record<string, any> = Record<never, any>,
  >(
    layerConfig: Partial<LayerConfig<TSchemas, TParser, TExtra>> = {},
  ): Promise<void> {
    const startTime = performance.now();

    const parsedConfig = await parseConfig(
      builderConfig.name,
      builderConfig,
      layerConfig,
    );

    if (!parsedConfig.ok) return;
    setSilent(parsedConfig.silent);

    if (parsedConfig.emptyOutDir) {
      await removeOutDir(parsedConfig.outDir);
    }

    const { contentDir, name, outDir, version } = parsedConfig;
    if (!(await hasContentDir(name, contentDir))) return;

    logHeader('build', {
      contentDir,
      name,
      outDir,
      version,
    });

    try {
      const result = await buildLayer('build', parsedConfig);
      if (!result.ok) return;

      logBuildSummary(name, performance.now() - startTime, result.changed);
    } catch (error) {
      if (error instanceof Error) {
        logError(name, error.message);
        return;
      }
      throw error;
    }
  };
}
