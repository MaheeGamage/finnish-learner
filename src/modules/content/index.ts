/**
 * content — public API
 * Sources reading content: whole texts for the Reader, short posts for the feed.
 */

export { getAllContentMetadata, getContentById, getContentFiles } from './contentLoader';
export type { ContentItem } from './contentLoader';
export type { ContentSource } from './ports/ContentSource';

export { loadPosts } from './posts/loadPosts';
export { splitSentences } from './posts/splitText';
export type { PostSource } from './ports/PostSource';
export { LEVELS } from './posts/types';
export type { Level, Post, PostKind, PostQuestion } from './posts/types';
