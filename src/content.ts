/**
 * ALL REPLACEABLE CONTENT LIVES IN THIS FILE.
 *
 * Edit text, contacts, projects and experiments here, then run `npm run build`.
 * Images are paths inside the `public/` folder: drop your own file in `public/art/`
 * and point the matching `src` at it.
 *
 * Optional fields (role, year, outcome, liveUrl, socials) are hidden when left out.
 * Only add facts you can stand behind.
 */

export type Discipline = 'Backend' | 'Industrial Engineering' | 'Web';

/** Built-in sketch drawings (see src/art/sketches.tsx). */
export type SketchId =
  | 'queue'
  | 'shedding'
  | 'balance'
  | 'precedence'
  | 'booking-wire'
  | 'booking-api'
  | 'process-chart'
  | 'state-machine';

export type DemoId = 'queue' | 'line-balance' | 'booking';

export type Picture = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type ProcessStep = { title: string; text: string };

export type Project = {
  slug: string;
  name: string;
  /** One line shown under the tile. */
  descriptor: string;
  disciplines: Discipline[];
  /** Shown on the case study so nobody mistakes a placeholder for shipped work. */
  status: string;
  cover: Picture;
  overview: string[];
  role?: string;
  year?: string;
  outcome?: string;
  liveUrl?: string;
  process: ProcessStep[];
  /** A design decision, paired with the sketch that illustrates it. */
  decision: { title: string; text: string; sketch: SketchId; caption: string };
  detail: Picture & { caption: string };
  pair: { title: string; text: string; sketch: SketchId; caption: string };
  demo: { id: DemoId; title: string; intro: string };
};

export type Experiment = {
  id: string;
  title: string;
  medium: string;
  detail: string;
  /** "print" draws a paper photo-print border around the picture. */
  frame: 'plain' | 'print';
  picture: Picture;
  /** Optional live animation shown when the item is opened. */
  motion?: 'ripples' | 'conveyor' | 'orbit';
};

export const identity = {
  name: 'Muhammadziyo Hakimov',
  firstName: 'Muhammadziyo',
  lastName: 'Hakimov',
  discipline: 'Backend programmer & industrial engineering student',
  /** Entrance screen introduction (two or three short lines). */
  introduction:
    'I’m a backend programmer and industrial engineering student. I make websites and backend programs for everyone.',
  year: '2026',
};

export const home = {
  headlineSerif: 'Quiet systems,',
  headlineSans: 'steady flow',
  cta: 'View my work',
};

export const contact = {
  invitation: 'Write to me',
  note: 'Tell me about the website or backend program you have in mind.',
  email: 'gooday3020@gmail.com',
  phones: [
    { label: '+998 90 580 47 42', href: 'tel:+998905804742' },
    { label: '+998 94 214 44 24', href: 'tel:+998942144424' },
  ],
  mailDrafts: [
    { label: 'Project inquiry', subject: 'Project inquiry for Muhammadziyo' },
    { label: 'General hello', subject: 'Hello, Muhammadziyo' },
  ],
  /** Add { label, href } entries to show social links in the menu. */
  socials: [] as { label: string; href: string }[],
};

/** Heading of the experiments room. Change the note once real work is in. */
export const world = {
  title: 'Sketches and experiments',
  note: 'All placeholders, made for this site',
};

