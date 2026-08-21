const MODULE_ID = "olegs-qol";
const SUN_DIACRITIC_CONTENT_ID = "runesmith.diacritic.sun";
const COOLDOWN_FLAG = "runesmithDiacriticCooldown";

function isCooldownEffect(effect, sourceActorUuid, contentId) {
    const marker = effect?.flags?.[MODULE_ID]?.[COOLDOWN_FLAG];
    return effect?.type === "effect" && marker?.sourceActorUuid === sourceActorUuid &&
        marker?.contentId === contentId;
}

/** Returns whether a source Runesmith currently has a matching cooldown Effect. */
export function isRunesmithDiacriticOnCooldown(sourceActor, contentId) {
    return Boolean(sourceActor?.uuid && typeof contentId === "string" &&
        [...(sourceActor.items ?? [])].some((effect) => isCooldownEffect(effect, sourceActor.uuid, contentId)));
}

/**
 * Creates the visible PF2e Effect used as the authoritative cooldown state.
 * This intentionally has no real-time timer: PF2e owns expiry/removal.
 */
export async function startRunesmithDiacriticCooldown(sourceActor, contentId) {
    if (!sourceActor?.uuid || contentId !== SUN_DIACRITIC_CONTENT_ID) return false;
    if (isRunesmithDiacriticOnCooldown(sourceActor, contentId)) return true;
    const [effect] = await sourceActor.createEmbeddedDocuments("Item", [{
        name: game.i18n.localize("OLEGSQOL.Runesmith.sunCooldownName"),
        type: "effect",
        img: "modules/olegs-qol/assets/icons/runesmith-diacritic-red.png",
        system: {
            description: {
                value: game.i18n.localize("OLEGSQOL.Runesmith.sunCooldownDescription"),
                gm: "",
            },
            rules: [],
            slug: "effect-runesmith-diacritic-sun-cooldown",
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
