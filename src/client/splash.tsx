import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { COLORS, dayNumber, puzzleNumber } from '../shared/puzzle';

export const Splash = () => {
  const no = puzzleNumber(dayNumber(new Date()));
  return (
    <div className="flex flex-col justify-center items-center min-h-screen gap-4 bg-slate-950 text-slate-100 p-4">
      <div className="flex gap-1" aria-hidden="true">
        {COLORS.map((c) => (
          <span
            key={c}
            className="w-8 h-8 rounded"
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
      <h1 className="text-2xl font-bold text-center">Dock Shuffle #{no}</h1>
      <p className="text-center text-slate-300 max-w-xs">
        {context.username ? `Hi u/${context.username}. ` : ''}
        One new container puzzle every day. Same puzzle for everyone. Fewer
        moves, higher score. Takes about two minutes.
      </p>
      <button
        type="button"
        className="px-6 py-2 rounded-full bg-orange-600 text-white cursor-pointer hover:bg-orange-700"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        Play today&apos;s puzzle
      </button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
