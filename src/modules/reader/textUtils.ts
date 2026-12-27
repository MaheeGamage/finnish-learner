/**
 * Check if user has any text selected
 * @returns boolean - true if text is selected, false otherwise
 */
export const hasTextSelection = (): boolean => {
    const selection = window.getSelection();
    return !!(selection && selection.toString().trim().length > 0);
};

/** Strips punctuation around a word: `"Hei,` → `Hei`. Empty when the token has no letters. */
export const cleanToken = (token: string): string =>
    token.replace(/^[^a-zA-ZäöåÄÖÅ]+|[^a-zA-ZäöåÄÖÅ]+$/g, '');

const MAX_SENTENCE_LENGTH = 300;

/**
 * The sentence around one token, for text split on `/(\s+)/`. Sentences end at a line break, or at
 * . ! ? … unless the next word is lowercase, as after "esim." or in "6. joulukuuta". Empty when it
 * is too long to be useful as an example.
 */
export function sentenceAt(tokens: readonly string[], index: number): string {
    const endsAfter = (i: number): boolean => {
        if (/\n/.test(tokens[i])) return true;
        if (!/[.!?…]["'”’»)\]]*$/.test(tokens[i])) return false;
        const next = tokens.slice(i + 1).find((t) => t.trim() !== '');
        return !next || !/^["'”’»(\[]*[a-zåäö]/.test(next);
    };
    let start = index;
    while (start > 0 && !endsAfter(start - 1)) start--;
    let end = index;
    while (end < tokens.length - 1 && !endsAfter(end)) end++;
    const sentence = tokens.slice(start, end + 1).join('').replace(/\s+/g, ' ').trim();
    return sentence.length <= MAX_SENTENCE_LENGTH ? sentence : '';
}
