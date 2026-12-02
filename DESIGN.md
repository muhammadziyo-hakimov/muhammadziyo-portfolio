---
name: "Muhammadziyo Hakimov Portfolio"
description: "A walk-through portfolio at night: night-blue plaster, indigo water under a moon, amber lamplight, moon-white pills, italic serif over a plain sans."
colors:
  night: "#060914"
  deep: "#0a1024"
  gallery-mist: "#0c1431"
  navy: "#111a38"
  navy-2: "#1a2650"
  navy-3: "#283770"
  text: "#edf0fa"
  text-soft: "#a8b2d4"
  line: "rgb(190 204 255 / 0.2)"
  line-strong: "rgb(220 228 255 / 0.42)"
  moon: "#f3f0e8"
  amber: "#f4bb73"
  sky: "#93a8ff"
  print-paper: "#efebe2"
  print-ink: "#1c2240"
typography:
  display:
    fontFamily: "'Instrument Serif', 'Times New Roman', serif"
    fontSize: "clamp(84px, 15vw, 200px)"
    fontWeight: 400
    lineHeight: 0.82
    letterSpacing: "-0.02em"
  hero:
    fontFamily: "'Instrument Serif', 'Times New Roman', serif"
    fontSize: "clamp(46px, min(6.4vw, 11.4svh), 96px)"
    fontWeight: 400
    lineHeight: 0.93
  menu:
    fontFamily: "'Instrument Serif', 'Times New Roman', serif"
    fontSize: "clamp(52px, min(9vw, 13.5vh), 96px)"
    fontWeight: 400
    lineHeight: 1.1
  headline:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "clamp(34px, 4.4vw, 60px)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  section:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "clamp(28px, 3.2vw, 42px)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 550
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  lead:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "clamp(20px, 1.8vw, 25px)"
    fontWeight: 400
    lineHeight: 1.45
  body:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  nav:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
  control:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1
  caption:
    fontFamily: "'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
rounded:
  none: "0px"
  field: "10px"
  tray: "24px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  edge: "27px"
  edge-narrow: "18px"
  gutter: "clamp(32px, 2.8vw, 40px)"
  section: "clamp(80px, 11vw, 150px)"
components:
  button-primary:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.deep}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "10px 23px 11px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.deep}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "10px 23px 11px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.deep}"
  nav-link:
    textColor: "{colors.text}"
    typography: "{typography.nav}"
    padding: "0 9px"
    height: "40px"
  menu-toggle:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.deep}"
    rounded: "{rounded.pill}"
    size: "40px"
  menu-toggle-open:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.deep}"
  sound-button:
    backgroundColor: "{colors.navy-2}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    size: "42px"
  sound-button-on:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.deep}"
  world-button:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.deep}"
    rounded: "{rounded.pill}"
    size: "42px"
  world-button-current:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.deep}"
  filter-tray:
    backgroundColor: "{colors.navy}"
    rounded: "{rounded.tray}"
    padding: "4px"
  filter-option:
    textColor: "{colors.text-soft}"
    rounded: "{rounded.pill}"
    padding: "7px 14px 6px"
    height: "32px"
  filter-option-selected:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.deep}"
  choice-chip:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: "0 17px"
    height: "40px"
  choice-chip-selected:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.deep}"
  text-field:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "0 14px"
    height: "44px"
  cursor-label:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.deep}"
    rounded: "{rounded.pill}"
    size: "76px"
  project-tile:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.text}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
  piece-sheet:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
  photo-print:
    backgroundColor: "{colors.print-paper}"
    textColor: "{colors.print-ink}"
    rounded: "{rounded.none}"
    padding: "10px 10px 0"
---

# Design System: Muhammadziyo Hakimov Portfolio

## Overview

**Creative North Star: "The Walk-Through Courtyard at Night"**

The portfolio is a place to walk through after dark: a moonlit courtyard with a pool, a gallery under that pool, a lamp-lit room beyond the left arch, and a starry globe room for sketches. One fixed 3D scene holds these places behind every page. Moving between routes moves the camera through the arch, dives it through the water, or opens a circular portal. Nothing on the site changes state without moving there.