export const projects: Project[] = [
  {
    slug: 'tideline',
    name: 'Tideline',
    descriptor: 'Concept study: a request queue that rides out traffic spikes',
    disciplines: ['Backend'],
    status: 'Concept study. Not a shipped product.',
    cover: {
      src: '/art/tideline-cover.webp',
      alt: 'Opal spheres waiting in line along a narrow water channel before an arched gate',
      width: 1600,
      height: 1000,
    },
    overview: [
      'Tideline is an idea for a small service that sits in front of a slow task, such as sending email or building a report, and keeps the rest of an app responsive when many requests arrive at once.',
      'I use it here as a placeholder for backend work. The demo below is a simulation that runs in your browser.',
    ],
    process: [
      { title: 'Name the slow step', text: 'Find the one task that should not make a visitor wait, and move it behind a queue.' },
      { title: 'Decide the limit', text: 'Choose how long the line may grow before new requests are turned away with a clear answer.' },
      { title: 'Watch the line', text: 'Measure queue length and waiting time first, then add workers only when the numbers ask for it.' },
    ],
    decision: {
      title: 'Turn requests away early',
      text: 'A queue with no ceiling hides trouble until everything is late. Tideline would cap the line and reply “try again shortly” while the people already waiting are still served on time.',
      sketch: 'shedding',
      caption: 'Sketch: arrivals above the ceiling are refused at the gate.',
    },
    detail: {
      src: '/art/tideline-detail.webp',
      alt: 'Close view of the arched gate with one sphere passing through',
      width: 1600,
      height: 900,
      caption: 'Concept render: one request passes the gate at a time per worker.',
    },
    pair: {
      title: 'One line, several workers',
      text: 'A single shared line feeding every worker keeps waits even. Separate lines would let one stall while another sits idle.',
      sketch: 'queue',
      caption: 'Sketch: one queue, three workers.',
    },
    demo: {
      id: 'queue',
      title: 'Try the queue',
      intro: 'Raise the arrival rate above what the workers can handle and watch the line fill, then refuse the overflow.',
    },
  },
  {
    slug: 'cadence',
    name: 'Cadence',
    descriptor: 'Concept study: sharing assembly work evenly between stations',
    disciplines: ['Industrial Engineering'],
    status: 'Concept study. Not a shipped product.',
    cover: {
      src: '/art/cadence-cover.webp',
      alt: 'A row of stepped plinths, each holding a more complete assembly of simple solids',
      width: 1600,
      height: 1000,
    },
    overview: [
      'Cadence is an idea for a planning board that splits a list of assembly tasks between workstations so that no single station sets a slow pace for everyone else.',
      'It stands in for industrial engineering work. The task times in the demo are made-up sample data.',
    ],
    process: [
      { title: 'List the tasks', text: 'Write down each step, how long it takes and what must happen before it.' },
      { title: 'Set the pace', text: 'The slowest station decides how often a finished unit leaves the line.' },
      { title: 'Move the work', text: 'Shift tasks between neighbouring stations while the order stays valid, and compare the idle time.' },
    ],
    decision: {
      title: 'Show the idle time, not just the totals',
      text: 'A bar for each station against the slowest one makes the waste visible at a glance. The empty part of each bar is the thing to remove.',
      sketch: 'balance',
      caption: 'Sketch: station loads measured against the cycle time.',
    },
    detail: {
      src: '/art/cadence-detail.webp',
      alt: 'Close view of two workstations holding partly assembled solids',
      width: 1600,
      height: 900,
      caption: 'Concept render: neighbouring stations pass one unit along.',
    },
    pair: {
      title: 'Respect the order of work',
      text: 'A balance that breaks the sequence is useless on the floor, so tasks only move in ways their predecessors allow.',
      sketch: 'precedence',
      caption: 'Sketch: precedence between eight sample tasks.',
    },
    demo: {
      id: 'line-balance',
      title: 'Balance the line',
      intro: 'Choose how many stations to staff. The board keeps the task order and finds the shortest possible cycle time.',
    },
  },
  {
    slug: 'frontdoor',
    name: 'Frontdoor',
    descriptor: 'Concept study: a booking page and the API behind it',
    disciplines: ['Web', 'Backend'],
    status: 'Concept study. Not a shipped product.',
    cover: {
      src: '/art/frontdoor-cover.webp',
      alt: 'A tall arched door standing open, spilling warm light across dark water',
      width: 1600,
      height: 1000,
    },
    overview: [
      'Frontdoor is an idea for a simple booking website for a small business: pick a time, leave a name, receive a confirmation.',
      'It stands in for website work. The demo shows the request and reply that would travel between the page and the server. Nothing is sent anywhere.',
    ],
    process: [
      { title: 'Ask for less', text: 'A booking needs a time and a way to be recognised. Every other field waits until it is needed.' },
      { title: 'Check on the server', text: 'The page can help, but the server decides whether a slot is still free.' },
      { title: 'Say what happened', text: 'Each failure returns a sentence a person can act on.' },
    ],
    decision: {
      title: 'Two screens are enough',
      text: 'Choosing and confirming fit on a phone without a menu. Fewer screens mean fewer places to lose someone halfway.',
      sketch: 'booking-wire',
      caption: 'Sketch: choose a time, then confirm.',
    },
    detail: {
      src: '/art/frontdoor-detail.webp',
      alt: 'A floating card in front of the open arched door',
      width: 1600,
      height: 900,
      caption: 'Concept render: the confirmation waits just inside the door.',
    },
    pair: {
      title: 'Errors are part of the contract',
      text: 'A taken slot and a missing name return different status codes with plain messages, so the page never has to guess.',
      sketch: 'booking-api',
      caption: 'Sketch: one endpoint, three possible replies.',
    },
    demo: {
      id: 'booking',
      title: 'Send a pretend booking',
      intro: 'Pick a time and a name, then read the request and the reply. Try an empty name or the taken slot.',
    },
  },
];

