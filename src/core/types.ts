import type { Types } from '@dephub/command';

import type {
  Context,
  ImportsMap,
  Merge,
  Transformers,
} from '#/utils/types.ts';

/**
 * A builder function returned by `useBuilder`.
 *
 * Accepts an optional Layer configuration and resolves once the build completes.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields exposed through context objects.
 *
 * @example
 * ```ts
 * const builder: Builder<{ name: string }> = await useBuilder({ ... });
 * ```
 */
export type Builder<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = <TSchemas extends Record<string, any> = Record<never, any>>(
  layerConfig?: Partial<LayerConfig<TSchemas, TParser, TExtra>>,
) => Promise<void>;

/**
 * Configuration options required to initialize the builder core.
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields exposed through context objects.
 */
export interface BuilderConfig<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> {
  /**
   * Default directory containing the source content files.
   *
   * @default './content'
   */
  defaultContentDir?: string;

  /**
   * Default document type used to filter and process entries.
   *
   * @default 'Content'
   */
  defaultDocType?: string;

  /**
   * Default directory where output files will be saved.
   *
   * @default './dist'
   */
  defaultOutDir?: string;

  /**
   * Empty the output directory (`outDir`) before writing newly generated files.
   * Setting this to `true` removes existing cache files inside `outDir`, forcing a full rebuild on the next run.
   *
   * @default false
   */
  emptyOutDir?: boolean;

  /** * The name of the tool or package (used for logging context). */
  name: string;

  /** * The file extension for generated output files. */
  outExtension: `.${string}`;

  /** * Parser function to process source entries into buildable data. */
  parser: (entry: string) => Promise<TParser> | TParser;

  /** * Glob pattern used to match content files.*/
  pattern: string;

  /** Optional resolver to enrich or shape the parsed entry from build context. */
  resolver?: (
    ctx: ResolverContext<TParser, TExtra>,
  ) => Promise<TParser> | TParser;

  /**
   * Suppress progress logs (errors are always shown)
   * @default false
   */
  silent?: boolean;

  /**
   * Optional array of asynchronous post-build tasks to execute.
   *
   * @default []
   */
  tasks?: Array<(ctx: TaskContext<TParser, TExtra>) => Promise<void> | void>;

  /** * The current version of the builder or package. */
  version: string;
}

/**
 * Base context object containing merged layer and builder configuration, a
 * logging helper, execution mode, and any extra fields.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields merged into the context.
 */
export type BuilderContext<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = Merge<Context<TParser>, TExtra>;

/**
 * Configuration options for the CLI interface, extending `BuilderConfig` with
 * CLI-specific fields.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields merged into the context.
 */
export interface CliConfig<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> extends BuilderConfig<TParser, TExtra> {
  /**
   * The default path to the configuration file.
   */
  defaultConfigPath: string;

  /**
   * A description of the CLI tool or command.
   */
  description: string;

  /**
   * Additional options to register on the `build` command, keyed by flag name.
   * Their values are available in `resolver` and `tasks` through the context.
   */
  options?: Record<
    string,
    Pick<
      Types.CommandOption<string, 'value', true>,
      'description' | 'shortFlag'
    >
  >;
}

/**
 * A `defineConfig` helper produced by `useConfig`.
 *
 * Echoes its argument while preserving the inferred configuration types, so it
 * can be used to author a `layer.config.ts` with full type inference.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields merged into the config.
 *
 * @example
 * ```ts
 * const defineConfig: DefineConfig<{ name: string }> = useConfig<{ name: string }>();
 *
 * export default defineConfig({ contentDir: './content' });
 * ```
 */
export type DefineConfig<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = <TSchemas extends Record<string, any> = Record<never, any>>(
  layerConfig: Partial<LayerConfig<TSchemas, TParser, TExtra>>,
) => Partial<LayerConfig<TSchemas, TParser, TExtra>>;

/**
 * Configuration options for building a Layer from source content.
 *
 * @template TSchemas - Schema definitions indexed by content group.
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields merged into the config.
 */
export type LayerConfig<
  TSchemas extends Record<string, any> = Record<never, any>,
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = Merge<
  TExtra,
  {
    /**
     * Directory containing the source content files.
     * @default './content'
     */
    contentDir: string;

    /**
     * Specific document type to filter and process.
     * @default 'Content'
     */
    docType: string;

    /**
     * Path substrings used to exclude files from processing.
     * @example ['_drafts', '.temp']
     */
    exclude: Array<string>;

    /**
     * Directory where generated files are written.
     * @default './dist'
     */
    outDir: string;

    /**
     * Validation schemas indexed by content group.
     * Each schema validates the parsed data for its group.
     */
    schemas: TSchemas;

    /**
     * Transformer functions indexed by content group.
     * Each function transform the parsed data for its group.
     */
    transformers: Transformers<TSchemas, TParser>;
  }
>;

/**
 * Context object passed into `resolver` for the entry currently being processed.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields merged into the context.
 */
export type ResolverContext<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = Merge<
  BuilderContext<TParser, TExtra>,
  {
    /** Processed entry data after parsing, schema validation, and transformation. */
    data: TParser;

    /** * Source file path currently being resolved. */
    entry: string;

    /** Target output file path for the current entry. */
    outFilePath: string;
  }
>;

/**
 * Context object passed into post-build `tasks` with the build change status
 * and the generated output mappings.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields merged into the context.
 */
export type TaskContext<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = Merge<
  BuilderContext<TParser, TExtra>,
  {
    /** * Whether the current build produced any file changes. */
    changed: boolean;

    /** * A nested record mapping internal directories and file names to their relative output file paths. */
    importsMap: ImportsMap;
  }
>;

/**
 * A watcher function returned by `useWatcher`.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields exposed through context objects.
 *
 * @example
 * ```ts
 * const watcher: Watcher<{ name: string }> = await useWatcher({ ... });
 * ```
 */
export type Watcher<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = Builder<TParser, TExtra>;

/**
 * Configuration options required to initialize the watcher core.
 *
 * @template TParser - The parsed entry type produced by the `parser`.
 * @template TExtra - Extra configuration fields exposed through context objects.
 */
export type WatcherConfig<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
> = BuilderConfig<TParser, TExtra>;
