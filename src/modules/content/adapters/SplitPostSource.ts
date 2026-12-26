import type { ContentSource } from '../ports/ContentSource';
import type { PostSource } from '../ports/PostSource';
import type { Level, PostKind } from '../posts/types';
import { splitText } from '../posts/splitText';

/** Turns any source of long texts into posts by cutting each text into short parts, in order. */
export function createSplitPostSource(
  source: ContentSource,
  { kind, level, emoji }: { kind: PostKind; level: Level; emoji: string },
): PostSource {
  return {
    async list() {
      const items = await Promise.all(
        // The list has the better title: a news page only calls itself "Selkouutiset", without the date.
        (await source.list()).map(async ({ id, title }) => ({ title, item: await source.getById(id) })),
      );
      return items.flatMap(({ title, item }) => {
        if (!item) return [];
        // Library files repeat their title as the first line; the post header already shows it.
        const body = item.content.trimStart();
        const parts = splitText(body.startsWith(item.title) ? body.slice(item.title.length) : body);
        return parts.map((text, i) => ({
          id: `${item.id}#${i + 1}`,
          kind,
          author: parts.length > 1 ? `${title} (${i + 1}/${parts.length})` : title,
          emoji,
          level,
          text,
        }));
      });
    },
  };
}
