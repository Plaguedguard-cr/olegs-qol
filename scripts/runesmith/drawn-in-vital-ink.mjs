const MODULE_ID = "olegs-qol";

export const DRAWN_IN_VITAL_INK_FEAT_SLUG = "drawn-in-vital-ink";
export const DRAWN_IN_VITAL_INK_EFFECT_SLUG = "effect-drawn-in-vital-ink";
export const DRAWN_IN_VITAL_INK_FLAG = "drawnInVitalInk";
export const DRAWN_IN_VITAL_INK_TARGET_EFFECT_SLUG =
    "effect-drawn-in-vital-ink-target";
export const DRAWN_IN_VITAL_INK_TARGET_FLAG = "drawnInVitalInkTarget";

function getEffectFlag(effect) {
    return effect?.flags?.[MODULE_ID]?.[DRAWN_IN_VITAL_INK_FLAG] ?? null;
}

export function getDrawnInVitalInkEffectData(effect) {
    const data = getEffectFlag(effect);
    return effect?.type === "effect" &&
        effect?.system?.slug === DRAWN_IN_VITAL_INK_EFFECT_SLUG &&
        data?.feature === DRAWN_IN_VITAL_INK_FEAT_SLUG &&
        typeof data.targetActorUuid === "string" && data.targetActorUuid
        ? data
        : null;
}

/** Uses the feat's PF2e slug rather than its localized display name. */
export function hasDrawnInVitalInk(actor) {
    return actor?.itemTypes?.feat?.some(
        (feat) =>
            feat?.type === "feat" &&
            (feat.slug ?? feat.system?.slug) === DRAWN_IN_VITAL_INK_FEAT_SLUG
    ) ?? false;
}

export function getDrawnInVitalInkEffects(actor) {
    return (actor?.itemTypes?.effect ?? []).filter((effect) => {
        const flag = getDrawnInVitalInkEffectData(effect);
        return (
            flag &&
            !effect.system?.expired
        );
    });
}

/**
 * The Effect is the sole persistent Vital Ink state. Once it expires or is
 * deleted there is no actor-level fallback flag to leave stale range access.
 */
export function getDrawnInVitalInkTargetActorUuid(actor) {
    return getDrawnInVitalInkEffects(actor)[0]?.flags?.[MODULE_ID]?.[
        DRAWN_IN_VITAL_INK_FLAG
    ]?.targetActorUuid ?? null;
}

/** PF2e exposes IWR entries structurally on the creature actor. */
export function isBleedImmune(actor) {
    return (actor?.system?.attributes?.immunities ?? []).some(
        (immunity) => immunity?.type === "bleed"
    );
}
