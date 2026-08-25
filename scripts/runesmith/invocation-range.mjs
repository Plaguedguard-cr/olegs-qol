const DISTANT_INVOCATION_FEAT_SLUG = "distant-invocation";
const DISTANT_INVOCATION_RANGE_BONUS = 30;

/** Returns whether the actor currently has the Distant Invocation class feat. */
export function hasDistantInvocation(actor) {
    return actor?.itemTypes?.feat?.some((feat) =>
        feat?.type === "feat" && (feat.slug ?? feat.system?.slug) === DISTANT_INVOCATION_FEAT_SLUG
    ) ?? false;
}

/** Applies Distant Invocation only to a Rune Invocation's target/point range. */
export function getRunesmithInvocationRange(actor, baseRange) {
    const range = Number(baseRange);
    if (!Number.isFinite(range)) return baseRange;
    return range + (hasDistantInvocation(actor) ? DISTANT_INVOCATION_RANGE_BONUS : 0);
}
