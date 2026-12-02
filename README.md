# Muhammadziyo Hakimov, portfolio

A walk-through portfolio: a sunlit courtyard, a gallery under its reflecting pool, a quiet
room through the arch, and a dark globe room for sketches. React, TypeScript and Three.js.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm start          # type-check, build, then serve at http://localhost:4173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Rebuilds on every save and serves at http://localhost:5173 (reload the page yourself) |
| `npm run build` | Type-check and production build into `dist/` |
| `npm run preview` | Serve the built `dist/` at http://localhost:4173 |
| `npm run art` | Re-render the artwork and loading stills (needs Chrome or Edge) |
| `npm run qa` | Browser checks against the build (needs Chrome or Edge) |

To use another port: `PORT=8080 npm run preview` (PowerShell: `$env:PORT=8080; npm run preview`).
If your browser is installed somewhere unusual, set `CHROME_PATH`.

The site uses esbuild rather than Vite because this folder's name contains `#`, which
breaks Vite's development server.

## Change the content

**Everything replaceable is in [`src/content.ts`](src/content.ts):** name, introduction,
headline, contacts, social links, projects and experiments.

- **A real project:** edit one of the entries in `projects` (or add another). Put images in
  `public/art/`. Fill in `role`, `year`, `outcome` and `liveUrl` when they are true; each
  appears only when present. Remove the "Concept study" wording from `descriptor`,
  `status` and `overview`.
- **Demos:** `demo.id` picks one of the three built-in studies (`queue`, `line-balance`,
  `booking`). A project without a demo needs a small change in `src/pages/CaseStudy.tsx`.
- **Filters** and their counts come from each project's `disciplines`. A new discipline
  name also goes in the `Discipline` type at the top of the file.
- **Experiments:** edit `experiments`. Any image works; set its real `width` and `height`.
- **Social links:** add `{ label, href }` to `contact.socials`.

Also update the name and description in `index.html`, which search engines read, and
re-run `npm run build`. After changing the 3D rooms, run `npm run art` to refresh the
stills shown while the scene loads.

## Publish it

Upload the contents of `dist/` to any static host **at the root of a domain**. Routes such
as `/projects/tideline` need the host to answer with `index.html`:

- Netlify, Cloudflare Pages: add a `_redirects` file with `/* /index.html 200`.
- Vercel: add a rewrite from `/(.*)` to `/index.html`.
- Hosts without rewrites (GitHub Pages): the included `404.html` covers deep links.

## How it is put together

```
src/content.ts        all replaceable content
src/pages/            one file per route (all text, links and controls are HTML)
src/components/       header, menu, entrance, depth gallery, drag field
src/demos/            the three interactive concept studies
src/scene/            the Three.js rooms, water, camera paths and compositing
src/audio/ambient.ts  the ambient loop, synthesised in the browser
src/art/              sketch drawings and motion tests
scripts/              build, server, art renderer, browser checks
public/art, stills/   generated images
```

- One WebGL canvas lives for the whole visit; each route is a camera position.
- Without WebGL, layered stills replace the canvas and projects use a standard grid.
  Add `?fallback` to any address to preview this.
- With reduced motion: still water, short fades, natural scrolling, World as a list.
- Rendering and sound pause in background tabs.

## Credits

- Scene geometry, artwork, sketches, wordmark, emblem and audio were made for this project.
- Typefaces: Instrument Sans and Instrument Serif, SIL Open Font License, via Fontsource.
- Layout and navigation take their direction from [Unseen Studio](https://unseen.co/);
  none of its assets or code are used.
