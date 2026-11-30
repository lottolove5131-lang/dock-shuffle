import { reddit } from '@devvit/web/server';
import { dayNumber, puzzleNumber } from '../../shared/puzzle';

export const createPost = async () => {
  const no = puzzleNumber(dayNumber(new Date()));
  return await reddit.submitCustomPost({
    title: `Dock Shuffle #${no}: sort the containers in as few moves as you can`,
  });
};
