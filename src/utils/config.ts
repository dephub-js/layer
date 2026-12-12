/* eslint-disable security/detect-object-injection */
import { pathToFileURL } from 'node:url';

import { resolveConfigPath } from '#/utils/path.ts';

import type { InternalConfig } from './types.ts';

import { logError } from './log.ts';

export async function loadConfig(
  name: string,
  defaultPath: string,
  customPath?: string,
): Promise<Partial<InternalConfig>> {
  const configPath = await resolveConfigPath(name, defaultPath, customPath);

  if (!configPath) {
    return { ok: true };
  }

  try {
    const fileUrl = pathToFileURL(configPath);
    const modulePath = `${fileUrl.href}?update=${Date.now()}`;
    const mod = await import(modulePath);
    const config = mod.default ?? mod;

    if (isValidConfig(config)) return { ...config, configPath, ok: true };

    logError(
      name,
      `Invalid export in "${configPath}".\n` +
        `    Expected a single configuration object, e.g.:\n` +
        `      export default defineConfig({ ... })`,
    );

    return { ok: false };
  } catch (error) {
    if (error instanceof Error) {
      logError(name, `Failed to load config: ${error.message}`);
    }
    return { ok: false };
  }
}

function isValidConfig(config: unknown): config is Record<string, unknown> {
  if (config === null || config === undefined || Array.isArray(config)) {
    return false;
  }

  if (typeof config === 'object') {
    const keys = Object.keys(config);

    if (keys.length === 0) return false;

    const isModuleNamespace =
      Object.prototype.toString.call(config) === '[object Module]' ||
      Object.getPrototypeOf(config) === null;

    if (isModuleNamespace) {
      if (keys.length > 1) return false;
      const key = keys[0];

      return isValidConfig((config as Record<string, unknown>)[key]);
    }

    return true;
  }

  return false;
}
