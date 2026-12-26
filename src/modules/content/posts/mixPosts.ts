import { LEVELS, type Post } from './types.ts';

/**
 * Merges the sources level by level, taking one post from each in turn, so no level opens with a
 * run of the same kind. Order within a source is kept: the parts of a story stay in sequence.
 */
export function mixPosts(sources: Post[][]): Post[] {
  return LEVELS.flatMap((level) => {
    const lists = sources.map((posts) => posts.filter((post) => post.level === level));
    const longest = Math.max(0, ...lists.map((list) => list.length));
    return Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list.slice(i, i + 1))).flat();
  });
}
