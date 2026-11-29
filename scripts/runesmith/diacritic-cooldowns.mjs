const MODULE_ID = "olegs-qol";
const COOLDOWN_FLAG = "runesmithDiacriticCooldown";
const DIACRITIC_COOLDOWNS = Object.freeze({
    "runesmith.diacritic.av": Object.freeze({
        nameKey: "OLEGSQOL.Runesmith.avCooldownName",
        descriptionKey: "OLEGSQOL.Runesmith.avCooldownDescription",
        unavailableKey: "avCooldownUnavailable",
        slug: "effect-runesmith-diacritic-av-cooldown",
    }),
    "runesmith.diacritic.per": Object.freeze({
        nameKey: "OLEGSQOL.Runesmith.perCooldownName",
        descriptionKey: "OLEGSQOL.Runesmith.perCooldownDescription",
        unavailableKey: "perCooldownUnavailable",
        slug: "effect-runesmith-diacritic-per-cooldown",
    }),
    "runesmith.diacritic.sun": Object.freeze({
        nameKey: "OLEGSQOL.Runesmith.sunCooldownName",
        descriptionKey: "OLEGSQOL.Runesmith.sunCooldownDescription",
        unavailableKey: "sunCooldownUnavailable",
        slug: "effect-runesmith-diacritic-sun-cooldown",
    }),
    "runesmith.diacritic.nesh": Object.freeze({
        nameKey: "OLEGSQOL.Runesmith.neshCooldownName",
        descriptionKey: "OLEGSQOL.Runesmith.neshCooldownDescription",
        unavailableKey: "neshCooldownUnavailable",
        slug: "effect-runesmith-diacritic-nesh-cooldown",
    }),
});

function isCooldownEffect(effect, sourceActorUuid, contentId) {
    const marker = effect?.flags?.[MODULE_ID]?.[COOLDOWN_FLAG];
    return effect?.type === "effect" && marker?.sourceActorUuid === sourceActorUuid &&
        marker?.contentId === contentId;
}

/** Returns the authoritative cooldown Effect for a source Runesmith, if any. */
export function getRunesmithDiacriticCooldownEffect(sourceActor, contentId) {
    if (!sourceActor?.uuid || typeof contentId !== "string") return null;
    return [...(sourceActor.items ?? [])].find((effect) =>
        isCooldownEffect(effect, sourceActor.uuid, contentId)
    ) ?? null;
}

/** Returns whether a source Runesmith currently has a matching cooldown Effect. */
export function isRunesmithDiacriticOnCooldown(sourceActor, contentId) {
    return Boolean(getRunesmithDiacriticCooldownEffect(sourceActor, contentId));
}

/** Returns the localized Runesmith key for an explicitly supported cooldown. */
export function getRunesmithDiacriticCooldownUnavailableKey(contentId) {
    return DIACRITIC_COOLDOWNS[contentId]?.unavailableKey ?? null;
}

/**
 * Creates the visible PF2e Effect used as the authoritative cooldown state.
 * This intentionally has no real-time timer: PF2e owns expiry/removal.
 */
export async function startRunesmithDiacriticCooldown(sourceActor, contentId) {
    const cooldown = DIACRITIC_COOLDOWNS[contentId];
    if (!sourceActor?.uuid || !cooldown) return false;
    if (isRunesmithDiacriticOnCooldown(sourceActor, contentId)) return true;
    const [effect] = await sourceActor.createEmbeddedDocuments("Item", [{
        name: game.i18n.localize(cooldown.nameKey),
        type: "effect",
        img: "modules/olegs-qol/assets/icons/runesmith-diacritic-red.webp",
        system: {
            description: {
                value: game.i18n.localize(cooldown.descriptionKey),
                gm: "",
            },
            rules: [],
            slug: cooldown.slug,
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 10, unit: "minutes", expiry: null, sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                [COOLDOWN_FLAG]: {
                    contentId,
                    sourceActorUuid: sourceActor.uuid,
                },
            },
        },
    }]);
    return Boolean(effect && isCooldownEffect(effect, sourceActor.uuid, contentId));
}
