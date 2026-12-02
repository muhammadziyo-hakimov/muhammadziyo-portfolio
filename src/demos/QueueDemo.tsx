import { useEffect, useState } from 'react';
import { useSite } from '../state';

const PER_WORKER = 4; // requests per second one worker can finish (sample value)
const LIMIT = 40; // longest line before new requests are refused
const STEP = 0.2; // seconds of simulated time per update

type Line = { waiting: number; done: number; refused: number };
const empty: Line = { waiting: 0, done: 0, refused: 0 };

function advance(line: Line, arrivals: number, workers: number): Line {
  const incoming = line.waiting + arrivals * STEP;
  const served = Math.min(incoming, workers * PER_WORKER * STEP);
  const queued = incoming - served;
  return {
    waiting: Math.min(queued, LIMIT),
    done: line.done + served,
    refused: line.refused + Math.max(0, queued - LIMIT),
  };
}

export function QueueDemo() {
  const { reducedMotion } = useSite();
  const [arrivals, setArrivals] = useState(10);
  const [workers, setWorkers] = useState(3);
  const [running, setRunning] = useState(!reducedMotion);
  const [line, setLine] = useState(empty);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setLine((current) => advance(current, arrivals, workers));
    }, STEP * 1000);
    return () => window.clearInterval(timer);
  }, [running, arrivals, workers]);

  const capacity = workers * PER_WORKER;
  const waiting = Math.round(line.waiting);
  const verdict =
    arrivals > capacity
      ? waiting >= LIMIT
        ? 'The line is full, so new requests are being refused.'
        : 'Requests arrive faster than they finish. The line is growing.'
      : waiting > 0
        ? 'Workers are catching up. The line is shrinking.'
        : 'Workers keep up. Nobody is waiting.';

  return (
    <div className="demo demo-queue">
      <div className="demo-controls">
        <label>
          <span>
            Arriving: <output>{arrivals}</output> requests per second
          </span>
          <input type="range" min="1" max="30" value={arrivals} onChange={(e) => setArrivals(Number(e.target.value))} />
        </label>
        <label>
          <span>
            Workers: <output>{workers}</output>, finishing {capacity} per second
          </span>
          <input type="range" min="1" max="6" value={workers} onChange={(e) => setWorkers(Number(e.target.value))} />
        </label>
        <div className="demo-buttons">
          <button type="button" className="chip" onClick={() => setRunning(!running)}>
            {running ? 'Pause' : 'Run'}
          </button>
          <button
            type="button"
            className="chip"
            onClick={() => {
              setLine((current) => {
                let next = current;
                for (let i = 0; i < 5; i++) next = advance(next, arrivals, workers);
                return next;
              });
            }}
          >
            Step one second
          </button>
          <button type="button" className="chip" onClick={() => setLine(empty)}>
            Reset
          </button>
        </div>
      </div>
      <div className="demo-stage">
        <div className="queue-slots" role="img" aria-label={`${waiting} of ${LIMIT} places in the line are taken`}>
          {Array.from({ length: LIMIT }, (_, i) => (
            <i key={i} data-taken={i < waiting || undefined} />
          ))}
        </div>
        <dl className="readouts">
          <div>
            <dt>Waiting</dt>
            <dd>{waiting}</dd>
          </div>
          <div>
            <dt>Expected wait</dt>
            <dd>{(line.waiting / capacity).toFixed(1)} s</dd>
          </div>
          <div>
            <dt>Finished</dt>
            <dd>{Math.floor(line.done)}</dd>
          </div>
          <div>
            <dt>Refused</dt>
            <dd>{Math.floor(line.refused)}</dd>
          </div>
        </dl>
        <p className="demo-verdict" aria-live="polite">
          {verdict}
        </p>
      </div>
    </div>
  );
}
