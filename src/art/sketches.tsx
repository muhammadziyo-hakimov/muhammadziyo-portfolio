import type { SketchId } from '../content';

/**
 * Original sketch drawings. A small displacement filter gives the lines a hand
 * wobble; the same components are rasterised for the experiments gallery.
 */

const INK = '#2b2430';
const ROSE = '#a84a60';
const BLUE = '#4a5c9c';
const PAPER = '#fbf7f2';

type Drawing = { width: number; height: number; label: string; art: React.ReactNode };

const Text = ({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  children: React.ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
}) => (
  <text
    x={x}
    y={y}
    fill={color}
    stroke="none"
    fontFamily="'Instrument Serif', Georgia, serif"
    fontStyle="italic"
    fontSize={size}
    textAnchor={anchor}
  >
    {children}
  </text>
);

const Arrow = ({ d, color = INK, head }: { d: string; color?: string; head: [number, number, number] }) => {
  const [x, y, angle] = head;
  return (
    <g stroke={color}>
      <path d={d} />
      <path d="M-13 -8L0 0L-13 8" transform={`translate(${x} ${y}) rotate(${angle})`} />
    </g>
  );
};

const Hatch = ({ x, y, w, h, color = ROSE }: { x: number; y: number; w: number; h: number; color?: string }) => {
  const lines: string[] = [];
  for (let i = -h; i < w; i += 14) {
    const x1 = Math.max(0, i);
    const x2 = Math.min(w, i + h);
    if (x2 > x1) lines.push(`M${x + x1} ${y + h - (x1 - i)}L${x + x2} ${y + h - (x2 - i)}`);
  }
  return <path d={lines.join('')} stroke={color} strokeWidth="1.6" opacity=".75" />;
};

const circles = (xs: number[], y: number, r: number) => xs.map((x) => <circle key={x} cx={x} cy={y} r={r} />);

