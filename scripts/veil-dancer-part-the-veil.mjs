const MODULE_ID = "olegs-qol";
const PART_THE_VEIL_EFFECT_SLUG = "olegs-qol-part-the-veil";
const PART_THE_VEIL_EFFECT_FLAG = "partTheVeil";

function getItemSlug(item) {
    return item?.slug ?? item?.system?.slug ?? null;
}

// Shared module-Effect check for every feature that requires Part the Veil.
// It deliberately excludes localized names and the Concealed condition granted
// by the Effect, which are not authoritative proof that the veil is active.
export function getPartTheVeilEffects(actor) {
    return [...(actor?.itemTypes?.effect ?? [])].filter((effect) =>
        getItemSlug(effect) === PART_THE_VEIL_EFFECT_SLUG &&
        effect.flags?.[MODULE_ID]?.[PART_THE_VEIL_EFFECT_FLAG]?.actorUuid === actor?.uuid
    );
}
/** The module Effect is the authoritative granter for its Concealed child. */
export function getPartTheVeilConcealed(effect) {
    const actor = effect?.actor;
    return [...(actor?.items ?? [])].find((item) =>
        item?.type === "condition" && getItemSlug(item) === "concealed" &&
        item.flags?.pf2e?.grantedBy?.id === effect.id
    ) ?? null;
}
