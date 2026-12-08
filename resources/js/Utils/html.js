/**
 * Strip HTML tags and decode HTML entities cleanly into readable plain text.
 * Prevents raw tags like <h4><div><p><span>...</span></p></div></h4> from showing in cards, tables, or textareas.
 */
export function stripHtml(raw, { preserveNewlines = false } = {}) {
    if (raw === null || raw === undefined) return '';
    const str = String(raw);
    if (!str.trim()) return '';

    const hasHtml = /<[a-z][\s\S]*>/i.test(str) || /&[a-z#0-9]+;/i.test(str);
    if (!hasHtml) {
        return preserveNewlines ? str.trim() : str.replace(/\s+/g, ' ').trim();
    }

    if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
        const prepared = preserveNewlines
            ? str
                  .replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi, '\n')
                  .replace(/<br\s*\/?>/gi, '\n')
            : str
                  .replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi, ' ')
                  .replace(/<br\s*\/?>/gi, ' ');

        const doc = new DOMParser().parseFromString(prepared, 'text/html');
        const text = doc.body?.textContent || '';

        return preserveNewlines
            ? text
                  .replace(/[ \t]+\n/g, '\n')
                  .replace(/\n{3,}/g, '\n\n')
                  .trim()
            : text.replace(/\s+/g, ' ').trim();
    }

    const stripped = str.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ');
    return stripped.replace(/\s+/g, ' ').trim();
}

/**
 * Strip HTML and truncate cleanly to maxLen characters with an ellipsis.
 */
export function stripHtmlExcerpt(raw, maxLen = 100) {
    const clean = stripHtml(raw, { preserveNewlines: false });
    if (!clean || clean.length <= maxLen) return clean;
    return clean.slice(0, maxLen).trimEnd() + '...';
}
