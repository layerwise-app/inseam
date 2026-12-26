// Lets a Node script import files from `src/` the way the app does: `~/` means
// `src/`, and endings can be left out.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));
registerHooks({
  resolve(name, context, next) {
    const own = name.startsWith('~/') ? src + name.slice(2) : name.startsWith('.') && context.parentURL?.includes('/src/') ? fileURLToPath(new URL(name, context.parentURL)) : null;
    const end = own && ['.ts', '.tsx', '/index.ts'].find((x) => existsSync(own + x));
    return next(end ? pathToFileURL(own + end).href : name, context);
  }
});
