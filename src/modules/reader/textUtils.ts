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
