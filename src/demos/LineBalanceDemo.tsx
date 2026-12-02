import { useState } from 'react';
import { balance, sampleTasks } from './balance';

export function LineBalanceDemo() {
  const [count, setCount] = useState(3);
  const result = balance(sampleTasks, count);

  return (
    <div className="demo demo-balance">
      <div className="demo-controls">
        <fieldset>
          <legend>Stations to staff</legend>
          <div className="demo-buttons">
            {[2, 3, 4, 5].map((n) => (
              <label key={n} className="chip">
                <input type="radio" name="stations" checked={count === n} onChange={() => setCount(n)} />
                {n}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="demo-note">Eight sample tasks, A to H, timed in minutes.</p>
      </div>
      <div className="demo-stage">
        <ol className="stations">
          {result.stations.map((tasks, i) => (
            <li key={i}>
              <span className="station-name">Station {i + 1}</span>
              <span className="station-track">
                {tasks.map((task) => (
                  <span
                    key={task.id}
                    className="station-task"
                    style={{ width: `${(task.minutes / result.cycle) * 100}%` }}
                    title={`Task ${task.id}: ${task.minutes} minutes`}
                  >
                    {task.id}
                  </span>
                ))}
              </span>
              <span className="station-load">{result.loads[i]!.toFixed(1)} min</span>
            </li>
          ))}
        </ol>
        <dl className="readouts">
          <div>
            <dt>Cycle time</dt>
            <dd>{result.cycle.toFixed(1)} min</dd>
          </div>
          <div>
            <dt>Units per hour</dt>
            <dd>{(60 / result.cycle).toFixed(1)}</dd>
          </div>
          <div>
            <dt>Efficiency</dt>
            <dd>{Math.round(result.efficiency * 100)}%</dd>
          </div>
          <div>
            <dt>Idle per cycle</dt>
            <dd>{result.idle.toFixed(1)} min</dd>
          </div>
        </dl>
        <p className="demo-verdict" aria-live="polite">
          With {count} stations, a unit leaves the line every {result.cycle.toFixed(1)} minutes.
        </p>
      </div>
    </div>
  );
}
