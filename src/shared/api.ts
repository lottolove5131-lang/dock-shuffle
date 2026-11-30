import type { Move, State } from './puzzle';

export type LeaderboardEntry = { name: string; moves: number };

export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  day: number;
  puzzleNo: number;
  puzzle: State;
  par: number;
  best: number | null;
  streak: number;
  leaderboard: LeaderboardEntry[];
};

export type SubmitRequest = { moves: Move[] };

export type SubmitResponse = {
  type: 'submit';
  accepted: boolean;
  moves: number;
  par: number;
  score: number;
  best: number;
  rank: number | null;
  streak: number;
  leaderboard: LeaderboardEntry[];
  message: string;
};

export type CommentResponse = {
  type: 'comment';
  posted: boolean;
  text: string;
  message: string;
};

export type ErrorResponse = { status: 'error'; message: string };
