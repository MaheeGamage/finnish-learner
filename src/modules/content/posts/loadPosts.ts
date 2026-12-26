import { unstable_cache } from 'next/cache';
import type { PostSource } from '../ports/PostSource';
import type { Post } from './types';
import { mixPosts } from './mixPosts';
import { filePostSource } from '../adapters/FilePostSource';
import { createSplitPostSource } from '../adapters/SplitPostSource';
import { localFilesContentSource } from '../adapters/LocalFilesContentSource';
import { yleSelkoContentSource } from '../adapters/YleSelkoContentSource';

const NEWS_REFRESH_SECONDS = 3_600;

// The feed page renders on every visit, and the news takes several requests to fetch. Cached, a visit
// gets the last copy at once and refreshes it in the background. Files are quick, so they aren't cached.
const newsSource: PostSource = {
  list: unstable_cache(
    async () => {
      const posts = await createSplitPostSource(yleSelkoContentSource, { kind: 'news', level: 'B1', emoji: '📰' }).list();
      // Errors are not cached, so one failed fetch doesn't hide the news for the next hour.
      if (posts.length === 0) throw new Error('No news available');
      return posts;
    },
    ['feed-news'],
    { revalidate: NEWS_REFRESH_SECONDS },
  ),
};

// Where feed posts come from. Add a source here and the feed picks it up.
const SOURCES: PostSource[] = [
  filePostSource,
  createSplitPostSource(localFilesContentSource, { kind: 'story', level: 'A2', emoji: '📖' }),
  newsSource,
];

const SOURCE_TIMEOUT_MS = 5_000;

/** Posts from one source, or none if it fails or is slow, so news being down never blocks the rest. */
async function listOrEmpty(source: PostSource): Promise<Post[]> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Post source timed out')), SOURCE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([source.list(), timeout]);
  } catch (error) {
    console.error('[loadPosts] Source skipped:', error);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** Every post the feed can show. */
export async function loadPosts(): Promise<Post[]> {
  return mixPosts(await Promise.all(SOURCES.map(listOrEmpty)));
}
