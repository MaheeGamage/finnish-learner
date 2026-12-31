import type { sheets_v4 } from 'googleapis';

/** The tabs of the learner's feed (decision 007): texts, questions, their order, and a history. */
export const CONTENT_TAB = 'Content';
export const QUIZ_TAB = 'Quiz';
export const FEED_TAB = 'Feed';
export const LOG_TAB = 'Log';

/** Tabs the app uses for something other than words. */
const OTHER_TABS: readonly string[] = [CONTENT_TAB, QUIZ_TAB, FEED_TAB, LOG_TAB];

/**
 * Title of the tab with the words: "Vocabulary", or else the first one that isn't used for something
 * else. When every tab has such a name, it is the first tab, as it was before there was a feed.
 */
export function findVocabTab(sheets: sheets_v4.Schema$Sheet[] | undefined): string | undefined {
  const titles = (sheets ?? []).flatMap((sheet) => sheet.properties?.title ?? []);
  return (
    titles.find((title) => title === 'Vocabulary') ?? titles.find((title) => !OTHER_TABS.includes(title)) ?? titles[0]
  );
}
