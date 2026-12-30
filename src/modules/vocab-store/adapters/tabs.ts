import type { sheets_v4 } from 'googleapis';

/** The tab holding the story the learner is reading (decision 007). */
export const STORY_TAB = 'Feed';

/** Tabs the app uses for something other than words. */
const OTHER_TABS: readonly string[] = [STORY_TAB];

/** Title of the tab with the words: "Vocabulary", or else the first one that isn't used for something else. */
export function findVocabTab(sheets: sheets_v4.Schema$Sheet[] | undefined): string | undefined {
  const titles = (sheets ?? []).flatMap((sheet) => sheet.properties?.title ?? []);
  return titles.find((title) => title === 'Vocabulary') ?? titles.find((title) => !OTHER_TABS.includes(title));
}
