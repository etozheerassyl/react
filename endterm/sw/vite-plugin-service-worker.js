/**
 * Build-time Vite plugin that injects versioned precache manifest into `sw/service-worker.js`
 * and outputs `dist/sw.js` + `dist/version.json`.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATE_PATH = fileURLToPath(new URL('./service-worker.js', import.meta.url));

const EXCLUDE_PATTERNS = [
  /^sw\.js$/,
  /^version\.json$/,
  /^vercel\.json$/,
  /^api\//,
  /\.map$/,
];

function walkFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    return statSync(fullPath).isDirectory() ? walkFiles(fullPath) : [fullPath];
  });
}

export function astraServiceWorker() {
  let outDir = 'dist';
  let isBuild = false;

  return {
    name: 'astra-service-worker',

    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      isBuild = config.command === 'build';
    },

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || '').split('?')[0].replace(/^\/+/, '');
        if (pathname === 'version.json') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ version: 'dev', builtAt: new Date().toISOString() }));
          return;
        }
        if (pathname === 'sw.js') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Cache-Control', 'no-store');
          res.end(
            'self.addEventListener("install",()=>self.skipWaiting());' +
              'self.addEventListener("activate",(e)=>e.waitUntil(self.clients.claim()));'
          );
          return;
        }
        next();
      });
    },

    closeBundle() {
      if (!isBuild) return;

      const template = readFileSync(TEMPLATE_PATH, 'utf8');
      const precacheFiles = walkFiles(outDir)
        .map((f) => relative(outDir, f).split(sep).join('/'))
        .filter((f) => !EXCLUDE_PATTERNS.some((rx) => rx.test(f)))
        .sort();

      const hasher = createHash('sha256');
      hasher.update(template);
      for (const file of precacheFiles) {
        hasher.update(file);
        hasher.update(readFileSync(join(outDir, file)));
      }

      const version = hasher.digest('hex').slice(0, 10);
      const builtAt = new Date().toISOString();

      const compiledSw = template
        .replace('__BUILD_VERSION__', version)
        .replace('__BUILD_TIME__', builtAt)
        .replace('self.__PRECACHE_MANIFEST__', JSON.stringify(precacheFiles, null, 2));

      writeFileSync(join(outDir, 'sw.js'), compiledSw);
      writeFileSync(join(outDir, 'version.json'), JSON.stringify({ version, builtAt }));

      console.log(`\n[astra-sw] Generated dist/sw.js (v${version}, ${precacheFiles.length} precached files)`);
    },
  };
}
