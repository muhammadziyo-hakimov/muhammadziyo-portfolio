export type Task = { id: string; minutes: number };

/** Sample data. The listed order already respects every precedence rule. */
export const sampleTasks: Task[] = [
  { id: 'A', minutes: 3.0 },
  { id: 'B', minutes: 2.2 },
  { id: 'C', minutes: 4.1 },
  { id: 'D', minutes: 1.8 },
  { id: 'E', minutes: 3.4 },
  { id: 'F', minutes: 2.6 },
  { id: 'G', minutes: 3.9 },
  { id: 'H', minutes: 2.0 },
];

const load = (tasks: Task[]) => tasks.reduce((sum, t) => sum + t.minutes, 0);

/**
 * Splits the ordered tasks into `count` consecutive stations with the smallest
 * possible slowest station (dynamic programming over split points).
 */
export function balance(tasks: Task[], count: number) {
  const n = tasks.length;
  const k = Math.max(1, Math.min(count, n));
  const best = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(Infinity));
  const cut = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(0));
  best[0]![0] = 0;
  for (let s = 1; s <= k; s++) {
    for (let end = s; end <= n; end++) {
      for (let start = s - 1; start < end; start++) {
        const slowest = Math.max(best[s - 1]![start]!, load(tasks.slice(start, end)));
        if (slowest < best[s]![end]! - 1e-9) {
          best[s]![end] = slowest;
          cut[s]![end] = start;
        }
      }
    }
  }
  const stations: Task[][] = [];
  for (let s = k, end = n; s > 0; s--) {
    const start = cut[s]![end]!;
    stations.unshift(tasks.slice(start, end));
    end = start;
  }
  const loads = stations.map(load);
  const cycle = Math.max(...loads);
  const total = load(tasks);
  return { stations, loads, cycle, efficiency: total / (cycle * k), idle: cycle * k - total };
}
