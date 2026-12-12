import type { BuilderConfig, LayerConfig } from '#/core/types.ts';

export interface Context<
  TParser = unknown,
  TExtra extends Record<string, unknown> = Record<never, never>,
>
  extends
    LayerConfig<
      {
        [x: string]: {
          parse(data: unknown): unknown;
          parseAsync(data: unknown): Promise<unknown>;
        };
      },
      TParser
    >,
    Pick<
      BuilderConfig<TParser, TExtra>,
      | 'defaultOutDir'
      | 'name'
      | 'outExtension'
      | 'parser'
      | 'pattern'
      | 'version'
    > {
  /**
   * Emits a progress line prefixed with the builder name.
   */
  log: (message: string) => void;

  /**
   * Execution mode for the current build run.
   */
  mode: 'build' | 'watch';
}

export type Entries = Array<Entry>;

export interface Entry {
  entry: string;
  internalDir: string;
  outFilePath: string;
}

export type ImportsMap = Record<string, Record<string, string>>;

export interface InternalConfig extends LayerConfig {
  configPath: string;
  ok: boolean;
}

export type Merge<A, B> = {
  [K in keyof A | keyof B]: K extends keyof B
    ? B[K]
    : K extends keyof A
      ? A[K]
      : never;
};

export type Transformers<
  TSchemas extends Record<string, any> = Record<never, any>,
  TParser = unknown,
> = [keyof TSchemas] extends [never]
  ? Record<string, (data: TParser) => Promise<unknown> | unknown>
  : {
      [K in keyof TSchemas]?: (
        data: Awaited<ReturnType<TSchemas[K]['parseAsync']>>,
      ) => Promise<unknown> | unknown;
    };
