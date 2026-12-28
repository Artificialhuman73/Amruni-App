// Lets plain Node run the app's pure modules: resolves "@/x" and extensionless imports, and strips the types.
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({
  resolve(spec, ctx, next) {
    const base = spec.startsWith('@/') ? path.join(src, spec.slice(2)) : spec.startsWith('.') && ctx.parentURL?.startsWith('file:') ? path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec) : null;
    if (base) for (const f of [`${base}.ts`, `${base}/index.ts`]) if (existsSync(f)) return next(pathToFileURL(f).href, ctx);
    return next(spec, ctx);
  },
});
