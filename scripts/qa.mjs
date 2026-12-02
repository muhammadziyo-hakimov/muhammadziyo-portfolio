// Browser checks against the production build. Run `npm run build` first.
// Screenshots and a report are written to qa-output/.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'qa-output');
const PORT = 4392;
const BASE = `http://localhost:${PORT}`;
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const ROUTES = ['/', '/projects', '/projects/tideline', '/projects/cadence', '/projects/frontdoor', '/world', '/contact'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const results = [];
function check(name, passed, detail = '') {
  results.push({ name, passed: Boolean(passed), detail });
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const server = serve({ port: PORT, quiet: true });
const browser = await launch();
const problems = [];

/** A page in its own session. `sound` pre-answers the entrance; null leaves it unanswered. */
async function open(route = '/', { viewport = DESKTOP, sound = 'off', reduced = false, wait = true, on = browser } = {}) {
  const context = await on.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport(viewport);
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  if (sound)
    await page.evaluateOnNewDocument((value) => {
      try {
        if (!sessionStorage.getItem('mh.sound')) sessionStorage.setItem('mh.sound', value);
      } catch {}
    }, sound);
  page.on('pageerror', (error) => problems.push(`${route}: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' || (message.type() === 'warn' && /three|webgl|react/i.test(message.text())))
      problems.push(`${route}: ${message.text()}`);
  });
  page.on('response', (response) => response.status() >= 400 && problems.push(`${route}: ${response.status()} ${response.url()}`));
  await page.goto(BASE + route, { waitUntil: 'networkidle0' });
  if (wait) await settle(page);
  return { page, context, close: () => context.close() };
}

async function settle(page, extra = 700) {
  await page
    .waitForFunction(() => document.querySelector('.scene')?.getAttribute('data-status') !== 'loading', { timeout: 30_000 })
    .catch(() => {});
  await page.waitForFunction(() => !window.__scene?.inspect().travelling, { timeout: 10_000 }).catch(() => {});
  await sleep(extra);
}

const info = (page) => page.evaluate(() => window.__scene?.inspect());
const heading = (page) => page.evaluate(() => document.querySelector('main h1')?.textContent?.trim());
const pathOf = (page) => new URL(page.url()).pathname;

/** Standard deviation of the visible canvas: a blank frame is close to zero. */
async function canvasDetail(page) {
  const style = await page.addStyleTag({ content: '.layer,.menu,.stills,.gate{visibility:hidden!important}' });
  await sleep(120);
  const shot = await page.screenshot({ encoding: 'base64' });
  await style.evaluate((node) => node.remove());
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 100;
    const c = canvas.getContext('2d');
    c.drawImage(image, 0, 0, 160, 100);
    const pixels = c.getImageData(0, 0, 160, 100).data;
    let sum = 0;
    let squares = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const value = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      sum += value;
      squares += value * value;
    }
    const n = pixels.length / 4;
    return Math.sqrt(squares / n - (sum / n) ** 2);
  }, shot);
}

const EXPECTED_CAMERA = {
  '/': (p) => Math.abs(p[0]) < 1.2 && p[1] > 1.5 && p[1] < 3,
  '/projects': (p) => p[1] < -10,
  '/contact': (p) => p[0] < -28,
};

async function touchDrag(page, from, to, steps = 12, gap = 14) {
  const client = await page.createCDPSession();
  const point = (t) => [{ x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t, id: 1 }];
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(0) });
  for (let i = 1; i <= steps; i++) {
    await sleep(gap);
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(i / steps) });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
}

try {
  /* ---------- Every route at both review sizes ---------- */
  for (const [label, viewport] of [
    ['desktop', DESKTOP],
    ['phone', PHONE],
  ]) {
    for (const route of ROUTES) {
      const { page, close } = await open(route, { viewport });
      const name = route === '/' ? 'home' : route.slice(1).replaceAll('/', '-');
      await page.screenshot({ path: path.join(out, `${label}-${name}.png`) });
      const state = await page.evaluate(() => ({
        status: document.querySelector('.scene').dataset.status,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
        gate: Boolean(document.querySelector('.gate')),
      }));
      check(`${label} ${route}: opens directly with its heading`, (await heading(page)) && !state.gate, await heading(page));
      check(`${label} ${route}: no sideways overflow`, state.overflow <= 0, `${state.overflow}px`);
      check(`${label} ${route}: no broken images`, state.broken.length === 0, state.broken.join(', '));
      if (!route.startsWith('/projects/')) {
        const detail = await canvasDetail(page);
        check(`${label} ${route}: WebGL ready and canvas not blank`, state.status === 'ready' && detail > 2.5, `deviation ${detail.toFixed(1)}`);
        const camera = (await info(page))?.position;
        if (EXPECTED_CAMERA[route]) check(`${label} ${route}: direct URL settles the camera`, camera && (route === '/' ? Math.abs(camera[0]) < 1.4 : EXPECTED_CAMERA[route](camera)), JSON.stringify(camera));
      } else {
        for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 400) {
          await page.evaluate((v) => window.scrollTo(0, v), y);
          await sleep(90);
        }
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
        await sleep(1400);
        check(`${label} ${route}: scrolled sections are all revealed`, (await page.$$('[data-pending]')).length === 0);
        await page.screenshot({ path: path.join(out, `${label}-${name}-middle.png`) });
        await page.screenshot({ path: path.join(out, `${label}-${name}-full.png`), fullPage: true });
      }
      await close();
    }
  }

  /* ---------- Entrance: both choices, memory and mute ---------- */
  {
    const { page, close } = await open('/', { sound: null });
    await page.screenshot({ path: path.join(out, 'desktop-entrance.png') });
    const before = await page.evaluate(() => ({
      gate: Boolean(document.querySelector('.gate')),
      audio: window.__ambient.inspect(),
      inert: document.querySelector('.layer').inert,
      focus: document.activeElement?.getAttribute('aria-label'),
    }));
    check('entrance shows on a first visit to home', before.gate && before.inert, before.focus);
    check('no audio exists before a choice', !before.audio.created);
    await page.click('.gate .pill');
    await sleep(1300);
    const after = await page.evaluate(() => ({
      gate: Boolean(document.querySelector('.gate')),
      audio: window.__ambient.inspect(),
      stored: sessionStorage.getItem('mh.sound'),
      pressed: document.querySelector('.sound').getAttribute('aria-pressed'),
      focused: document.activeElement?.id,
    }));
    check('Enter starts the ambient loop', after.audio.created && after.audio.state === 'running' && after.pressed === 'true', after.audio.state);
    check('entrance leaves and focus moves to the headline', !after.gate && after.focused === 'hero-title', after.focused);
    await page.click('.header-nav a[href="/contact"]');
    await sleep(1600);
    check('sound choice is kept during navigation', (await page.evaluate(() => window.__ambient.inspect().state)) === 'running');
    await page.click('.sound');
    await sleep(700);
    const muted = await page.evaluate(() => ({ ...window.__ambient.inspect(), stored: sessionStorage.getItem('mh.sound'), pressed: document.querySelector('.sound').getAttribute('aria-pressed') }));
    check('mute suspends audio and is remembered', muted.state === 'suspended' && muted.stored === 'off' && muted.pressed === 'false', muted.state);
    await page.click('.sound');
    await sleep(400);
    check('unmute resumes audio', (await page.evaluate(() => window.__ambient.inspect().state)) === 'running');
    await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
    check('reload keeps the choice and skips the entrance', !(await page.$('.gate')));
    await close();
  }
  {
    const { page, close } = await open('/', { sound: null, viewport: PHONE });
    await page.screenshot({ path: path.join(out, 'phone-entrance.png') });
    await page.tap('.gate-silent');
    await sleep(1200);
    const silent = await page.evaluate(() => ({ audio: window.__ambient.inspect(), stored: sessionStorage.getItem('mh.sound'), gate: Boolean(document.querySelector('.gate')) }));
    check('Enter without audio creates no audio at all', !silent.audio.created && silent.stored === 'off' && !silent.gate);
    await close();
  }

  /* ---------- Hero and gallery proportions at 1280 x 720 ---------- */
  {
    const { page, close } = await open('/', { viewport: { width: 1280, height: 720 } });
    const hero = await page.evaluate(() => {
      const title = document.querySelector('.hero-title');
      const widths = [...title.children].map((el) => el.getBoundingClientRect().width);
      const label = document.querySelector('.hero-label').getBoundingClientRect().width;
      return {
        size: parseFloat(getComputedStyle(title).fontSize),
        lines: [...title.children].map((el) => el.getClientRects().length),
        share: Math.max(...widths, label) / window.innerWidth,
        selectable: getComputedStyle(title).userSelect !== 'none',
      };
    });
    check('hero headline is 76 to 88 px at 1280x720', hero.size >= 76 && hero.size <= 88, `${hero.size.toFixed(1)}px`);
    check('hero group is about a third of the width', hero.share > 0.28 && hero.share < 0.39, `${(hero.share * 100).toFixed(1)}%`);
    check('hero type is live and selectable', hero.selectable);
    await page.mouse.move(500, 650);
    for (let i = 0; i < 14; i++) {
      await page.mouse.move(500 + i * 16, 650 - i * 2);
      await sleep(45);
    }
    await sleep(150);
    await page.screenshot({ path: path.join(out, 'desktop-home-ripple.png') });
    await page.click('.header-nav a[href="/projects"]');
    await settle(page, 900);
    const gallery = await page.evaluate(() => {
      const row = document.querySelector('.depth-row[data-focal="true"]');
      const tiles = [...row.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect());
      return { width: tiles[1].right - tiles[0].left, gutter: tiles[1].left - tiles[0].right };
    });
    check('gallery is 960 to 980 px wide at 1280', gallery.width >= 958 && gallery.width <= 982, `${gallery.width.toFixed(0)}px`);
    check('gutter is 32 to 40 px', gallery.gutter >= 31.5 && gallery.gutter <= 40.5, `${gallery.gutter.toFixed(1)}px`);
    await page.screenshot({ path: path.join(out, '1280-projects.png') });
    await close();
  }

  /* ---------- Navigation, Back and rapid changes ---------- */
  {
    const { page, close } = await open('/');
    await page.click('.hero .pill');
    await sleep(520);
    const mid = await info(page);
    await page.screenshot({ path: path.join(out, 'transition-dive.png') });
    check('View my work starts the dive at once', pathOf(page) === '/projects' && mid.travelling && mid.position[1] < 1.9, JSON.stringify(mid.position));
    await settle(page);
    check('dive settles below the water', EXPECTED_CAMERA['/projects']((await info(page)).position));
    check('focus moves to the new heading', await page.evaluate(() => document.activeElement?.id === 'projects-title'));
    await page.click('.header-nav a[href="/"]');
    await settle(page);
    await page.click('.header-nav a[href="/contact"]');
    await sleep(560);
    const arch = await info(page);
    await page.screenshot({ path: path.join(out, 'transition-arch.png') });
    check('Contact travels a curved path through the arch', arch.travelling && arch.position[0] < -1 && arch.position[0] > -28, JSON.stringify(arch.position));
    await settle(page);
    check('arch path arrives in the contact room', EXPECTED_CAMERA['/contact']((await info(page)).position));
    await page.click('.world-button');
    await sleep(430);
    const portal = await info(page);
    await page.screenshot({ path: path.join(out, 'transition-portal.png') });
    check('World opens through a growing circle', portal.portal > 0.05 && portal.portal < 0.95, portal.portal.toFixed(2));
    await settle(page);
    check('portal completes', (await info(page)).portal === 1);
    await page.goBack();
    await settle(page, 1500);
    check('Back returns to contact', pathOf(page) === '/contact' && EXPECTED_CAMERA['/contact']((await info(page)).position));
    await page.goBack();
    await settle(page, 1500);
    check('Back again returns home', pathOf(page) === '/' && Math.abs((await info(page)).position[0]) < 1.4);
    await page.goForward();
    await settle(page, 1500);
    check('Forward works', pathOf(page) === '/contact');

    // Rapid navigation: five activations inside half a second.
    for (const selector of ['.header-nav a[href="/projects"]', '.header-nav a[href="/"]', '.world-button', '.header-nav a[href="/contact"]', '.header-nav a[href="/projects"]']) {
      await page.click(selector);
      await sleep(90);
    }
    await settle(page, 1900);
    const rapid = await info(page);
    check('rapid navigation settles on the last page', pathOf(page) === '/projects' && rapid.view === 'projects' && rapid.portal === 0 && EXPECTED_CAMERA['/projects'](rapid.position), JSON.stringify(rapid.position));
    for (let i = 0; i < 4; i++) {
      await page.goBack();
      await sleep(70);
    }
    await settle(page, 1900);
    const backed = await info(page);
    const where = pathOf(page);
    const wanted = where === '/' ? 'home' : where.slice(1);
    check('rapid Back settles camera and page together', backed.view === wanted, `${where} / ${backed.view}`);
    await close();
  }

  /* ---------- Menu ---------- */
  {
    const { page, close } = await open('/contact');
    await page.focus('.menu-toggle');
    await page.keyboard.press('Enter');
    await sleep(900);
    await page.screenshot({ path: path.join(out, 'desktop-menu.png') });
    const menu = await page.evaluate(() => ({
      dialog: document.querySelector('.menu').getAttribute('role'),
      label: document.querySelector('.menu-toggle').getAttribute('aria-label'),
      links: [...document.querySelectorAll('.menu-links a')].map((a) => a.textContent),
      active: getComputedStyle(document.querySelector('.menu-links a[aria-current]')).textDecorationLine,
      inert: document.querySelector('.layer').inert,
    }));
    check('menu is a dialog with four numbered links', menu.dialog === 'dialog' && menu.links.length === 4, menu.links.join(' '));
    check('active destination is underlined, button becomes close', menu.active.includes('underline') && menu.label === 'Close menu');
    let inside = true;
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press(i > 9 ? 'Tab' : 'Tab');
      inside &&= await page.evaluate(() => Boolean(document.activeElement?.closest('.menu')));
    }
    for (let i = 0; i < 6; i++) {
      await page.keyboard.down('Shift');
      await page.keyboard.press('Tab');
      await page.keyboard.up('Shift');
      inside &&= await page.evaluate(() => Boolean(document.activeElement?.closest('.menu')));
    }
    check('focus stays inside the open menu', inside && menu.inert);
    await page.keyboard.press('Escape');
    await sleep(700);
    check('Escape closes and restores focus to the opener', await page.evaluate(() => !document.querySelector('.menu[data-open]') && document.activeElement?.classList.contains('menu-toggle')));
    await page.click('.menu-toggle');
    await sleep(800);
    await page.click('.menu-links a[href="/world"]');
    await settle(page);
    check('menu link navigates and closes the menu', pathOf(page) === '/world' && !(await page.$('.menu[data-open]')));
    await close();
  }
  {
    const { page, close } = await open('/', { viewport: PHONE });
    const layout = await page.evaluate(() => {
      const brand = document.querySelector('.header-brand').getBoundingClientRect();
      const lines = [...document.querySelector('.hero-title').children].map((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
      return {
        offset: Math.abs(brand.left + brand.width / 2 - window.innerWidth / 2),
        nav: getComputedStyle(document.querySelector('.header-nav')).display,
        lines,
        controls: [...document.querySelectorAll('.sound,.world-button,.year,.menu-toggle')].every((el) => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight && r.top >= 0;
        }),
      };
    });
    check('phone: wordmark centred, desktop nav moved to menu', layout.offset < 2 && layout.nav === 'none', `offset ${layout.offset.toFixed(1)}`);
    check('phone: headline reads in two lines', layout.lines.every((n) => n === 1), layout.lines.join('+'));
    check('phone: controls stay on screen', layout.controls);
    await page.tap('.menu-toggle');
    await sleep(900);
    await page.screenshot({ path: path.join(out, 'phone-menu.png') });
    await close();
  }

  /* ---------- Projects: counts, filters, loop, links and restore ---------- */
  {
    const { page, close } = await open('/projects');
    const counts = await page.$$eval('.filters button', (b) => b.map((x) => x.textContent));
    check('filters show computed counts', JSON.stringify(counts) === JSON.stringify(['All3', 'Backend2', 'Industrial Engineering1', 'Web1']), counts.join(' | '));
    const list = await page.evaluate(() => {
      const tiles = [...document.querySelectorAll('.tile')];
      return {
        focusable: tiles.filter((t) => t.tabIndex === 0).map((t) => t.dataset.slug),
        hidden: tiles.filter((t) => t.tabIndex !== 0).every((t) => t.closest('[aria-hidden="true"]')),
        total: tiles.length,
      };
    });
    check('loop keeps one accessible link per project', list.focusable.join() === 'tideline,cadence,frontdoor' && list.hidden, `${list.total} visual tiles`);

    const inView = await page.evaluate(() =>
      [...document.querySelectorAll('.depth-row')]
        .filter((row) => Number(row.style.opacity) > 0.35)
        .flatMap((row) => [...row.querySelectorAll('.tile')].map((tile) => tile.dataset.slug)),
    );
    check('no project repeats among the rows in view', inView.length === 3 && new Set(inView).size === 3, inView.join());

    const order = [];
    for (let i = 0; i < 20 && order.length < 3; i++) {
      await page.keyboard.press('Tab');
      const slug = await page.evaluate(() => document.activeElement?.dataset?.slug);
      if (slug && !order.includes(slug)) order.push(slug);
    }
    await sleep(900);
    const visible = await page.evaluate(() => {
      const r = document.activeElement.getBoundingClientRect();
      const row = document.activeElement.closest('.depth-row');
      return { top: r.top, bottom: r.bottom, opacity: Number(row.style.opacity) };
    });
    check('Tab reaches all three projects in order', order.join() === 'tideline,cadence,frontdoor', order.join());
    check('keyboard focus brings its row forward', visible.opacity > 0.95 && visible.top > 150 && visible.bottom < 900, JSON.stringify(visible));
    await page.screenshot({ path: path.join(out, 'desktop-projects-focus.png') });
    await page.keyboard.press('Enter');
    await sleep(1600);
    check('Enter opens the focused project', pathOf(page) === '/projects/frontdoor');

    await page.click('.case-next a');
    await sleep(1600);
    check('next-project link opens the named project', pathOf(page) === '/projects/tideline' && (await heading(page)) === 'Tideline');
    check('case study starts at the top', (await page.evaluate(() => window.scrollY)) === 0);
    check('no live-project link when none is supplied', !(await page.$('a[target="_blank"]:not(.menu a)')));
    await page.click('.crumb a');
    await settle(page);
    check('breadcrumb returns to projects', pathOf(page) === '/projects');

    const backend = (await page.$$('.filters button'))[1];
    await backend.click();
    await sleep(700);
    const filtered = await page.evaluate(() => ({
      active: document.querySelector('.filters [aria-pressed="true"]').textContent,
      slugs: [...document.querySelectorAll('.tile')].map((t) => t.dataset.slug),
    }));
    check('Backend filter updates the pill and the projects', filtered.active === 'Backend2' && filtered.slugs.join() === 'tideline,frontdoor', filtered.slugs.join());
    const thumb = await page.evaluate(() => {
      const active = document.querySelector('.filters button[aria-pressed="true"]');
      const pill = document.querySelector('.filter-thumb');
      return Math.abs(pill.getBoundingClientRect().left - active.getBoundingClientRect().left);
    });
    check('the filter thumb slides under the active filter', thumb < 2, `${thumb.toFixed(1)}px off`);
    await page.screenshot({ path: path.join(out, 'desktop-projects-filtered.png') });
    await page.click('.tile[data-slug="frontdoor"]');
    await sleep(120);
    check('opening a project grows its cover into the page', await page.evaluate(() => document.documentElement.hasAttribute('data-vt')));
    await sleep(1100);
    check('the morph lands on the case study with its cover named', await page.evaluate(() => getComputedStyle(document.querySelector('.case-cover img')).viewTransitionName === 'project-cover' && !document.documentElement.hasAttribute('data-vt')));
    await page.goBack();
    await settle(page);
    check('Back restores the filter', (await page.$eval('.filters [aria-pressed="true"]', (b) => b.textContent)) === 'Backend2');

    await (await page.$$('.filters button'))[0].click();
    await sleep(700);
    await page.mouse.move(700, 600);
    for (let i = 0; i < 5; i++) {
      await page.mouse.wheel({ deltaY: 220 });
      await sleep(70);
    }
    await sleep(1400);
    const scrolled = Number(await page.$eval('.depth', (d) => d.dataset.position));
    check('wheel moves rows along the depth axis', scrolled >= 1.5, scrolled.toFixed(2));
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('PageDown');
      await sleep(80);
    }
    await sleep(1500);
    const looped = await page.evaluate(() => ({
      position: Number(document.querySelector('.depth').dataset.position),
      focal: [...document.querySelectorAll('.depth-row[data-focal="true"] .tile')].map((t) => t.dataset.slug),
    }));
    check('the loop recycles without running out', looped.position > 8 && looped.focal.length >= 1, `${looped.position} ${looped.focal.join()}`);
    await page.screenshot({ path: path.join(out, 'desktop-projects-looped.png') });
    const kept = looped.position;
    await page.click('.depth-row[data-focal="true"] .tile');
    await sleep(900);
    await page.goBack();
    await settle(page);
    const restored = Number(await page.$eval('.depth', (d) => d.dataset.position));
    check('returning restores the gallery position', Math.abs(restored - kept) < 0.05, `${kept} -> ${restored}`);
    await close();
  }

  /* ---------- Phone: filter pill, touch scrolling ---------- */
  {
    const { page, close } = await open('/projects', { viewport: PHONE });
    check('phone: single expandable Filter pill', !(await page.$('.filters')) && Boolean(await page.$('.filter-mobile .pill')));
    await touchDrag(page, [195, 620], [195, 250]);
    await sleep(1400);
    const position = Number(await page.$eval('.depth', (d) => d.dataset.position));
    check('phone: touch drag scrolls the gallery without opening a project', position >= 1 && pathOf(page) === '/projects', position.toFixed(2));
    await page.tap('.filter-mobile .pill');
    await sleep(500);
    await page.screenshot({ path: path.join(out, 'phone-filter.png') });
    const options = await page.$$('.filter-sheet button');
    check('phone: filter expands with every option', options.length === 4);
    await options[3].tap();
    await sleep(700);
    const web = await page.evaluate(() => ({ pill: document.querySelector('.filter-mobile .pill').textContent, slugs: [...document.querySelectorAll('.tile')].map((t) => t.dataset.slug), width: document.querySelector('.tile').getBoundingClientRect().width }));
    check('phone: choosing Web filters to one project per row', web.slugs.join() === 'frontdoor' && web.pill.includes('Web') && web.width > 320, `${web.pill.trim()} ${web.width.toFixed(0)}px`);
    await page.tap('.tile');
    await sleep(900);
    check('phone: tapping a project opens it', pathOf(page) === '/projects/frontdoor');
    await close();
  }

  /* ---------- Interactive studies ---------- */
  {
    const { page, close } = await open('/projects/tideline');
    const set = (index, value) =>
      page.evaluate(
        ([i, v]) => {
          const input = document.querySelectorAll('.demo input[type="range"]')[i];
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, v);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        },
        [index, value],
      );
    await set(0, '30');
    await set(1, '1');
    await sleep(2600);
    const queue = await page.$$eval('.readouts dd', (d) => d.map((x) => x.textContent));
    check('queue demo fills and refuses overflow', queue[0] === '40' && Number(queue[3]) > 0, queue.join(' / '));
    await page.$eval('.demo', (d) => d.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: path.join(out, 'demo-queue.png') });
    await close();
  }
  {
    const { page, close } = await open('/projects/cadence');
    const read = () => page.$$eval('.readouts dd', (d) => d.map((x) => x.textContent));
    const three = await read();
    await page.evaluate(() => document.querySelectorAll('.demo label.chip')[3].click());
    await sleep(700);
    const five = await read();
    check('line balance demo recalculates', three[0] !== five[0] && (await page.$$('.stations li')).length === 5, `${three[0]} -> ${five[0]}`);
    await page.$eval('.demo', (d) => d.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: path.join(out, 'demo-balance.png') });
    await close();
  }
  {
    const { page, close } = await open('/projects/frontdoor');
    const send = async () => {
      await page.click('.demo button[type="submit"]');
      await sleep(150);
      return page.$eval('.demo-wire pre[data-status]', (p) => p.dataset.status);
    };
    const missing = await send();
    await page.type('.demo input[type="text"]', 'Test visitor');
    const created = await send();
    const again = await send();
    check('booking demo returns 422, 201 and 409', missing === '422' && created === '201' && again === '409', [missing, created, again].join(' '));
    await page.$eval('.demo', (d) => d.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: path.join(out, 'demo-booking.png') });
    await close();
  }

  /* ---------- World: touch drag, inertia, tap, wrap, list ---------- */
  {
    const { page, close } = await open('/world', { viewport: PHONE });
    const at = () => page.$eval('.field', (f) => [Number(f.dataset.x), Number(f.dataset.y)]);
    const start = await at();
    await touchDrag(page, [300, 600], [80, 320], 10, 12);
    const released = await at();
    await sleep(450);
    const coasting = await at();
    check('phone: touch drags in two dimensions', released[0] < start[0] - 150 && released[1] < start[1] - 180, `${start} -> ${released}`);
    check('phone: movement carries on with inertia', coasting[0] < released[0] - 5, `${released} -> ${coasting}`);
    check('phone: a drag does not open a piece', !(await page.$('.piece-detail')));
    for (let i = 0; i < 7; i++) await touchDrag(page, [340, 640], [40, 300], 5, 10);
    await sleep(2200);
    const covered = await page.$$eval('.piece-card', (cards) =>
      cards.filter((c) => {
        const r = c.getBoundingClientRect();
        return r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight;
      }).length,
    );
    check('the field wraps: pieces remain after long travel', covered >= 3, `${covered} on screen at ${await at()}`);
    await page.screenshot({ path: path.join(out, 'phone-world-travelled.png') });
    const target = await page.evaluate(() => {
      for (const card of document.querySelectorAll('.piece-card')) {
        const r = card.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        if (x > 40 && x < 350 && y > 200 && y < 650) return [x, y];
      }
    });
    await page.touchscreen.tap(target[0], target[1]);
    await sleep(800);
    const detail = await page.evaluate(() => ({
      title: document.querySelector('#piece-title')?.textContent,
      medium: document.querySelector('.piece-words .piece-medium')?.textContent,
      note: document.querySelector('.world-note')?.textContent,
      focus: document.activeElement?.className,
    }));
    check('phone: a tap reveals title, medium and detail', detail.title && detail.medium, `${detail.title} / ${detail.medium}`);
    check('experiments are labelled as placeholders', /placeholder/i.test(detail.note) && /placeholder/i.test(detail.medium), detail.note);
    await page.screenshot({ path: path.join(out, 'phone-world-detail.png') });
    await page.keyboard.press('Escape');
    await sleep(400);
    check('Escape closes the piece', !(await page.$('.piece-detail')));
    await close();
  }
  {
    const { page, close } = await open('/world');
    await page.mouse.move(900, 600);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) {
      await page.mouse.move(900 - i * 70, 600 - i * 30);
      await sleep(16);
    }
    const echo = await page.$eval('.field', (f) => Number(f.style.getPropertyValue('--echo')));
    await page.screenshot({ path: path.join(out, 'desktop-world-echo.png') });
    await page.mouse.up();
    check('fast movement leaves a trailing echo', echo > 0.1, echo.toFixed(2));
    check('mouse drag does not open a piece', !(await page.$('.piece-detail')));
    await sleep(2200);
    await page.focus('.world-toggle');
    await page.keyboard.press('Enter');
    await sleep(60);
    const moving = await page.evaluate(() => document.querySelectorAll('.world-item-media').length > 0 && document.getAnimations().filter((a) => a.effect?.target?.closest?.('.world-item')).length);
    check('switching to the list moves the pieces into place', moving >= 6, `${moving} animations`);
    await page.screenshot({ path: path.join(out, 'desktop-world-morph.png') });
    await sleep(1100);
    const listed = await page.$$eval('.world-list li', (li) => li.length);
    check('keyboard list view lists every piece', listed === 12, `${listed}`);
    await page.screenshot({ path: path.join(out, 'desktop-world-list.png') });
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await sleep(600);
    check('list item opens by keyboard with focus on close', await page.evaluate(() => document.activeElement?.classList.contains('piece-close')));
    await page.keyboard.press('Escape');
    await sleep(500);
    check('focus returns to the list item', await page.evaluate(() => Boolean(document.activeElement?.closest('.world-list'))));
    await page.click('.world-toggle');
    await sleep(60);
    const back = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.field')).length);
    check('switching back to drag moves the pieces out again', back >= 4, `${back} animations`);
    await sleep(1200);
    const drift = await page.$eval('.field', (f) => Number(f.dataset.x));
    await sleep(1000);
    check('the world drifts slowly on its own', Math.abs((await page.$eval('.field', (f) => Number(f.dataset.x))) - drift) > 3);
    await close();
  }

  /* ---------- Contact links ---------- */
  {
    const { page, close } = await open('/contact');
    const links = await page.$$eval('.contact a', (a) => a.map((x) => x.getAttribute('href')));
    const subjects = links.filter((l) => l.includes('?subject=')).map((l) => decodeURIComponent(l.split('=')[1]));
    check('two mail drafts with different subjects', subjects.length === 2 && subjects[0] !== subjects[1], subjects.join(' | '));
    const context = page.browserContext();
    await context.overridePermissions('http://localhost:4392', ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
    await page.click('.copy');
    await sleep(300);
    check('copy puts the email on the clipboard', (await page.evaluate(() => navigator.clipboard.readText())) === 'gooday3020@gmail.com' && Boolean(await page.$('.copy[data-copied]')));
    check('email and both phone numbers are links', links.includes('mailto:gooday3020@gmail.com') && links.includes('tel:+998905804742') && links.includes('tel:+998942144424'));
    await close();
  }

  /* ---------- Unknown address ---------- */
  {
    const { page, close } = await open('/nowhere');
    check('unknown address shows a way back', (await page.$$('.lost-actions a')).length === 2, await heading(page));
    await page.goto(BASE + '/projects/unknown', { waitUntil: 'networkidle0' });
    check('unknown project shows the not-found page', (await page.$$('.lost-actions a')).length === 2);
    await close();
  }

  /* ---------- Short screens, rotation and the pool ripple ---------- */
  {
    const { page, close } = await open('/projects', { viewport: { width: 844, height: 390 } });
    check('short landscape screens use the scrolling grid', (await page.$eval('.projects', (p) => p.dataset.layout)) === 'grid');
    await close();
  }
  {
    const { page, close } = await open('/', { viewport: { width: 390, height: 844 } });
    await page.setViewport({ width: 844, height: 390 });
    await sleep(900);
    await page.setViewport({ width: 1440, height: 900 });
    await sleep(900);
    const detail = await canvasDetail(page);
    const position = (await info(page)).position;
    check('resizing and rotating reframes a live scene', detail > 2.5 && Math.abs(position[0]) < 1.4, `deviation ${detail.toFixed(1)}`);
    // Pixel change in a patch of pool before and just after a press.
    const clip = { x: 220, y: 760, width: 360, height: 100 };
    const grab = () => page.screenshot({ encoding: 'base64', clip });
    const difference = (a, b) =>
      page.evaluate(
        async (first, second) => {
          const read = async (data) => {
            const image = new Image();
            image.src = `data:image/png;base64,${data}`;
            await image.decode();
            const canvas = new OffscreenCanvas(90, 25);
            const c = canvas.getContext('2d');
            c.drawImage(image, 0, 0, 90, 25);
            return c.getImageData(0, 0, 90, 25).data;
          };
          const [x, y] = [await read(first), await read(second)];
          let sum = 0;
          for (let i = 0; i < x.length; i += 4) sum += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]);
          return sum / (x.length / 2);
        },
        a,
        b,
      );
    const calmA = await grab();
    await sleep(300);
    const calmB = await grab();
    await page.mouse.move(400, 810);
    await page.mouse.down();
    await page.mouse.up();
    await sleep(300);
    const struck = await grab();
    const [idle, ripple] = [await difference(calmA, calmB), await difference(calmB, struck)];
    check('a pointer press disturbs the reflection locally', ripple > idle * 1.4, `idle ${idle.toFixed(2)}, ripple ${ripple.toFixed(2)}`);
    await close();
  }

  /* ---------- Background tabs ---------- */
  {
    const { page, close } = await open('/');
    const before = (await info(page)).frames;
    await sleep(500);
    check('scene renders while visible', (await info(page)).frames > before);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await sleep(150);
    const paused = (await info(page)).frames;
    await sleep(700);
    check('rendering pauses when the tab is hidden (simulated)', (await info(page)).frames === paused);
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await sleep(500);
    check('rendering resumes on return', (await info(page)).frames > paused);
    await close();
  }

  /* ---------- Reduced motion ---------- */
  {
    const { page, close } = await open('/', { reduced: true });
    const first = (await info(page)).frames;
    await page.mouse.move(600, 800);
    await page.mouse.move(900, 780, { steps: 8 });
    await sleep(900);
    check('reduced motion: water is still (no continuous rendering)', (await info(page)).frames === first, `${first} frames`);
    await page.screenshot({ path: path.join(out, 'reduced-home.png') });
    await page.click('.hero .pill');
    await sleep(350);
    const snap = await info(page);
    check('reduced motion: rooms change without camera travel', !snap.travelling && EXPECTED_CAMERA['/projects'](snap.position));
    await sleep(500);
    const grid = await page.evaluate(() => ({ layout: document.querySelector('.projects').dataset.layout, tiles: document.querySelectorAll('.tile').length, scrollable: document.documentElement.scrollHeight > window.innerHeight }));
    check('reduced motion: standard grid with natural scrolling', grid.layout === 'grid' && grid.tiles === 3 && grid.scrollable);
    await page.screenshot({ path: path.join(out, 'reduced-projects.png'), fullPage: true });
    await page.evaluate(() => window.scrollTo(0, 300));
    await sleep(300);
    const y = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => document.querySelector('.tile[data-slug="frontdoor"]').click());
    await sleep(600);
    await page.goBack();
    await sleep(700);
    check('reduced motion: Back restores scroll position', Math.abs((await page.evaluate(() => window.scrollY)) - y) < 3, `${y}`);
    await page.goto(BASE + '/world', { waitUntil: 'networkidle0' });
    await settle(page);
    check('reduced motion: World opens as a list', Boolean(await page.$('.world-list')));
    await close();
  }

  /* ---------- No WebGL ---------- */
  const flat = await launch(['--disable-webgl', '--disable-3d-apis']);
  try {
    for (const [label, viewport] of [
      ['desktop', DESKTOP],
      ['phone', PHONE],
    ]) {
      for (const route of ['/', '/projects', '/world', '/contact']) {
        const { page, close } = await open(route, { viewport, on: flat });
        await sleep(600);
        const state = await page.evaluate(() => {
          const still = document.querySelector('.still[data-active] img');
          return {
            status: document.querySelector('.scene').dataset.status,
            still: still?.naturalWidth > 0 ? still.currentSrc.split('/').pop() : null,
            layout: document.querySelector('.projects')?.dataset.layout,
          };
        });
        const ok = state.status === 'unavailable' && state.still && (route !== '/projects' || state.layout === 'grid');
        check(`no WebGL ${label} ${route}: layered still stands in`, ok, `${state.still}${state.layout ? ', ' + state.layout : ''}`);
        await page.screenshot({ path: path.join(out, `fallback-${label}-${route === '/' ? 'home' : route.slice(1)}.png`) });
        await close();
      }
    }
    {
      const room = await open('/contact', { on: flat });
      check('no WebGL: the drifting water copy is kept off the contact room', !(await room.page.$('.still-water')));
      await room.close();
      const study = await open('/projects/tideline', { on: flat });
      const scrim = await study.page.$eval('.corners', (c) => getComputedStyle(c, '::before').content);
      check('case studies carry no bottom scrim over their images', scrim === 'none' || scrim === 'normal', scrim);
      await study.close();
    }
    const { page, close } = await open('/', { on: flat });
    for (const [selector, expected] of [
      ['.hero .pill', '/projects'],
      ['.tile', '/projects/tideline'],
      ['.crumb a', '/projects'],
      ['.header-nav a[href="/contact"]', '/contact'],
      ['.world-button', '/world'],
      ['.header-nav a[href="/"]', '/'],
    ]) {
      await page.click(selector);
      await sleep(1600);
      check(`no WebGL: ${selector} leads to ${expected}`, pathOf(page) === expected, pathOf(page));
    }
    await close();
  } finally {
    await flat.close();
  }

  /* ---------- Console and network ---------- */
  const unique = [...new Set(problems)];
  // The browser itself reports that WebGL is blocked in the fallback run.
  const real = unique.filter((p) => !/WebGL context could not be created|Error creating WebGL context/i.test(p));
  check('no page errors, failed requests or three/React warnings', real.length === 0, real.slice(0, 8).join(' || '));
} catch (error) {
  check('check run completed', false, error.stack);
} finally {
  await browser.close();
  server.close();
  const failed = results.filter((r) => !r.passed);
  await writeFile(path.join(out, 'report.json'), JSON.stringify(results, null, 2));
  console.log(`\n${results.length - failed.length} of ${results.length} checks passed.`);
  process.exitCode = failed.length ? 1 : 0;
}