The material world is night-blue plaster with visible grain, indigo water that reflects a full moon, a twinkling sky, amber lamplight with drifting fireflies, and opalescent pearl forms (the half-twist ring, the spheres) that glow faintly on their own. The interface over it is spare: moon-white pills and circles, pale blue-white text, amber answering every hover, and Instrument Serif Italic over Instrument Sans. Words sit directly in the room with a soft dark glow behind them, and the room does the decorating.

The mark is "mh" drawn as two arches standing over a waterline, with one drop above. The concept-study covers keep their own daylight colour rooms inside the artwork; the night belongs to the site around them.

**Key Characteristics:**
- One continuous night place behind every page, with a still image of each room underneath the live canvas.
- Deep navy grounds, pale blue-white text, moon-white controls, amber lamplight as the single warm accent.
- Italic serif for the expressive line, plain sans for everything that works.
- Buttons and controls are pills and circles; pictures and surfaces have square corners.
- Interface chrome sits in the corners and leaves the middle to the room.
- Every change of state moves: camera travel, a portal, a morph, a fly-between, a fade from soft focus.

### Raster Provenance

All 26 shipping rasters are WebP files rendered by this project's own code and re-rendered for the night restyle. None are generated by an image model and none are third-party. Each carries a `<file>.webp.json` origin note beside it. Regenerate with `npm run art` (`scripts/render-art.mjs`; `--art`, `--stills` and `--only=<name>` narrow the run).

| Files | Count | Source |
|---|---|---|
| `public/art/{tideline,cadence,frontdoor}-{cover,detail}.webp` (covers 1600x1000, details 1600x900) | 6 | `photograph()` jobs in `scripts/art/main.tsx`: Three.js renders using the materials, shapes, textures and water from `src/scene` |
| `public/art/xp-{courtyard,arch,arcade,ring,gate}.webp` | 5 | `photograph()` jobs in `scripts/art/main.tsx`, using the site's own scene modules |
| `public/art/xp-{queue-sketch,process-chart,balance-sketch,state-sketch}.webp` | 4 | `drawing()` in `scripts/art/main.tsx`, rasterising `src/art/sketches.tsx` |
| `public/art/xp-{ripples,conveyor,orbit}.webp` | 3 | `frame()` in `scripts/art/main.tsx`, one frame each from `src/art/motion.ts` |
| `public/stills/{home,projects,contact,world}-{wide,tall}.webp` (wide 1600x1000, tall 720x1560 at 2x density) | 8 | Screenshots of the live scene at `?capture` with the interface hidden, taken by `scripts/render-art.mjs` |

`public/favicon.svg` and the entrance emblem are hand-written vector art, not rasters.

## Colors

A ladder of night blues under pale blue-white text, with moon-white for controls and one amber lamplight that answers the visitor.

### Primary
- **Lamplight Amber** (`amber`): The single warm accent. Hover and current-state fills (pills, globe button on the sketch room, open menu toggle, close button), the focus ring, text selection, hover underlines, menu and process numerals, live values and range accents in demos, the active line on the depth rail.

### Secondary
- **Moon White** (`moon`): Resting controls. Primary pills, the menu toggle, globe button, sound button when on, the filter thumb, selected chips, the cursor label, the skip link.

### Tertiary
- **Starlight Blue** (`sky`): A cool counter-accent used sparingly: the medium line of a sketch in list view and the start of the case-study progress bar (sky into amber).