const pic = (file: string, alt: string, width: number, height: number): Picture => ({
  src: `/art/${file}.webp`,
  alt,
  width,
  height,
});

export const experiments: Experiment[] = [
  {
    id: 'courtyard-print',
    title: 'Courtyard, morning',
    medium: 'Placeholder render, print',
    detail: 'The home scene of this site, framed like a photo print. It is a 3D render, not a photograph.',
    frame: 'print',
    picture: pic('xp-courtyard', 'The blush courtyard with steps rising from shallow water', 900, 1000),
  },
  {
    id: 'queue-sketch',
    title: 'One line, three workers',
    medium: 'Placeholder sketch',
    detail: 'One queue feeding three workers, the idea in the Tideline concept.',
    frame: 'plain',
    picture: pic('xp-queue-sketch', 'Hand-drawn diagram of one queue feeding three workers', 1200, 900),
  },
  {
    id: 'ripples',
    title: 'Ripple study',
    medium: 'Placeholder motion test',
    detail: 'Rings that spread and fade, like the pointer ripple on the home pool.',
    frame: 'plain',
    motion: 'ripples',
    picture: pic('xp-ripples', 'Concentric rings spreading across lilac water', 1200, 900),
  },
  {
    id: 'ring',
    title: 'Half-twist ring',
    medium: 'Placeholder 3D study',
    detail: 'A ring with a single half twist, the same form as the courtyard sculpture.',
    frame: 'plain',
    picture: pic('xp-ring', 'An opalescent twisted ring against a lilac sky', 1000, 1000),
  },
  {
    id: 'process-chart',
    title: 'Making tea, charted',
    medium: 'Placeholder sketch',
    detail: 'A process chart with the classic symbols: operation, transport, inspection, delay and storage.',
    frame: 'plain',
    picture: pic('xp-process-chart', 'Hand-drawn process chart with circles, arrows and a square', 900, 1200),
  },
  {
    id: 'arch-print',
    title: 'Through the arch',
    medium: 'Placeholder render, print',
    detail: 'The quiet room next door. It is a 3D render, not a photograph.',
    frame: 'print',
    picture: pic('xp-arch', 'A pale chair on a low platform beside fluted columns', 900, 1000),
  },
  {
    id: 'conveyor',
    title: 'Steady belt',
    medium: 'Placeholder motion test',
    detail: 'Parts spaced evenly on a loop. The spacing is the cycle time you can see.',
    frame: 'plain',
    motion: 'conveyor',
    picture: pic('xp-conveyor', 'Evenly spaced shapes travelling around a loop', 1200, 800),
  },
  {
    id: 'balance-sketch',
    title: 'Station loads',
    medium: 'Placeholder sketch',
    detail: 'Station loads against the cycle time, the idea in the Cadence concept.',
    frame: 'plain',
    picture: pic('xp-balance-sketch', 'Hand-drawn bar chart of workstation loads', 1200, 900),
  },
  {
    id: 'sluice',
    title: 'The gate',
    medium: 'Placeholder 3D study',
    detail: 'The gate from the Tideline concept, seen from the other bank.',
    frame: 'plain',
    picture: pic('xp-gate', 'An arched gate over a blue-green channel', 1200, 800),
  },
  {
    id: 'states',
    title: 'A job’s life',
    medium: 'Placeholder sketch',
    detail: 'Waiting, running, done or retried: the states a background job passes through.',
    frame: 'plain',
    picture: pic('xp-state-sketch', 'Hand-drawn state diagram for a background job', 1200, 900),
  },
  {
    id: 'orbit',
    title: 'Slow orbit',
    medium: 'Placeholder motion test',
    detail: 'Three bodies moving slowly on tilted paths.',
    frame: 'plain',
    motion: 'orbit',
    picture: pic('xp-orbit', 'Three small spheres on tilted elliptical paths', 1000, 1000),
  },
  {
    id: 'gallery-print',
    title: 'Under the pool',
    medium: 'Placeholder render, print',
    detail: 'The misty arcade behind the project list. It is a 3D render, not a photograph.',
    frame: 'print',
    picture: pic('xp-arcade', 'Pale arches fading into mist', 900, 1000),
  },
];
