import { useState } from 'react';

const SLOTS = ['09:00', '10:30', '13:00', '15:30'];
const TAKEN = '10:30';

type Reply = { status: number; label: string; body: object };

/** What the imagined server would answer. Everything stays in the browser. */
function answer(slot: string, name: string, booked: string[]): Reply {
  if (!name.trim())
    return { status: 422, label: 'Unprocessable', body: { error: 'name_missing', message: 'Add a name so we know who is coming.' } };
  if (slot === TAKEN || booked.includes(slot))
    return { status: 409, label: 'Conflict', body: { error: 'slot_taken', message: `${slot} is taken. Pick another time.` } };
  return { status: 201, label: 'Created', body: { slot, name: name.trim(), message: `Booked for ${slot}.` } };
}

export function BookingDemo() {
  const [slot, setSlot] = useState('13:00');
  const [name, setName] = useState('');
  const [booked, setBooked] = useState<string[]>([]);
  const [reply, setReply] = useState<Reply | null>(null);

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const next = answer(slot, name, booked);
    setReply(next);
    if (next.status === 201) setBooked([...booked, slot]);
  };

  return (
    <div className="demo demo-booking">
      <form className="demo-controls" onSubmit={send} noValidate>
        <fieldset>
          <legend>Time</legend>
          <div className="demo-buttons">
            {SLOTS.map((time) => (
              <label key={time} className="chip">
                <input type="radio" name="slot" checked={slot === time} onChange={() => setSlot(time)} />
                {time}
                {(time === TAKEN || booked.includes(time)) && <small>taken</small>}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          <span>Name</span>
          <input
            type="text"
            value={name}
            maxLength={60}
            autoComplete="off"
            placeholder="Who is coming?"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="demo-buttons">
          <button type="submit" className="chip chip-solid">
            Send booking
          </button>
          {booked.length > 0 && (
            <button
              type="button"
              className="chip"
              onClick={() => {
                setBooked([]);
                setReply(null);
              }}
            >
              Clear bookings
            </button>
          )}
        </div>
        <p className="demo-note">A simulation. Nothing is sent or stored.</p>
      </form>
      <div className="demo-stage demo-wire">
        <pre tabIndex={0} aria-label="Request">
          <code>{`POST /bookings\nContent-Type: application/json\n\n${JSON.stringify({ slot, name }, null, 2)}`}</code>
        </pre>
        <pre tabIndex={0} aria-label="Reply" aria-live="polite" data-status={reply?.status}>
          <code>
            {reply
              ? `${reply.status} ${reply.label}\n\n${JSON.stringify(reply.body, null, 2)}`
              : 'The reply appears here.'}
          </code>
        </pre>
      </div>
    </div>
  );
}