### Neutral
- **Night** (`night`): The deepest ground: the sketch room, the code pane, the bottom of the entrance gradient.
- **Deep Navy** (`deep`): The page ground. Home, contact and case study; text on moon and amber fills; text fields.
- **Gallery Mist** (`gallery-mist`): The projects room ground and the fog that swallows distant gallery tiles (also the scene's fog colour).
- **Panel Navy** (`navy`): Raised panels: the filter tray (at 0.86 opacity), the filter sheet, picture placeholders, demo frames, the piece detail sheet.
- **Control Navy** (`navy-2`): The sound button at rest.
- **Scroll Navy** (`navy-3`): The scrollbar thumb.
- **Moonlit Text** (`text`): All primary text and icons on the dark.
- **Soft Text** (`text-soft`): Descriptors, captions, secondary paragraphs, filter labels at rest, the year.
- **Hairline** (`line`) and **Strong Hairline** (`line-strong`): Dividers, tile underlines, inset outlines on trays, sheets and controls; the strong line for case-study rules, chips and fields.
- **Print Paper** (`print-paper`) and **Print Ink** (`print-ink`): The border and caption of a photo-print piece in the sketch room, the only light surface on the site.

### Scene Materials and Light
These paint and light the 3D rooms. They are lit, grained, fogged and graded at render time, so screen pixels differ from the source values. They are not interface colours.
- **Plaster:** courtyard walls #4a5893 with paler steps and plinths #7282bd; contact room #48568f and #7080bb; gallery stone #3c4b8c, vault #2f3c7a, floor #1b2555. Wet plaster darkens toward a blue-violet tint near the waterline with a damp line where it meets the pool.
- **Water:** indigo #22306a over a bed of #0f173c, with an underwater mist of #17214c in the compositor.
- **Sky:** horizon #34437f, low #18214f, zenith #060a22, cloud #2a3570, with twinkling stars and a moon disc and halo set into the left arch.
- **Contact room furniture:** an ember chair (#c97a4b), a brass cushion (#d1a35f) and pale metal (#cfc6b2).
- **Light:** a cool moonlight key (#d4deff, intensity 2.7) casting soft PCF shadows, a hemisphere fill from #3a4a8e above to #070a1c below (1.5), and warm point lamps (#ffb36b) in the courtyard and contact room. Below the water the fill turns bluer (#5b6fc4) and the key drops to 1.3.
- **Particles:** fireflies #ffc27a in the open rooms, cool motes #9fb8ff and flecks in the gallery, a faint line globe #a7b8ff in the sketch room.
- **Opal:** a thin-film shader whose colour slides with the viewing angle, mixed toward a navy room reflection, plus a small self-glow so the pearl shines at night.

A final compositor pass adds a slight lens fringe, a navy haze, a waterline wobble, a 0.26 vignette and frame-varying grain (0.035).

### Named Rules
**The Lamplight Answers Rule.** Controls rest in moon white. Amber appears only in answer to the visitor (hover, press, focus, the current place, an open menu, a copied address, a live value). Selection stays moon white.

**The Ladder Of Night Rule.** Grounds step through the navy ladder only: night for the sketch room, deep for pages, gallery mist for projects, navy for anything raised. No grey, no black, no light ground except the photo print.

**The Daylight Stays In The Frame Rule.** The concept studies keep their own colour rooms (teal with coral, ochre with indigo and brick, dusk violet with warm light) inside their covers. Those colours never leave the artwork.

## Typography

**Display Font:** Instrument Serif, regular weight, mostly italic (with Times New Roman, serif)
**Body Font:** Instrument Sans Variable (with system-ui, sans-serif)

Both families are self-hosted through Fontsource. Font synthesis is off.

**Character:** A tall, calligraphic serif carries the one expressive phrase; a plain, tightly tracked sans carries navigation, reading and controls.

### Hierarchy
- **Display** (serif italic, 400, up to 200px, 0.82, -0.02em): The case-study name laid over its full-screen cover, and the "Next project" name (up to 168px). "Write to me" on contact runs 64-96px at 0.82.
- **Hero** (serif italic over sans, 400, fluid to 96px, 0.93): The home headline. The serif line is 1.1em at 0.88; the sans line follows at -0.04em.
- **Menu** (serif upright, 400, fluid to 96px, 1.1): Full-screen menu links. Hover turns a link italic and amber and slides it 12px. The current page switches to the sans at -0.04em with a 2px amber underline.
- **Headline** (sans, 400, fluid, 1.05, -0.035em): "Selected Projects".
- **Section** (sans, 400, fluid to 42px, 1.1, -0.03em): Case-study section headings.
- **Title** (sans, 550, 17px, 1.3, -0.015em): Project names on tiles. Small headings run 18-19px at 550-600.
- **Lead** (sans, 400, fluid to 25px, 1.45, up to 58ch): The case-study overview.
- **Body** (sans, 400, 16px, 1.5): Default reading text; secondary paragraphs run 17-18px, capped between 44ch and 62ch.
- **Nav** (sans, 400, 17px): Header links with a drawn underline.
- **Control** (sans, 400, 15px, 1): Pill buttons. Filters and chips run 13.5-14px.
- **Caption** (sans, 400, 13.5px): Figure captions and notes.

The wordmark sets the given name in the sans (560, -0.035em) and the family name in the italic serif at 1.28em, all lowercase; the serif half turns amber on hover.

Smaller serif italic appears on the sketch room title, piece titles and print captions, process numerals (52px amber) and the next-project name. Numbers that change or line up use tabular figures. The request and reply pane in the booking demo uses a monospace stack.

### Named Rules
**The Italic Speaks, Sans Works Rule.** Instrument Serif is for names, invitations, large menu words, piece titles and numerals. Paragraphs, pill buttons, filters and form fields are Instrument Sans.

**The Single Serif Weight Rule.** The serif is set at 400 only; emphasis comes from size and italic.

## Layout

The window is a frame around a room. The scene is fixed and fills the large viewport; page content sits above it and the chrome is pinned to the edges.

- **Chrome:** An 80px header with the wordmark at left, three text links and a two-dot menu circle at right. Sound sits bottom left, the globe bottom centre, the year bottom right, all `edge` (27px) in, and 18px on narrow screens. Safe-area insets are added to every edge.
- **Home:** One centred group in a full-height grid: headline and one pill. In portrait the group moves up so the steps and ring stay in view.
- **Contact:** Two columns that meet in the middle, the invitation right-aligned against the ways to write; stacked and centred on narrow or portrait screens.
- **Projects:** A centred heading and filter over a two-column gallery, `min(76vw, 1120px)` wide. By default rows rise out of the mist along a depth axis and loop, with a quiet project rail at right on wide screens. A plain scrolling grid replaces this under reduced motion, without WebGL, on screens shorter than 560px, or when a filter leaves fewer than three projects.
- **Case study:** The cover fills the first screen (at least 560px) with the name and a meta row laid on it, then a body column of `min(1120px, 100% - 48px)` with `section` gaps, asymmetric two-column pairs that alternate, and a full-width "next project" doorway at the foot.
- **Sketch room:** A full-bleed draggable field, with a list view as an auto-filling grid of at least 280px columns.

Responsive changes: below 760px the header links disappear, the wordmark centres, the gallery becomes one column and filters collapse into a "Filter" pill with a drop sheet. Case layouts stack below 860px. Height and aspect-ratio queries handle portrait and short screens. Touch targets run 32px to 44px.

Where content scrolls under the header or corner controls, it fades into the page's night ground beneath them.

## Elevation & Depth

Depth belongs first to the room: perspective, soft moonlight shadows, contact shadows, fog, water reflections and camera travel. In the interface, pictures and raised panels float on the night with long, diffuse, dark drop shadows; words over the room carry a soft dark glow instead of a box. Controls separate by contrast (moon white on navy) or by a 1px inset hairline. The stills carry a vignette and grain to match the live render.

### Shadow Vocabulary
- **Picture float** (`box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.6)`): Project tile covers.
- **Piece float** (`box-shadow: 0 18px 44px rgb(0 0 0 / 0.5)`): Sketch-room pieces and list pictures (0.45); on hover it deepens to `0 28px 70px rgb(0 0 0 / 0.6)` with a 1px amber ring at 0.6.
- **Sheet lift** (`box-shadow: 0 40px 100px rgb(0 0 0 / 0.6), inset 0 0 0 1px var(--line)`): The piece detail sheet; the filter sheet uses `0 18px 50px rgb(0 0 0 / 0.5)` with the same inset hairline.
- **Paper drop** (`box-shadow: 0 40px 80px -30px rgb(0 0 0 / 0.7)`): Case-study sketches; demos use `0 40px 80px -40px rgb(0 0 0 / 0.6)` with an inset hairline.
- **Inset hairline** (`box-shadow: inset 0 0 0 1px var(--line)`): Trays, the sound button, the code pane, the copy button (strong line, amber on hover).
- **Word glow** (`text-shadow: 0 2px 30px rgb(4 8 22 / 0.6)`): Headlines and groups laid directly over the room; the large case and next-project names use `0 4px 40px rgb(4 8 22 / 0.5)`.

### Named Rules
**The Long Soft Shadow Rule.** Every shadow is a large, blurred, dark falloff straight down. Pictures float; nothing is stamped.

**The Fade Before Scrim Rule.** To separate chrome from scrolling content, fade into the night ground (header band, corner scrim) rather than adding a bar.

## Shapes

Two corner languages. Buttons, chips and boxed controls are pills or circles (999px or 50%). Links stay text; the default underline is 1px at 0.22em offset. Pictures, demo panels, list pictures and detail sheets are square. The exceptions are the filter tray and sheet (24px) and the demo text field and code pane (10px).

Dividers are single 1px hairlines. Outline pills use 1.5px. Icons are inline SVG drawn with a 1.2 to 1.5px stroke and square caps; the diagonal down-right arrow is the recurring "go" mark and nudges down-right on hover.

In the world, the recurring forms are the round-headed arch, the stepped plinth and stair, the sphere and the half-twist ring. Circles also drive the transitions: the entrance closes, the menu opens and the sketch room appears through a circular clip.

## Components

### Buttons
Moonlit at rest, lamplit on touch.
- **Shape:** Full pill, at least 44px tall, 12px between label and arrow.
- **Primary:** Moon white with deep navy text.
- **Outline:** Transparent with moonlit text and a 1.5px pale border at 0.55 opacity.
- **Hover:** On hover-capable devices amber fills the pill from below (0.5s), the border turns amber, the text turns deep navy and the arrow nudges 2px down-right. Pressing scales to 0.97.
- **Focus:** A 2px amber outline offset 3px everywhere.
- **Circles:** The menu toggle (40px), sound and globe buttons (42px) and close button (44px) scale up slightly on hover; the globe icon turns half a revolution, the close cross turns 90deg and fills amber.

### Chips
- **Filters:** A navy tray with an inset hairline holds pill options with a superscript count. A moon-white thumb slides under the selected option (transform and width, 0.55s ease-out); the selected label turns deep navy, others brighten on hover. On narrow screens a "Filter" pill drops a navy sheet whose options arrive in a 40ms stagger.
- **Demo choices:** 40px pills with a strong hairline; amber border on hover; selected or solid is moon white with navy text.

### Cards / Containers
- **Project tile:** A square-cornered 16:10 picture (4:3 narrow, 2:1 on short wide screens) with a picture float shadow, then name, descriptor and arrow over one hairline. No box. On hover the picture tilts toward the pointer while the image drifts the other way and zooms to 1.07, a moonlight sheen crosses it, an amber line draws along the hairline and the arrow turns amber. Distant rows fade into gallery mist.
- **Demo panel:** A square navy frame with an inset hairline, split into darker controls and a navy stage.
- **Photo print:** Print-paper border, tilted -2.2deg, with a print-ink italic serif caption.
- **Detail sheet:** Square navy sheet with an inset hairline over a dark veil, with a 44px moon-white round close button.

### Inputs / Fields
- **Text:** 44px, 10px corners, deep navy fill, strong hairline border, 16px text so phones do not zoom, amber caret; focus turns the border amber.
- **Range:** Native control with an amber accent.
- **Copy button:** A 32px translucent pill; "Copy" rolls up and an amber "Copied" rolls in for 2.2s.

### Navigation
- **Header:** Plain text links; a 1px underline draws in from the left on hover and for the current page, and leaves to the right.
- **Menu:** The two dots stretch into a cross and the toggle turns amber while a deep navy sheet, lit by a faint blue and amber glow, opens as a circle from the toggle (0.7s travel ease; closes in 0.55s). Four numbered links rise out of soft focus in a 60ms stagger. On wide screens a 4:5 preview of each room's still wipes up beside the link under the pointer or focus (clip 0.75s, settle 1.2s). Email and phones line the foot.
- **Corners:** A navy sound circle whose five bars dance only while sound is on (then moon white), a moon-white globe circle that opens the sketch room (amber when there), and the year.

### Cursor Label
With a fine mouse only, a 76px moon-white disc follows the pointer with easing over anything that opens or drags, reading "View", "Open", "Next" or "Drag". It scales up from 0.3 when it appears, hides on keys, route changes and leaving the window, and is absent for touch, keyboards and reduced motion.

### Entrance
A full night screen with a blue glow at its centre: the self-drawing arch emblem with a swaying reflection and a bobbing glowing drop, the name in uppercase sans, a two or three line introduction in soft text, one moon-white "Enter" pill that starts sound, and a small underlined uppercase "Enter without audio" link at the foot. It closes as a circle (0.8s).

### Home Hero
The headline is two lines, italic serif over sans, followed by one moon-white pill. The build brief also pins a small uppercase discipline line above this headline; it is part of this one composition and is not a type role in this system.

### The Room (signature)
A fixed canvas over matching stills. Camera moves take 1.15s on a power-2.2 ease-in-out and pass through the left arch or dive through the pool; the sketch room opens as a 0.95s circular portal from the globe with a pale rim of light. Stills cross-fade and settle from 1.09 scale on the travel curve. Page words arrive after the camera has nearly settled.

### Motion System
- **Easings:** `--ease-out` cubic-bezier(0.16, 1, 0.3, 1) for arrivals and hovers; `--ease-in-out` cubic-bezier(0.65, 0, 0.35, 1) for wipes and drawn strokes; `--ease-travel` cubic-bezier(0.76, 0, 0.24, 1) for portals, clips and stills.
- **Arrival:** Words "materialize": from 18px below, blurred 10px and transparent, over 0.9-1.1s, in 0.11-0.13s steps. Arrival waits `--enter`: 0.15s on first load, 0.6s after a camera move, 0.95s after travelling to or from contact. The sketch room page arrives through the portal clip.
- **Project cover morph:** Opening a project grows the chosen cover into the case-study hero with a View Transition (0.85s, cubic-bezier(0.7, 0, 0.15, 1)) while header, corners and menu toggle hold still. Without View Transitions the cover wipes up from 1.25 scale (1.6s).
- **Filter change:** The current set steps back, up and blurs (0.24s ease-in); after 260ms the next set surfaces from the fog tile by tile (1.1s, 110ms stagger).
- **Drag to list morph:** Switching sketch-room views measures every visible piece, leaves fading ghosts (0.36s) and flies each picture from where it was to where it belongs (FLIP: 900ms with a 22ms stagger into the list, 950ms with 24ms into the field). Pieces with no origin rise or pop in from 0.82 scale; their words follow. Opening a piece grows the detail sheet out of the spot it was picked from (720ms); closing drops it 18px and fades (220ms).
- **Scroll reveals:** Case-study sections below the fold wait 48px low, blurred and transparent, and settle as they enter (1-1.1s, 90ms steps). Process rules draw across; the wide image unclips from 22% with a slow zoom-out. Sketches draw stroke by stroke (380ms plus length, 45ms stagger) and then their words fade in.
- **Reduced motion:** Every animation and transition collapses to near zero. Pages arrive with a 0.2s fade; stills, gate and canvas cross-fade in 0.2s; the water and drifting stills hold still; the menu fades instead of clipping; the cursor label, cover morph and view-switch flights are skipped; the projects gallery becomes a plain grid, the sketch room opens in list view, and reveals and sketches render already in place.

## Do's and Don'ts

### Do:
- **Do** set any new place on one rung of the night ladder (night, deep, gallery mist, navy) with text in moonlit or soft text.
- **Do** keep controls moon white at rest and let amber answer hover, press, focus and the current place.
- **Do** pair one expressive Instrument Serif Italic phrase with Instrument Sans for the working text.
- **Do** make buttons and controls pills or circles, keep links as text, and keep pictures and panels square.
- **Do** float pictures and sheets on long, soft, dark shadows, and give words over the room a dark glow rather than a box.
- **Do** move every change of state with the shared easings, and give it a reduced-motion path and a still for anything that moves in depth.
- **Do** render new artwork from this project's materials or drawing code, and record its origin beside the file.

### Don't:
- **Don't** put a light or grey ground behind interface text; the photo print is the only light surface.
- **Don't** use amber as a resting fill or for large areas; it is lamplight, not paint.
- **Don't** let a concept study's daylight palette leak into the interface.
- **Don't** set paragraphs, pill buttons, filters or form fields in Instrument Serif.
- **Don't** round the corners of project pictures, demo panels or detail sheets.
- **Don't** add hard offset drop shadows to controls or surfaces.
- **Don't** swap a state without motion, or animate one without a reduced-motion fallback.
