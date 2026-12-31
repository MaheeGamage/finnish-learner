// Lets a Node test import app code that uses `@/` paths and extensionless imports, which Next.js
// resolves but Node does not. Google sign-in and Google Sheets are replaced by `fakeGoogle.mjs`.
//
// Import this first, then load app code with `await import(...)`: static imports resolve too early.

import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const SRC = new URL('../', import.meta.url);
const FAKE_GOOGLE = new URL('./fakeGoogle.mjs', import.meta.url).href;

const REPLACED = {
  '@/lib/auth': FAKE_GOOGLE,
  '@/lib/googleSheetsClient': FAKE_GOOGLE,
  // The public API also exports React components, which Node cannot load.
  '@/modules/vocab-store': new URL('modules/vocab-store/sheetSettings.ts', SRC).href,
  '@/modules/content': new URL('modules/content/index.ts', SRC).href,
  'next/server': 'next/server.js',
  'next/cache': 'next/cache.js',
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (REPLACED[specifier]) return nextResolve(REPLACED[specifier], context);

    // Packages in node_modules resolve their own imports.
    const isAppPath = specifier.startsWith('@/');
    const isAppRelative = specifier.startsWith('.') && context.parentURL?.startsWith(SRC.href);
    if (!isAppPath && !isAppRelative) return nextResolve(specifier, context);

    const url = isAppPath ? new URL(specifier.slice(2), SRC) : new URL(specifier, context.parentURL);
    const withExtension = new URL(`${url.href}.ts`);
    const found = existsSync(fileURLToPath(withExtension)) ? withExtension : url;
    return nextResolve(found.href, context);
  },
});
