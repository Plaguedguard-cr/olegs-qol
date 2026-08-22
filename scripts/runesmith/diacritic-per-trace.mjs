const MODULE_ID = "olegs-qol";
const PER_TRACE_OVERRIDE_FLAG = "perTraceOverride";

function getOverrideBaseRuneContentId(sourceActor) {
    const contentId = sourceActor?.flags?.[MODULE_ID]?.runesmith?.[PER_TRACE_OVERRIDE_FLAG]?.baseRuneContentId;
    return typeof contentId === "string" && contentId.startsWith("runesmith.rune.") ? contentId : null;
}

/** Returns whether this Runesmith has Per-'s one-use Trace permission for this exact base rune. */
export function hasRunesmithPerTraceOverride(sourceActor, baseRuneContentId) {
    return typeof baseRuneContentId === "string" && getOverrideBaseRuneContentId(sourceActor) === baseRuneContentId;
}

/** Records Per-'s minimal, actor-owned one-use permission after a successful Invocation. */
export async function grantRunesmithPerTraceOverride(sourceActor, baseRuneContentId) {
    if (!sourceActor?.uuid || typeof baseRuneContentId !== "string" || !baseRuneContentId.startsWith("runesmith.rune.")) return false;
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith.${PER_TRACE_OVERRIDE_FLAG}`]: { baseRuneContentId } }, {
        olegsQolRunesmithPerTraceOverride: true, olegsQolOperationId: foundry.utils.randomID(),
    });
    return hasRunesmithPerTraceOverride(sourceActor, baseRuneContentId);
}

/** Removes Per-'s permission only when this exact base rune successfully traces. */
export async function consumeRunesmithPerTraceOverride(sourceActor, baseRuneContentId) {
    if (!hasRunesmithPerTraceOverride(sourceActor, baseRuneContentId)) return false;
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith.-=${PER_TRACE_OVERRIDE_FLAG}`]: null }, {
        olegsQolRunesmithPerTraceOverride: true, olegsQolOperationId: foundry.utils.randomID(),
    });
    return !getOverrideBaseRuneContentId(sourceActor);
}
