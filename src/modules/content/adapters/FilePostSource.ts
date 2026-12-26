import fs from 'fs/promises';
import path from 'path';
import type { PostSource } from '../ports/PostSource';
import type { Post } from '../posts/types';
import { parsePost } from '../posts/parsePost';

const POSTS_DIRECTORY = path.join(process.cwd(), 'public', 'content', 'finnish-feed');

/** Posts written for the feed, one markdown file each. A broken file is reported and skipped. */
export const filePostSource: PostSource = {
  async list() {
    const names = (await fs.readdir(POSTS_DIRECTORY)).filter((name) => name.endsWith('.md')).sort();
    const posts = await Promise.all(
      names.map(async (name): Promise<Post | null> => {
        try {
          return parsePost(name.replace(/\.md$/, ''), await fs.readFile(path.join(POSTS_DIRECTORY, name), 'utf8'));
        } catch (error) {
          console.error(error);
          return null;
        }
      }),
    );
    return posts.filter((post): post is Post => post !== null);
  },
};
