/** Small canvas motion tests shown in the experiments gallery. `t` is in seconds. */
export type MotionId = 'ripples' | 'conveyor' | 'orbit';

type Draw = (context: CanvasRenderingContext2D, width: number, height: number, t: number) => void;

function ground(c: CanvasRenderingContext2D, w: number, h: number, top: string, bottom: string) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

function pearl(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.fillStyle = 'rgba(0, 0, 0, .3)';
  c.beginPath();
  c.ellipse(x, y + r * 1.15, r * 0.95, r * 0.28, 0, 0, Math.PI * 2);
  c.fill();
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  g.addColorStop(0, '#fffdfb');
  g.addColorStop(0.45, '#cfe2f3');
  g.addColorStop(0.72, '#d8c1ea');
  g.addColorStop(1, '#d99aa4');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

const ripples: Draw = (c, w, h, t) => {
  ground(c, w, h, '#26346e', '#0e1638');
  const sources: [number, number, number][] = [
    [0.34, 0.46, 0],
    [0.66, 0.62, 1.3],
    [0.56, 0.3, 2.6],
  ];
  for (const [sx, sy, offset] of sources) {
    for (let i = 0; i < 4; i++) {
      const age = (((t + offset + i * 0.95) % 3.8) + 3.8) % 3.8;
      const radius = age * w * 0.1 + 4;
      const alpha = Math.max(0, 1 - age / 3.8) ** 1.6;
      for (const [shift, colour] of [
        [0, `rgba(255,255,255,${alpha})`],
        [h * 0.012, `rgba(2,5,20,${alpha * 0.6})`],
      ] as const) {
        c.strokeStyle = colour;
        c.lineWidth = 1 + alpha * h * 0.008;
        c.beginPath();
        c.ellipse(sx * w, sy * h + shift, radius, radius * 0.38, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
  }
};

const conveyor: Draw = (c, w, h, t) => {
  ground(c, w, h, '#1c2756', '#0c1433');
  const r = h * 0.2;
  const left = w * 0.27;
  const right = w * 0.73;
  const cy = h * 0.54;
  const straight = right - left;
  const length = straight * 2 + Math.PI * r * 2;
  c.strokeStyle = '#34437f';
  c.lineWidth = h * 0.07;
  c.beginPath();
  c.moveTo(left, cy - r);
  c.lineTo(right, cy - r);
  c.arc(right, cy, r, -Math.PI / 2, Math.PI / 2);
  c.lineTo(left, cy + r);
  c.arc(left, cy, r, Math.PI / 2, Math.PI * 1.5);
  c.closePath();
  c.stroke();
  const parts = 9;
  for (let i = 0; i < parts; i++) {
    let d = ((i / parts) * length + t * h * 0.11) % length;
    let x: number;
    let y: number;
    if (d < straight) [x, y] = [left + d, cy - r];
    else if ((d -= straight) < Math.PI * r) {
      const a = -Math.PI / 2 + d / r;
      [x, y] = [right + Math.cos(a) * r, cy + Math.sin(a) * r];
    } else if ((d -= Math.PI * r) < straight) [x, y] = [right - d, cy + r];
    else {
      const a = Math.PI / 2 + (d - straight) / r;
      [x, y] = [left + Math.cos(a) * r, cy + Math.sin(a) * r];
    }
    const size = h * 0.055;
    if (i % 3 === 0) pearl(c, x, y - size * 0.4, size);
    else {
      c.fillStyle = i % 3 === 1 ? '#8fa6ff' : '#f4bb73';
      c.beginPath();
      c.roundRect(x - size, y - size * 1.4, size * 2, size * 2, i % 3 === 1 ? size : size * 0.3);
      c.fill();
    }
  }
};

const orbit: Draw = (c, w, h, t) => {
  ground(c, w, h, '#1b2552', '#070b1c');
  const cx = w / 2;
  const cy = h / 2;
  const bodies = [
    { rx: 0.4, ry: 0.13, tilt: -0.35, speed: 0.42, r: 0.05 },
    { rx: 0.3, ry: 0.19, tilt: 0.7, speed: -0.58, r: 0.036 },
    { rx: 0.2, ry: 0.07, tilt: 0.12, speed: 0.9, r: 0.026 },
  ];
  pearl(c, cx, cy, Math.min(w, h) * 0.085);
  for (const body of bodies) {
    const rx = body.rx * w;
    const ry = body.ry * h;
    c.strokeStyle = 'rgba(224, 214, 240, .22)';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, body.tilt, 0, Math.PI * 2);
    c.stroke();
    const a = t * body.speed + body.rx * 9;
    const x = cx + Math.cos(a) * rx * Math.cos(body.tilt) - Math.sin(a) * ry * Math.sin(body.tilt);
    const y = cy + Math.cos(a) * rx * Math.sin(body.tilt) + Math.sin(a) * ry * Math.cos(body.tilt);
    pearl(c, x, y, body.r * Math.min(w, h));
  }
};

export const motionTests: Record<MotionId, Draw> = { ripples, conveyor, orbit };
