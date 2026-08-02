const C = (targetKinds, extra = {}) => Object.freeze({ targetKinds: Object.freeze(targetKinds), ...extra });

/** Declarative compatibility profiles for every ordinary Rune. */
export const ETCH_TARGET_PROFILES = Object.freeze({
    "runesmith.rune.atryl": C(["creature", "object"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }), "runesmith.rune.aiuen": C(["creature"]),
    "runesmith.rune.baruiel": C(["creature"], { willing: true }), "runesmith.rune.camonica": C(["creature"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }),
    "runesmith.rune.esvadir": C(["weapon", "unarmed"], { damageTypesAny: ["piercing", "slashing"] }),
    "runesmith.rune.holtrik": C(["shield"]), "runesmith.rune.ledria": C(["creature"]),
    "runesmith.rune.lyskel": C(["creature", "object"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }), "runesmith.rune.marssyl": C(["weapon", "unarmed"], { damageTypesAny: ["bludgeoning"] }),
    "runesmith.rune.oljinex": C(["shield"]), "runesmith.rune.pluuna": C(["creature", "armor"]),
    "runesmith.rune.ranshu": C(["creature", "object"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }), "runesmith.rune.rehgog": C(["creature"], { willing: true }),
    "runesmith.rune.sertum": C(["creature"]), "runesmith.rune.thullax": C(["creature", "object"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }),
    "runesmith.rune.tilus": C(["creature"]), "runesmith.rune.zohk": C(["creature"]),
    "runesmith.rune.astillu": C(["creature"]), "runesmith.rune.cruonign": C(["weapon"], { damageTypesAny: ["piercing", "slashing"] }),
    "runesmith.rune.feikris": C(["creature", "armor"]), "runesmith.rune.germantria": C(["creature"]),
    "runesmith.rune.ichelsu": C(["creature"]), "runesmith.rune.jurroz": C(["creature"]),
    "runesmith.rune.kojastri": C(["armor"]), "runesmith.rune.oraloq": C(["creature"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }),
    "runesmith.rune.piteregrin": C(["creature"]), "runesmith.rune.trolistri": C(["creature"]),
    "runesmith.rune.ulgatus": C(["armor"]), "runesmith.rune.yudici": C(["shield"]),
    "runesmith.rune.ochygholl": C(["creature"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }), "runesmith.rune.rovan": C(["creature"], { forbidAlliedCreatureTarget: true, oppositionTargetOnly: true }),
    // Scene squares are deliberately out of scope for this Etch stage.
    "runesmith.rune.xinsala": C(["unoccupied-square"]),
});

const TARGET_KINDS = new Set(["creature", "object", "armor", "shield", "weapon", "unarmed", "unoccupied-square"]);
const DAMAGE_TYPES = new Set(["bludgeoning", "piercing", "slashing"]);

export function getEtchTargetProfile(contentId) { return ETCH_TARGET_PROFILES[contentId] ?? null; }

export function validateEtchTargetProfiles(records) {
    const runes = records.filter((record) => record.kind === "rune");
    const ids = new Set(runes.map((record) => record.contentId));
    if (runes.length !== 32 || Object.keys(ETCH_TARGET_PROFILES).length !== 32) return false;
    for (const [contentId, profile] of Object.entries(ETCH_TARGET_PROFILES)) {
        if (!ids.has(contentId) || !Array.isArray(profile.targetKinds) || profile.targetKinds.length === 0 || profile.targetKinds.some((kind) => !TARGET_KINDS.has(kind))) return false;
        if (profile.damageTypesAny && (!Array.isArray(profile.damageTypesAny) || profile.damageTypesAny.length === 0 || profile.damageTypesAny.some((type) => !DAMAGE_TYPES.has(type)))) return false;
        if (profile.forbidAlliedCreatureTarget !== undefined && typeof profile.forbidAlliedCreatureTarget !== "boolean") return false;
        if (profile.oppositionTargetOnly !== undefined && typeof profile.oppositionTargetOnly !== "boolean") return false;
    }
    return true;
}
