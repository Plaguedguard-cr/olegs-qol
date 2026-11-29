const MODULE_ID = "olegs-qol";

export const BY_YOUR_NAME_FEAT_SLUG = "by-your-name";
export const BY_YOUR_NAME_DIACRITIC_CONTENT_ID = "runesmith.diacritic.by-your-name";
export const BY_YOUR_NAME_EFFECT_FLAG = "byYourName";
export const BY_YOUR_NAME_ACTIVE_EFFECT_SLUG = "by-your-name";
export const BY_YOUR_NAME_IMMUNITY_EFFECT_SLUG = "by-your-name-immunity";
export const BY_YOUR_NAME_ICON = `modules/${MODULE_ID}/assets/by-your-name.webp`;

export function hasByYourName(actor) {
    return Boolean(actor?.itemTypes?.feat?.some((item) => item?.type === "feat" &&
        (item.slug ?? item.system?.slug) === BY_YOUR_NAME_FEAT_SLUG));
}

export function getByYourNameDiacriticRecord() {
    return Object.freeze({
        contentId: BY_YOUR_NAME_DIACRITIC_CONTENT_ID,
        documentId: "by-your-name",
        uuid: null,
        virtual: true,
        kind: "diacritic",
        level: 1,
        name: game.i18n.localize("OLEGSQOL.Runesmith.byYourName.diacriticName"),
        shortName: game.i18n.localize("OLEGSQOL.Runesmith.byYourName.diacriticShortName"),
        description: game.i18n.localize("OLEGSQOL.Runesmith.byYourName.diacriticDescription"),
        img: BY_YOUR_NAME_ICON,
        traits: Object.freeze([]),
    });
}

/** Returns feat-granted diacritics without adding them to the packaged registry.
 * Their content IDs remain stable application identities, while the base twelve
 * continue to be the registry's complete ordinary diacritic set. */
export function getFeatGrantedRunesmithDiacritics(actor) {
    return hasByYourName(actor)
        ? Object.freeze([getByYourNameDiacriticRecord()])
        : Object.freeze([]);
}

export function getRunesmithDiacriticRecord(contentId) {
    return contentId === BY_YOUR_NAME_DIACRITIC_CONTENT_ID
        ? getByYourNameDiacriticRecord()
        : null;
}

export function getByYourNameEffectData(effect) {
    const data = effect?.flags?.[MODULE_ID]?.[BY_YOUR_NAME_EFFECT_FLAG];
    return data && typeof data === "object" && !Array.isArray(data) &&
        data.feature === BY_YOUR_NAME_FEAT_SLUG && typeof data.sourceActorUuid === "string" && data.sourceActorUuid
        ? data
        : null;
}

export function getByYourNameImmunity(targetActor, sourceActorUuid) {
    return [...(targetActor?.items ?? [])].find((effect) => {
        const data = getByYourNameEffectData(effect);
        return effect?.type === "effect" && !effect.system?.expired &&
            effect.system?.slug === BY_YOUR_NAME_IMMUNITY_EFFECT_SLUG &&
            data?.role === "immunity" && data.sourceActorUuid === sourceActorUuid;
    }) ?? null;
}

export function getByYourNameActiveEffect(targetActor, sourceActorUuid) {
    return [...(targetActor?.items ?? [])].find((effect) => {
        const data = getByYourNameEffectData(effect);
        return effect?.type === "effect" && !effect.system?.expired &&
            effect.system?.slug === BY_YOUR_NAME_ACTIVE_EFFECT_SLUG &&
            ["success", "criticalSuccess"].includes(data?.result) && data.sourceActorUuid === sourceActorUuid;
    }) ?? null;
}

/** Target-aware invocation policy. It deliberately reads persistent Effect data,
 * so a reload cannot make an attached diacritic active by itself. */
export function getByYourNameInvocationBenefits({ sourceActor, sourceActorUuid = sourceActor?.uuid, application, targetActor }) {
    if (!sourceActorUuid || application?.diacritic?.contentId !== BY_YOUR_NAME_DIACRITIC_CONTENT_ID ||
        targetActor?.documentName !== "Actor") return { active: false, savePenalty: 0, damageBonus: 0 };
    const effect = getByYourNameActiveEffect(targetActor, sourceActorUuid);
    if (!effect) return { active: false, savePenalty: 0, damageBonus: 0 };
    const result = getByYourNameEffectData(effect)?.result;
    return {
        active: true,
        savePenalty: -2,
        damageBonus: result === "criticalSuccess" && Number.isFinite(Number(sourceActor?.level)) ? Math.floor(Number(sourceActor.level) / 2) : 0,
        result,
    };
}
