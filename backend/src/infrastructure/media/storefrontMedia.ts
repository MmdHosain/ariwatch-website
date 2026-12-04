import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const ALLOWED_MEDIA_EXTENSIONS = /\.(?:mp4|webm|mov|m4v|avif|webp|jpe?g|png)$/i;

/** Resolves the persistent directory used for VPS-hosted storefront media files. */
export function resolveStorefrontMediaDirectory(configuredPath = process.env.STOREFRONT_MEDIA_DIRECTORY): string {
  return resolve(configuredPath || resolve(__dirname, '../../../uploads/storefront'));
}

/** Lists non-hidden media filenames available in the storefront media directory. */
export async function listStorefrontMediaFiles(directory: string): Promise<string[]> {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    return entries
      .filter(entry => entry.isFile() && !entry.name.startsWith('.') && ALLOWED_MEDIA_EXTENSIONS.test(entry.name))
      .map(entry => entry.name)
      .sort();
  } catch {
    return [];
  }
}
