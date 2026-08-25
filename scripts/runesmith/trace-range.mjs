import { getDrawnInVitalInkTargetActorUuid } from "./drawn-in-vital-ink.mjs";

const GENERATIONAL_RUNE_SINGER_FEAT_SLUG = "generational-rune-singer";
const BASE_RANGED_TRACE_RANGE = 30;
const GENERATIONAL_RUNE_SINGER_TRACE_RANGE = 60;
const DRAWN_IN_VITAL_INK_TRACE_RANGE = 60;

/** Returns the normal ranged Trace Rune limit for the source Runesmith. */
export function getRunesmithTraceRange(actor, targetActor = null) {
    const hasGenerationalRuneSinger = actor?.itemTypes?.feat?.some((feat) =>
        feat?.type === "feat" && (feat.slug ?? feat.system?.slug) === GENERATIONAL_RUNE_SINGER_FEAT_SLUG
    ) ?? false;
    const ordinaryRange = hasGenerationalRuneSinger
        ? GENERATIONAL_RUNE_SINGER_TRACE_RANGE
        : BASE_RANGED_TRACE_RANGE;
    const vitalInkTargetUuid = getDrawnInVitalInkTargetActorUuid(actor);
    return targetActor?.uuid === vitalInkTargetUuid
        ? Math.max(ordinaryRange, DRAWN_IN_VITAL_INK_TRACE_RANGE)
        : ordinaryRange;
}
