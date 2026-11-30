export const COLORS = ['#FF6B6B', '#4ECDC4', '#FFD166', '#6C8CFF', '#B07CFF'] as const;
export const COLOR_NAMES = ['Red', 'Teal', 'Gold', 'Blue', 'Violet'] as const;
export const CAP = 4;
export const STACKS = 7;
export const MIN_PAR = 12;

export type State = number[][];
export type Move = [number, number];

export const mulberry32 = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const dayNumber = (date: Date): number =>
  Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      86400000
  );

export const puzzleNumber = (day: number): number => day - 20400;

export const solvedState = (): State => {
  const s: State = [];
  for (let c = 0; c < COLORS.length; c++) s.push(Array<number>(CAP).fill(c));
  while (s.length < STACKS) s.push([]);
  return s;
};

const top = (s: number[]): number | undefined => s[s.length - 1];

export const canMove = (state: State, from: number, to: number): boolean => {
  if (from === to) return false;
  const a = state[from];
  const b = state[to];
  if (!a || !b) return false;
  if (a.length === 0 || b.length >= CAP) return false;
  return b.length === 0 || top(b) === top(a);
};

export const move = (state: State, from: number, to: number): State => {
  if (!canMove(state, from, to)) return state;
  const next = state.map((s) => s.slice());
  const src = next[from];
  const dst = next[to];
  if (!src || !dst) return state;
  const c = src.pop();
  if (c === undefined) return state;
  dst.push(c);
  return next;
};

export const isSolved = (state: State): boolean =>
  state.every(
    (s) => s.length === 0 || (s.length === CAP && s.every((c) => c === s[0]))
  );

export const stateKey = (state: State): string =>
  state
    .map((s) => s.join(''))
    .sort()
    .join('|');

export const solve = (state: State, limit = 300000): number | null => {
  const seen = new Set<string>([stateKey(state)]);
  let frontier: State[] = [state];
  let depth = 0;
  let visited = 0;
  while (frontier.length > 0 && visited < limit) {
    if (frontier.some(isSolved)) return depth;
    const next: State[] = [];
    for (const s of frontier) {
      for (let f = 0; f < STACKS; f++) {
        for (let t = 0; t < STACKS; t++) {
          if (!canMove(s, f, t)) continue;
          const n = move(s, f, t);
          const k = stateKey(n);
          if (!seen.has(k)) {
            seen.add(k);
            next.push(n);
            visited++;
          }
        }
      }
    }
    frontier = next;
    depth++;
  }
  return null;
};

export type Puzzle = { state: State; par: number };

export const generate = (seed: number): Puzzle => {
  const rnd = mulberry32(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const pool: number[] = [];
    for (let c = 0; c < COLORS.length; c++)
      for (let i = 0; i < CAP; i++) pool.push(c);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const a = pool[i];
      const b = pool[j];
      if (a === undefined || b === undefined) continue;
      pool[i] = b;
      pool[j] = a;
    }
    const s: State = [];
    for (let i = 0; i < COLORS.length; i++)
      s.push(pool.slice(i * CAP, i * CAP + CAP));
    while (s.length < STACKS) s.push([]);
    if (isSolved(s)) continue;
    const par = solve(s);
    if (par !== null && par >= MIN_PAR) return { state: s, par };
  }
  return { state: solvedState(), par: 0 };
};

export const replay = (start: State, moves: Move[]): State | null => {
  let s = start;
  for (const [f, t] of moves) {
    if (!canMove(s, f, t)) return null;
    s = move(s, f, t);
  }
  return s;
};

export const score = (moves: number, par: number): number => {
  const over = Math.max(0, moves - par);
  return Math.max(0, 1000 - over * 25);
};

export const shareText = (puzzleNo: number, moves: number, par: number): string => {
  const extra = Math.max(0, moves - par);
  const blocks = Math.max(1, Math.min(10, Math.round((10 * par) / Math.max(moves, 1))));
  return `Dock Shuffle #${puzzleNo}\n${moves} moves (par ${par}, +${extra})\n${'🟦'.repeat(blocks)}${'⬜'.repeat(10 - blocks)}`;
};
