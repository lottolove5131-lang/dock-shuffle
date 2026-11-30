# Dock Shuffle

A two-minute daily container puzzle for Reddit. Every day a new puzzle appears, the same one for everyone. Sort the containers in as few moves as you can, then compare with the rest of the community on the leaderboard and in the comments.

All containers are fictional colored blocks. No real brands, ports or companies appear anywhere.

## How to play

1. Open the day's post and tap **Play today's puzzle**.
2. Seven stacks hold five colors, four containers each. Two stacks start empty.
3. Tap a stack to pick up its top container, then tap another stack to drop it. A container can go onto an empty stack or onto a stack whose top container has the same color. A stack holds at most four.
4. The puzzle is solved when every stack is empty or holds four containers of one color.
5. Fewer moves score higher. **Par** is the true minimum, found by an exact solver on the server, so a perfect run scores 1000 and each extra move costs 25 points.
6. **Undo** and **Reset** are always available until you solve it.

Letters on the containers (R, T, G, B, V for red, teal, gold, blue, violet) mean color is never the only signal.

## What makes it a daily game

- **One puzzle per day, same for everyone.** The puzzle is generated from the UTC day number, and the server checks that it is solvable and computes par with a breadth-first search.
- **Server-verified runs.** The client sends its move list, and the server replays it from the day's puzzle. Only valid, solved runs reach the leaderboard.
- **Daily leaderboard.** The ten fastest solvers of the day, stored in a Redis sorted set that expires after two weeks.
- **Streaks.** Solve on consecutive days to grow your streak.
- **Comments.** After solving, **Share to the comments** posts a spoiler-free result (moves, par, a bar) as your comment, so the thread becomes the place to compete and compare.
- **A new post every day.** A scheduled task posts the next puzzle at 00:00 UTC, and moderators can also create today's post from the subreddit menu.

## Tech

- Devvit Web with a React client, a Hono server and Redis storage.
- `src/shared/puzzle.ts` holds the pure puzzle rules (generation, legal moves, exact solver, scoring, replay). It is shared by the client and the server.
- `tests/puzzle.test.ts` checks the properties that matter: the same seed always gives the same puzzle, every puzzle is solvable with a par of at least 12, moves never lose or invent containers, illegal moves change nothing, scores never rise with more moves, and the share text is well formed.

Run the tests with:

```
node --experimental-strip-types --no-warnings=ExperimentalWarning --test tests/puzzle.test.ts
```

## Develop

```
npm install
npm run test:types
npm run dev        # devvit playtest
```

## Permissions

- Redis, for the leaderboard and streaks.
- Reddit API, to create the daily post.
- `SUBMIT_COMMENT` as the user, only when the player taps **Share to the comments**. If it is not allowed, the result is copied to the clipboard instead.

## Credits

Original game design and code. The template scaffolding comes from the Devvit React starter.
