// Text passed to the reader in a link: `/#text=...` or `/?text=...`.
// The `#` form never leaves the browser, so it has no server length limit and stays out of logs.
const TEXT_PARAM = 'text';

export type LinkedText = {
    text: string;
    /** The same address without the text, so a refresh doesn't open the link again. */
    urlWithoutText: string;
};

export const parseLinkedText = (href: string): LinkedText | null => {
    const url = new URL(href);
    const hashParams = new URLSearchParams(url.hash.slice(1));
    const text = hashParams.get(TEXT_PARAM) || url.searchParams.get(TEXT_PARAM);
    if (!text?.trim()) return null;

    if (hashParams.has(TEXT_PARAM)) {
        hashParams.delete(TEXT_PARAM);
        url.hash = hashParams.toString();
    }
    url.searchParams.delete(TEXT_PARAM);
    return { text, urlWithoutText: url.pathname + url.search + url.hash };
};

/** Returns the text in the current address, if any, and removes it from the address bar. */
export const takeLinkedText = (): string | null => {
    const linked = parseLinkedText(window.location.href);
    if (!linked) return null;
    // Passing null lets Next.js keep its own history state and learn the new address.
    window.history.replaceState(null, '', linked.urlWithoutText);
    return linked.text;
};
