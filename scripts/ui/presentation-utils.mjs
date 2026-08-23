/**
 * Pure presentation and Foundry-application boundary helpers.
 * Keep this module free of module state and feature imports.
 */
export function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
    })[character]);
}

/**
 * Accept an HTMLElement, the V1/jQuery-like render value, or a V2 Application.
 */
export function getApplicationElement(value) {
    const candidate = value?.element ?? value;
    if (candidate instanceof HTMLElement) return candidate;
    if (candidate?.[0] instanceof HTMLElement) return candidate[0];
    return null;
}
