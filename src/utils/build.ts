/* eslint-disable security/detect-object-injection */

/* eslint-disable no-await-in-loop */
import { Disk } from '@dephub/cache';
import { writeFile } from '@dephub/write';
import os from 'node:os';

import type {
  BuilderContext,
  ResolverContext,
  TaskContext,
} from '#/core/types.ts';

import type { ConfigSchema } from './config.ts';

import { canAccess } from './access.ts';
import { resolveEntries } from './entries.ts';
import { hasErrorMessage, hasUnknownGroup } from './has.ts';
import { logError, logMessage, logUpdate } from './log.ts';
import { getMtime } from './mtime.ts';

export async function buildLayer(
  mode: BuilderContext['mode'],
  {
    configPath,
    contentDir,
    defaultOutDir,
    docType,
    exclude,
    name,
    outDir,
    outExtension,
    parser,
    pattern,
    resolver,
    schemas,
    tasks,
    transformers,
    version,
  }: ConfigSchema,
): Promise<{
  changed: boolean;
  ok: boolean;
}> {
  let changed = false;

  try {
    const { entries, importsMap } = await resolveEntries({
      contentDir,
      exclude,
      outDir,
      outExtension,
      pattern,
    });

    if (entries.length === 0) {
      logError(
        name,
        `No matching entries found for pattern "${pattern}" in "${contentDir}".`,
      );
      return { changed, ok: false };
    }

    if (hasUnknownGroup({ importsMap, name, schemas })) {
      return { changed, ok: false };
    }

    if (hasUnknownGroup({ importsMap, name, transformers })) {
      return { changed, ok: false };
    }

    const cache = new Disk(`${os.tmpdir()}/cache/timestamp.json`);
    const cachedConfig = await cache.get('config');

    const configHash = await (async () => {
      if (configPath) {
        return String(await getMtime(configPath));
      }
      return `${contentDir}$${outDir}$${docType}$${JSON.stringify(exclude)}$${JSON.stringify(schemas)}$${JSON.stringify(transformers)}`;
    })();

    for (const { entry, internalDir, outFilePath } of entries) {
      const mtimeNum = Number(await getMtime(entry));
      const hasOutFileAccess = await canAccess(outFilePath);
      const cachedMtime = await cache.get(entry);

      if (
        !hasOutFileAccess ||
        cachedMtime !== mtimeNum ||
        cachedConfig !== configHash
      ) {
        changed = true;
        const start = performance.now();
        let data = await parser(entry);

        if (schemas[internalDir]) {
          try {
            data = await schemas[internalDir].parseAsync(data);
          } catch (error) {
            if (hasErrorMessage(error)) {
              logError(
                name,
                `Schema validation failed in ${entry}: ${error.message}`,
              );
              return { changed, ok: false };
            }
            throw error;
          }
        }

        if (transformers[internalDir]) {
          data = await transformers[internalDir](data);
        }

        if (resolver) {
          data = await resolver({
            contentDir,
            data,
            defaultOutDir,
            docType,
            entry,
            exclude,
            log: (message) => logMessage(name, message),
            mode,
            name,
            outDir,
            outExtension,
            outFilePath,
            parser,
            pattern,
            schemas,
            transformers,
            version,
          } satisfies ResolverContext);
        }

        await writeFile(outFilePath, data);

        logUpdate(mode, {
          duration: performance.now() - start,
          filePath: outFilePath,
          name,
        });

        await cache.set(entry, mtimeNum);
      }
    }

    if (changed) {
      await cache.set('config', configHash);
    }

    for await (const task of tasks) {
      await task({
        changed,
        contentDir,
        defaultOutDir,
        docType,
        exclude,
        importsMap,
        log: (message) => logMessage(name, message),
        mode,
        name,
        outDir,
        outExtension,
        parser,
        pattern,
        schemas,
        transformers,
        version,
      } satisfies TaskContext);
    }
  } catch (error) {
    if (error instanceof Error) {
      logError(name, error.message);
      return { changed, ok: false };
    }

    throw error;
  }

  return { changed, ok: true };
}
