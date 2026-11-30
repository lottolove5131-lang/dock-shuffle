import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  CommentResponse,
  ErrorResponse,
  InitResponse,
  LeaderboardEntry,
  SubmitRequest,
  SubmitResponse,
} from '../../shared/api';
import {
  dayNumber,
  generate,
  isSolved,
  puzzleNumber,
  replay,
  score,
  shareText,
} from '../../shared/puzzle';

export const api = new Hono();

const lbKey = (day: number) => `lb:${day}`;
const streakKey = (user: string) => `streak:${user}`;

const readLeaderboard = async (day: number): Promise<LeaderboardEntry[]> => {
  const rows = await redis.zRange(lbKey(day), 0, 9, { by: 'rank' });
  return rows.map((r) => ({ name: r.member, moves: r.score }));
};

const readStreak = async (user: string, day: number): Promise<number> => {
  const raw = await redis.get(streakKey(user));
  if (!raw) return 0;
  const [lastRaw, countRaw] = raw.split(',');
  const last = Number(lastRaw);
  const count = Number(countRaw);
  if (!Number.isFinite(last) || !Number.isFinite(count)) return 0;
  return last >= day - 1 ? count : 0;
};

const bumpStreak = async (user: string, day: number): Promise<number> => {
  const raw = await redis.get(streakKey(user));
  let count = 1;
  if (raw) {
    const [lastRaw, countRaw] = raw.split(',');
    const last = Number(lastRaw);
    const prev = Number(countRaw);
    if (last === day) return prev;
    if (last === day - 1) count = prev + 1;
  }
  await redis.set(streakKey(user), `${day},${count}`);
  return count;
};

const fail = (message: string): ErrorResponse => ({ status: 'error', message });

api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) return c.json(fail('postId is required'), 400);
  try {
    const day = dayNumber(new Date());
    const { state, par } = generate(day);
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const [bestRaw, streak, leaderboard] = await Promise.all([
      redis.zScore(lbKey(day), username),
      readStreak(username, day),
      readLeaderboard(day),
    ]);
    return c.json<InitResponse>({
      type: 'init',
      postId,
      username,
      day,
      puzzleNo: puzzleNumber(day),
      puzzle: state,
      par,
      best: bestRaw ?? null,
      streak,
      leaderboard,
    });
  } catch (error) {
    console.error('init failed', error);
    return c.json(fail('Could not load today\'s puzzle'), 400);
  }
});

api.post('/submit', async (c) => {
  const { postId } = context;
  if (!postId) return c.json(fail('postId is required'), 400);
  try {
    const body = await c.req.json<SubmitRequest>();
    const day = dayNumber(new Date());
    const { state, par } = generate(day);
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const end = Array.isArray(body.moves) ? replay(state, body.moves) : null;
    if (!end || !isSolved(end)) {
      const leaderboard = await readLeaderboard(day);
      return c.json<SubmitResponse>({
        type: 'submit',
        accepted: false,
        moves: 0,
        par,
        score: 0,
        best: 0,
        rank: null,
        streak: await readStreak(username, day),
        leaderboard,
        message: 'That move list does not solve today\'s puzzle.',
      });
    }
    const moves = body.moves.length;
    const previous = await redis.zScore(lbKey(day), username);
    const best = previous === undefined || moves < previous ? moves : previous;
    if (previous === undefined || moves < previous) {
      await redis.zAdd(lbKey(day), { member: username, score: moves });
      await redis.expire(lbKey(day), 60 * 60 * 24 * 14);
    }
    const streak = await bumpStreak(username, day);
    const rankRaw = await redis.zRank(lbKey(day), username);
    const leaderboard = await readLeaderboard(day);
    return c.json<SubmitResponse>({
      type: 'submit',
      accepted: true,
      moves,
      par,
      score: score(moves, par),
      best,
      rank: rankRaw === undefined ? null : rankRaw + 1,
      streak,
      leaderboard,
      message:
        moves <= par
          ? 'Perfect run. You matched par.'
          : `Solved in ${moves}. Par is ${par}.`,
    });
  } catch (error) {
    console.error('submit failed', error);
    return c.json(fail('Could not record that run'), 400);
  }
});

api.post('/comment', async (c) => {
  const { postId } = context;
  if (!postId) return c.json(fail('postId is required'), 400);
  try {
    const day = dayNumber(new Date());
    const { par } = generate(day);
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const best = await redis.zScore(lbKey(day), username);
    if (best === undefined) {
      return c.json(fail('Solve today\'s puzzle first, then share it.'), 400);
    }
    const text = shareText(puzzleNumber(day), best, par);
    try {
      await reddit.submitComment({
        id: postId,
        text,
        runAs: 'USER',
      });
      return c.json<CommentResponse>({
        type: 'comment',
        posted: true,
        text,
        message: 'Posted to the comments. Beat it!',
      });
    } catch (error) {
      console.error('comment failed', error);
      return c.json<CommentResponse>({
        type: 'comment',
        posted: false,
        text,
        message: 'Could not post for you. Your result is copied instead.',
      });
    }
  } catch (error) {
    console.error('comment route failed', error);
    return c.json(fail('Could not share that run'), 400);
  }
});
