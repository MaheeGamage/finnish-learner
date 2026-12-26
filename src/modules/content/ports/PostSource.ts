import type { Post } from '../posts/types';

/** Anything that can supply short posts: written for the feed, or cut from longer texts. */
export interface PostSource {
  list(): Promise<Post[]>;
}
