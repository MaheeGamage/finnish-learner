import type { VocabLookup } from '../vocabStorage';

/** `exists`: the word was already there, so nothing was written. */
export type RecordResult = 'saved' | 'exists' | 'failed';

export interface VocabRepository {
  record(
    word: string,
    translation: string,
    sourceLang: string,
    targetLang: string,
    /** Sentence the word was met in. Kept only where the store has a place for it. */
    example?: string,
  ): Promise<RecordResult>;
  getAll(): Promise<VocabLookup[]>;
  clear(): Promise<boolean>;
}
