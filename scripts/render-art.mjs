// Renders the original artwork (public/art) and the loading stills (public/stills).
//   npm run art              both
//   npm run art -- --art     covers and gallery pieces only
//   npm run art -- --stills  stills of the live scene only
//   npm run art -- --only=tideline-cover
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
const wantArt = !args.includes('--stills');
const wantStills = !args.includes('--art') && !only;
const kb = (bytes) => `${Math.round(bytes / 1024)} kB`;
const build = () => execFileSync(process.execPath, [path.join(root, 'scripts', 'build.mjs')], { stdio: 'ignore' });

const browser = await launch();
try {
  if (wantArt) {
    const bundle = await esbuild.build({
      absWorkingDir: root,
      entryPoints: ['scripts/art/main.tsx'],
      bundle: true,
      write: false,
      format: 'iife',
      jsx: 'automatic',
      loader: { '.woff2': 'dataurl' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'error',
    });
    const page = await browser.newPage();
    page.on('pageerror', (error) => console.error(error.message));
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await mkdir(path.join(root, 'public', 'art'), { recursive: true });
    const names = await page.evaluate(() => window.art.names);
    for (const name of names.filter((n) => !only || n === only)) {
      const url = await page.evaluate((n) => window.art.render(n), name);
      const data = Buffer.from(url.split(',')[1], 'base64');
      await writeFile(path.join(root, 'public', 'art', `${name}.webp`), data);
      console.log(`art/${name}.webp  ${kb(data.length)}`);
    }
    await page.close();
  }

  if (wantStills) {
    // Stills are photographs of the real scene, so the swap to live is seamless.
    build();
    const server = serve({ port: 4391, quiet: true });
    await mkdir(path.join(root, 'public', 'stills'), { recursive: true });
    const routes = { home: '/', projects: '/projects', contact: '/contact', world: '/world' };
    const sizes = { wide: { width: 1600, height: 1000 }, tall: { width: 720, height: 1560 } };
    for (const [view, route] of Object.entries(routes)) {
      for (const [shape, size] of Object.entries(sizes)) {
        const page = await browser.newPage();
        // Half-size viewport at double density frames the scene as a phone sees it.
        const scale = shape === 'tall' ? 2 : 1;
        await page.setViewport({ width: size.width / scale, height: size.height / scale, deviceScaleFactor: scale });
        await page.evaluateOnNewDocument(() => {
          try {
            sessionStorage.setItem('mh.sound', 'off');
          } catch {}
        });
        await page.goto(`http://localhost:4391${route}?capture`, { waitUntil: 'networkidle0' });
        await page.waitForSelector('.scene[data-status="ready"]', { timeout: 60_000 });
        await page.addStyleTag({ content: '.layer,.menu,.gate,.skip,.stills{visibility:hidden!important}.scene-canvas{transition:none!important}' });
        await new Promise((resolve) => setTimeout(resolve, 900));
        const data = await page.screenshot({ type: 'webp', quality: 78 });
        await writeFile(path.join(root, 'public', 'stills', `${view}-${shape}.webp`), data);
        console.log(`stills/${view}-${shape}.webp  ${kb(data.length)}`);
        await page.close();
      }
    }
    server.close();
    build();
  }
} finally {
  await browser.close();
}
