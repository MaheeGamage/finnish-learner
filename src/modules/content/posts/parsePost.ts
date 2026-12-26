import matter from 'gray-matter';
import { LEVELS, type Level, type Post } from './types.ts';

const isLevel = (v: unknown): v is Level => LEVELS.includes(v as Level);

/** Reads one post file (frontmatter + text). Throws on a bad file, naming what is wrong with it. */
export function parsePost(id: string, raw: string): Post {
  const { data, content } = matter(raw);
  const text = content.trim();
  const fail = (why: string): never => {
    throw new Error(`Feed post "${id}": ${why}`);
  };

  if (!text) fail('has no text');
  if (!isLevel(data.level)) return fail(`level must be one of ${LEVELS.join(', ')}`);
  if (!data.author || !data.emoji) fail('author and emoji are required');

  const post: Post = { id, kind: 'written', author: String(data.author), emoji: String(data.emoji), level: data.level, text };
  if (data.question === undefined) return post;

  if (!Array.isArray(data.options) || data.options.length < 2) return fail('a question needs at least two options');
  // Beginners get the question in English, so they are tested on the text and not on the question.
  const lang = post.level === 'A1' ? 'en' : 'fi';
  return { ...post, question: { lang, prompt: String(data.question), options: data.options.map(String) } };
}
