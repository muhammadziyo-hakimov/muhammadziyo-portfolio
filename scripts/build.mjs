// Bundles the site with esbuild into dist/. `--dev` rebuilds on change and serves it.
import * as esbuild from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serve } from './serve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const dev = process.argv.includes('--dev');

const htmlPlugin = {
  name: 'html',
  setup(build) {
    build.onEnd(async (result) => {
      if (result.errors.length || !result.metafile) return;
      const outputs = Object.entries(result.metafile.outputs);
      const toUrl = (file) => '/' + path.relative(dist, path.resolve(root, file)).replaceAll('\\', '/');
      const entry = outputs.find(([, o]) => o.entryPoint === 'src/main.tsx');
      if (!entry) throw new Error('Entry bundle missing from build output');
      const [js, meta] = entry;
      const fonts = outputs
        .map(([file]) => file)
        .filter((f) => /instrument-(serif-latin-400-italic|sans-latin-wght-normal)[^/]*\.woff2$/.test(f))
        .map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${toUrl(f)}">`);
      const css = meta.cssBundle ? `<link rel="stylesheet" href="${toUrl(meta.cssBundle)}">` : '';
      const template = await readFile(path.join(root, 'index.html'), 'utf8');
      const html = template
        .replace('<!--head-->', [...fonts, css].join('\n    '))
        .replace('<!--script-->', `<script type="module" src="${toUrl(js)}"></script>`);
      await cp(path.join(root, 'public'), dist, { recursive: true });
      await writeFile(path.join(dist, 'index.html'), html);
      // Static hosts without rewrite rules serve 404.html for deep links.
      await writeFile(path.join(dist, '404.html'), html);
      if (dev) console.log(`built ${new Date().toLocaleTimeString()}`);
    });
  },
};

const options = {
  absWorkingDir: root,
  entryPoints: ['src/main.tsx'],
  outdir: 'dist/assets',
  publicPath: '/assets',
  bundle: true,
  splitting: true,
  format: 'esm',
  target: ['es2022', 'chrome109', 'safari16', 'firefox115'],
  jsx: 'automatic',
  minify: !dev,
  sourcemap: dev,
  metafile: true,
  entryNames: '[name]-[hash]',
  chunkNames: 'chunk-[name]-[hash]',
  assetNames: '[name]-[hash]',
  loader: { '.woff2': 'file', '.woff': 'file' },
  define: { 'process.env.NODE_ENV': dev ? '"development"' : '"production"' },
  plugins: [htmlPlugin],
  logLevel: 'info',
  legalComments: 'none',
};

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

if (dev) {
  const ctx = await esbuild.context(options);
  await ctx.rebuild();
  await ctx.watch();
  serve({ port: Number(process.env.PORT) || 5173 });
} else {
  await esbuild.build(options);
}
