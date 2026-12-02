# Build plan

## Decisions

| Area | Decision |
| --- | --- |
| Headline | "Quiet systems," (Instrument Serif Italic) / "steady flow" (Instrument Sans) |
| Mark | "m" and "h" drawn as courtyard arches above a waterline, with a small opal dot |
| Sculpture | An opalescent half-twist ring (a conveyor-belt loop), offset right |
| Scene | One persistent WebGL canvas mounted at the app root; routes set camera poses |
| Navigation | Dive under water to Projects, curved path through the left arch to Contact, circular portal to World |
| HTML layer | All text, links, filters, project tiles, menu and focus management are DOM |
| Assets | Procedural geometry, scripted renders and SVG sketches, synthesized audio, OFL fonts |
| Projects | Tideline (Backend), Cadence (Industrial Engineering), Frontdoor (Web, Backend), all concept studies with working demos |
| Honesty | No invented outcomes, years, roles, links, photographs or clients |

## Order of work

1. Project setup, content file, router, shell, all HTML layers.
2. Courtyard scene: plaster, openings, steps, sculpture, water, petals.
3. Camera transitions and the portal.
4. Projects depth loop, filters, case studies, demos.
5. World drag field and list view.
6. Contact room.
7. Rendered art, loading stills, no-WebGL fallback, reduced motion.
8. Production build, browser checks at 1440 x 900 and 390 x 844, design review, fixes.

## Palette

| Token | Value | Use |
| --- | --- | --- |
| blush | `#EFDBD5` | entrance and warm ground |
| plaster | `#DEB9B0` | courtyard walls |
| lilac | `#BDB5D1` | water and sky |
| paper | `#F5EFEA` | menu and case studies |
| mist | `#EAE8EB` | gallery fog |
| ink | `#27222B` | text |
| night | `#0D0C11` | world room |