const drawings: Record<SketchId, Drawing> = {
  queue: {
    width: 800,
    height: 600,
    label: 'One queue of requests feeding three workers',
    art: (
      <>
        <Text x={190} y={228}>
          requests wait in one line
        </Text>
        <path d="M60 262h290M60 342h290" />
        {circles([96, 150, 204, 258, 312], 302, 20)}
        <Arrow d="M362 296C420 270 445 190 500 164" head={[502, 163, -26]} />
        <Arrow d="M366 302h128" head={[498, 302, 0]} />
        <Arrow d="M362 310C420 336 445 410 500 438" head={[502, 439, 26]} />
        {[124, 262, 400].map((y, i) => (
          <g key={y}>
            <rect x="512" y={y} width="150" height="80" rx="8" />
            <Text x={587} y={y + 50}>{`worker ${i + 1}`}</Text>
          </g>
        ))}
        <Arrow d="M672 302h72" head={[748, 302, 0]} color={BLUE} />
        <Text x={716} y={282} color={BLUE} size={26}>
          done
        </Text>
        <Text x={400} y={548} size={26} color={ROSE}>
          whoever is free takes the next one
        </Text>
      </>
    ),
  },
  shedding: {
    width: 800,
    height: 600,
    label: 'A capped queue refusing the overflow at its entrance',
    art: (
      <>
        <path d="M250 270h330M250 350h330" />
        {circles([290, 344, 398, 452, 506, 556], 310, 20)}
        <path d="M250 236v148" strokeWidth="5" />
        <Text x={250} y={420}>
          ceiling
        </Text>
        <Arrow d="M60 310h160" head={[226, 310, 0]} />
        <Text x={130} y={290}>
          new
        </Text>
        <Arrow d="M226 262C214 170 150 132 92 150" head={[88, 152, 162]} color={ROSE} />
        <Text x={226} y={112} color={ROSE}>
          429, try again shortly
        </Text>
        <Arrow d="M592 310h72" head={[668, 310, 0]} />
        <rect x="676" y="266" width="96" height="88" rx="8" />
        <Text x={724} y={320}>
          work
        </Text>
        <path d="M262 466c80 22 220 22 310 0" stroke={BLUE} />
        <Text x={416} y={522} color={BLUE}>
          everyone inside is still served on time
        </Text>
      </>
    ),
  },
  balance: {
    width: 800,
    height: 600,
    label: 'Bar chart of four workstation loads against the cycle time',
    art: (
      <>
        <path d="M92 96v410h640" />
        <path d="M92 168h640" stroke={ROSE} strokeDasharray="12 10" />
        <Text x={724} y={150} color={ROSE} anchor="end">
          cycle time: the slowest station
        </Text>
        {[
          [150, 338],
          [292, 274],
          [434, 322],
          [576, 238],
        ].map(([x, h], i) => (
          <g key={x}>
            <rect x={x} y={506 - h!} width="92" height={h} />
            <Hatch x={x!} y={506 - h!} w={92} h={h!} color={BLUE} />
            {506 - h! > 170 && (
              <rect x={x} y="170" width="92" height={506 - h! - 172} strokeDasharray="5 9" stroke={ROSE} />
            )}
            <Text x={x! + 46} y={546}>{`station ${i + 1}`}</Text>
          </g>
        ))}
        <Text x={400} y={62}>
          the dotted space is idle time
        </Text>
      </>
    ),
  },
  precedence: {
    width: 800,
    height: 600,
    label: 'Precedence diagram connecting eight assembly tasks from A to H',
    art: (
      <>
        {(
          [
            ['A', 96, 300],
            ['B', 244, 178],
            ['C', 244, 422],
            ['D', 400, 112],
            ['E', 400, 268],
            ['F', 400, 422],
            ['G', 560, 268],
            ['H', 704, 300],
          ] as const
        ).map(([name, x, y]) => (
          <g key={name}>
            <circle cx={x} cy={y} r="36" />
            <Text x={x} y={y + 11} size={34}>
              {name}
            </Text>
          </g>
        ))}
        <Arrow d="M123 275L206 207" head={[213, 201, -40]} />
        <Arrow d="M123 325L206 393" head={[213, 399, 40]} />
        <Arrow d="M277 161L354 129" head={[361, 126, -23]} />
        <Arrow d="M278 193L353 240" head={[360, 245, 31]} />
        <Arrow d="M281 422h74" head={[361, 422, 0]} />
        <Arrow d="M432 134L522 232" head={[528, 239, 48]} />
        <Arrow d="M437 268h78" head={[521, 268, 0]} />
        <Arrow d="M432 400L522 308" head={[527, 302, -46]} />
        <Arrow d="M597 276L662 289" head={[666, 290, 12]} />
        <Text x={400} y={540} color={BLUE}>
          an arrow means “only after”
        </Text>
      </>
    ),
  },
  'booking-wire': {
    width: 800,
    height: 600,
    label: 'Wireframe of two phone screens: choose a time, then confirm',
    art: (
      <>
        {[120, 468].map((x) => (
          <g key={x}>
            <rect x={x} y="54" width="212" height="440" rx="28" />
            <path d={`M${x + 78} 76h56`} />
          </g>
        ))}
        <Text x={226} y={132}>
          pick a time
        </Text>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={142 + (i % 2) * 90} y={166 + Math.floor(i / 2) * 66} width="78" height="46" rx="23" />
        ))}
        <Hatch x={232} y={232} w={78} h={46} />
        <rect x="150" y="408" width="152" height="48" rx="24" />
        <Text x={226} y={441} size={26}>
          next
        </Text>
        <Text x={574} y={132}>
          confirm
        </Text>
        <path d="M498 190h150M498 214h110" />
        <rect x="496" y="260" width="156" height="50" rx="8" />
        <Text x={514} y={294} anchor="start" size={26} color={BLUE}>
          your name
        </Text>
        <rect x="498" y="408" width="152" height="48" rx="24" />
        <Hatch x={498} y={408} w={152} h={48} color={BLUE} />
        <Arrow d="M350 296h96" head={[450, 296, 0]} color={ROSE} />
        <Text x={400} y={552} color={ROSE}>
          nothing else to learn
        </Text>
      </>
    ),
  },
  'booking-api': {
    width: 800,
    height: 600,
    label: 'One booking endpoint with three possible replies: 201, 409 and 422',
    art: (
      <>
        <rect x="52" y="236" width="168" height="96" rx="10" />
        <Text x={136} y={294}>
          the page
        </Text>
        <Arrow d="M232 284h150" head={[388, 284, 0]} />
        <Text x={308} y={258} size={24}>
          POST /bookings
        </Text>
        <path d="M468 206l76 78-76 78-76-78z" />
        <Text x={468} y={294}>
          check
        </Text>
        <Arrow d="M504 244C540 176 560 146 604 130" head={[608, 128, -22]} color={BLUE} />
        <Arrow d="M550 284h48" head={[602, 284, 0]} color={ROSE} />
        <Arrow d="M504 326C540 394 560 424 604 440" head={[608, 442, 22]} color={ROSE} />
        {(
          [
            [92, '201', 'booked', BLUE],
            [246, '409', 'slot taken', ROSE],
            [402, '422', 'name missing', ROSE],
          ] as const
        ).map(([y, code, words, color]) => (
          <g key={code} stroke={color}>
            <rect x="614" y={y} width="150" height="78" rx="10" />
            <Text x={689} y={y + 36} color={color}>
              {code}
            </Text>
            <Text x={689} y={y + 64} size={23} color={color}>
              {words}
            </Text>
          </g>
        ))}
        <Text x={400} y={540}>
          every reply says what to do next
        </Text>
      </>
    ),
  },
  'process-chart': {
    width: 600,
    height: 800,
    label: 'Process chart of making tea using operation, transport, delay, inspection and storage symbols',
    art: (
      <>
        <Text x={300} y={62} size={38}>
          making tea
        </Text>
        <path d="M150 128v560" stroke={BLUE} />
        <g fill={PAPER}>
          <circle cx="150" cy="134" r="28" />
          <path d="M118 220h38v-14l30 28-30 28v-14h-38z" />
          <path d="M126 316h22a32 32 0 010 64h-22z" />
          <rect x="122" y="428" width="56" height="56" />
          <circle cx="150" cy="560" r="28" />
          <path d="M118 636h64l-32 52z" />
        </g>
        {(
          [
            [144, 'fill the kettle'],
            [244, 'carry it to the base'],
            [358, 'wait for the boil'],
            [466, 'check the strength'],
            [570, 'pour two cups'],
            [668, 'put the tin away'],
          ] as const
        ).map(([y, words]) => (
          <Text key={words} x={224} y={y} anchor="start" size={30}>
            {words}
          </Text>
        ))}
        <Text x={300} y={756} color={ROSE}>
          only two steps add value
        </Text>
      </>
    ),
  },
  'state-machine': {
    width: 800,
    height: 600,
    label: 'State diagram of a background job: waiting, running, done and retry',
    art: (
      <>
        {(
          [
            ['waiting', 150, 220],
            ['running', 420, 220],
            ['done', 676, 220],
            ['retry', 420, 440],
          ] as const
        ).map(([name, x, y]) => (
          <g key={name}>
            <ellipse cx={x} cy={y} rx="86" ry="52" />
            <Text x={x} y={y + 10} size={32}>
              {name}
            </Text>
          </g>
        ))}
        <Arrow d="M242 220h82" head={[330, 220, 0]} />
        <Text x={286} y={196} size={23}>
          picked up
        </Text>
        <Arrow d="M512 220h66" head={[584, 220, 0]} color={BLUE} />
        <Text x={546} y={196} size={23} color={BLUE}>
          worked
        </Text>
        <Arrow d="M436 276v104" head={[436, 386, 90]} color={ROSE} />
        <Text x={452} y={340} size={23} color={ROSE} anchor="start">
          failed
        </Text>
        <Arrow d="M332 434C232 420 176 362 158 284" head={[156, 278, -100]} />
        <Text x={190} y={420} size={23}>
          later
        </Text>
        <circle cx="38" cy="128" r="10" fill={INK} />
        <Arrow d="M46 136l42 40" head={[91, 179, 43]} />
      </>
    ),
  },
};

export const sketchSize = (id: SketchId) => ({ width: drawings[id].width, height: drawings[id].height });

export function Sketch({ id, instance = 'page' }: { id: SketchId; instance?: string }) {
  const { width, height, label, art } = drawings[id];
  const filter = `wobble-${id}-${instance}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="sketch"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={label}
    >
      <defs>
        <filter id={filter} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect width={width} height={height} fill={PAPER} />
      <g fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${filter})`}>
        {art}
      </g>
    </svg>
  );
}
