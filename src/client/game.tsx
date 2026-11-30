import './index.css';

import { StrictMode, useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { showToast } from '@devvit/web/client';
import type {
  CommentResponse,
  InitResponse,
  LeaderboardEntry,
  SubmitResponse,
} from '../shared/api';
import {
  CAP,
  COLORS,
  COLOR_NAMES,
  canMove,
  isSolved,
  move as applyMove,
} from '../shared/puzzle';
import type { Move, State } from '../shared/puzzle';

const LETTERS = ['R', 'T', 'G', 'B', 'V'] as const;

const colorOf = (n: number): string => COLORS[n] ?? '#999999';
const nameOf = (n: number): string => COLOR_NAMES[n] ?? 'Unknown';
const letterOf = (n: number): string => LETTERS[n] ?? '?';

type Result = SubmitResponse | null;

export const App = () => {
  const [init, setInit] = useState<InitResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<State>([]);
  const [moves, setMoves] = useState<Move[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/init');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: InitResponse = await res.json();
        setInit(data);
        setState(data.puzzle);
        setBoard(data.leaderboard);
      } catch (e) {
        console.error(e);
        setError('Could not load today\'s puzzle. Try reopening the post.');
      }
    };
    void load();
  }, []);

  const submit = useCallback(async (list: Move[]) => {
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moves: list }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: SubmitResponse = await res.json();
      setResult(data);
      setBoard(data.leaderboard);
    } catch (e) {
      console.error(e);
      setError('Your run could not be saved. Check your connection.');
    }
  }, []);

  const tap = useCallback(
    (i: number) => {
      if (result || !init) return;
      if (selected === null) {
        const col = state[i];
        if (col && col.length > 0) setSelected(i);
        return;
      }
      if (selected === i) {
        setSelected(null);
        return;
      }
      if (!canMove(state, selected, i)) {
        const col = state[i];
        setSelected(col && col.length > 0 ? i : null);
        return;
      }
      const next = applyMove(state, selected, i);
      const list: Move[] = [...moves, [selected, i]];
      setState(next);
      setMoves(list);
      setSelected(null);
      if (isSolved(next)) void submit(list);
    },
    [result, init, selected, state, moves, submit]
  );

  const undo = useCallback(() => {
    if (result || moves.length === 0 || !init) return;
    const list = moves.slice(0, -1);
    let s: State = init.puzzle;
    for (const [f, t] of list) s = applyMove(s, f, t);
    setMoves(list);
    setState(s);
    setSelected(null);
  }, [result, moves, init]);

  const reset = useCallback(() => {
    if (result || !init) return;
    setState(init.puzzle);
    setMoves([]);
    setSelected(null);
  }, [result, init]);

  const share = useCallback(async () => {
    try {
      const res = await fetch('/api/comment', { method: 'POST' });
      const data: CommentResponse = await res.json();
      if (!data.posted) {
        try {
          await navigator.clipboard.writeText(data.text);
        } catch (e) {
          console.error(e);
        }
      }
      showToast(data.message);
      setShared(true);
    } catch (e) {
      console.error(e);
      showToast('Could not share right now.');
    }
  }, []);

  const status = useMemo(() => {
    if (!init) return '';
    return `${moves.length} moves · par ${init.par}`;
  }, [init, moves.length]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100">
        <p role="alert">{error}</p>
      </div>
    );
  }
  if (!init) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100">
        <p>Loading today&apos;s puzzle…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 flex flex-col items-center gap-4">
      <header className="w-full max-w-md flex items-baseline justify-between">
        <h1 className="text-xl font-bold">Dock Shuffle #{init.puzzleNo}</h1>
        <p className="text-sm text-slate-300" aria-live="polite">
          {status}
        </p>
      </header>
      <p className="w-full max-w-md text-sm text-slate-300">
        Move a container onto an empty slot or onto the same color. Sort every
        stack to one color. Fewer moves, higher score.
        {init.streak > 0 ? ` Streak: ${init.streak} day${init.streak === 1 ? '' : 's'}.` : ''}
      </p>

      <div
        className="w-full max-w-md grid grid-cols-7 gap-2"
        role="group"
        aria-label="Container stacks"
      >
        {state.map((col, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            aria-label={`Stack ${i + 1}, ${col.length === 0 ? 'empty' : col.map(nameOf).join(', ')}${selected === i ? ', selected' : ''}`}
            className={`flex flex-col-reverse items-stretch gap-1 rounded-lg p-1 border-2 min-h-[11rem] justify-start cursor-pointer ${
              selected === i
                ? 'border-amber-400 bg-slate-800'
                : 'border-slate-700 bg-slate-900 hover:border-slate-500'
            }`}
          >
            {Array.from({ length: CAP }, (_, k) => {
              const c = col[k];
              return c === undefined ? (
                <span key={k} className="h-9 rounded bg-slate-800/40" />
              ) : (
                <span
                  key={k}
                  className="h-9 rounded flex items-center justify-center text-sm font-bold text-slate-950"
                  style={{ backgroundColor: colorOf(c) }}
                >
                  {letterOf(c)}
                </span>
              );
            })}
          </button>
        ))}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={undo}
          disabled={moves.length === 0 || result !== null}
          className="px-4 py-2 rounded-full bg-slate-700 disabled:opacity-40 cursor-pointer"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={moves.length === 0 || result !== null}
          className="px-4 py-2 rounded-full bg-slate-700 disabled:opacity-40 cursor-pointer"
        >
          Reset
        </button>
      </div>

      {result ? (
        <section className="w-full max-w-md rounded-xl bg-slate-900 border border-slate-700 p-4 flex flex-col gap-3">
          <h2 className="text-lg font-bold">
            {result.accepted ? 'Solved!' : 'Not solved'}
          </h2>
          <p>{result.message}</p>
          {result.accepted ? (
            <p className="text-sm text-slate-300">
              Score {result.score} · best {result.best} moves
              {result.rank ? ` · rank #${result.rank} today` : ''} · streak{' '}
              {result.streak}
            </p>
          ) : null}
          {result.accepted ? (
            <button
              type="button"
              onClick={() => void share()}
              disabled={shared}
              className="px-4 py-2 rounded-full bg-orange-600 text-white disabled:opacity-50 cursor-pointer"
            >
              {shared ? 'Shared' : 'Share to the comments'}
            </button>
          ) : null}
        </section>
      ) : null}

      <section className="w-full max-w-md" aria-label="Today's leaderboard">
        <h2 className="text-base font-semibold mb-1">Today&apos;s fastest</h2>
        {board.length === 0 ? (
          <p className="text-sm text-slate-400">Nobody has solved it yet. Be first.</p>
        ) : (
          <ol className="text-sm">
            {board.map((e, idx) => (
              <li key={`${e.name}-${idx}`} className="flex justify-between border-b border-slate-800 py-1">
                <span>
                  {idx + 1}. u/{e.name}
                </span>
                <span>{e.moves} moves</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
