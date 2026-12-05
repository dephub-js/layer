import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function removeOutDir(outDir: string) {
  await rm(resolve(outDir), {
    force: true,
    recursive: true,
  });
}
