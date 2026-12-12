import type { DefineConfig, LayerConfig } from './types.ts';

/**
 * Returns a typed `defineConfig` helper that echoes its argument, preserving the
 * inferred configuration types. Intended to be used to author a `layer.config.ts`.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields to expose through context objects.
 * @returns A `defineConfig` helper that returns the provided Layer configuration.
 *
 * @example
 * ```ts
 * import { useConfig } from '@dephub/layer';
 *
 * const defineConfig = useConfig();
 *
 * export default defineConfig({
 *   contentDir: './content',
 *   outDir: './dist',
 * });
 * ```
 */
export function useConfig<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
>(): DefineConfig<TParser, TExtra> {
  return function defineConfig<
    TSchemas extends Record<string, any> = Record<never, any>,
  >(
    layerConfig: Partial<LayerConfig<TSchemas, TParser, TExtra>>,
  ): Partial<LayerConfig<TSchemas, TParser, TExtra>> {
    return layerConfig;
  };
}
