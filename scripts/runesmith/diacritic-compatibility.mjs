const DIACRITIC_IDS = Object.freeze([
    "runesmith.diacritic.av", "runesmith.diacritic.en", "runesmith.diacritic.fob",
    "runesmith.diacritic.kit", "runesmith.diacritic.per", "runesmith.diacritic.sun",
    "runesmith.diacritic.ti", "runesmith.diacritic.ur", "runesmith.diacritic.eck",
    "runesmith.diacritic.inth", "runesmith.diacritic.nesh", "runesmith.diacritic.sar",
]);

const DAMAGE_RUNES = new Set([
    "runesmith.rune.atryl", "runesmith.rune.camonica", "runesmith.rune.esvadir",
    "runesmith.rune.lyskel", "runesmith.rune.marssyl", "runesmith.rune.pluuna",
    "runesmith.rune.ranshu", "runesmith.rune.thullax", "runesmith.rune.cruonign",
    "runesmith.rune.germantria", "runesmith.rune.kojastri",
    "runesmith.rune.oraloq", "runesmith.rune.trolistri", "runesmith.rune.ochygholl",
    "runesmith.rune.rovan",
]);
const ELEMENTAL_DAMAGE_RUNES = new Set([
    "runesmith.rune.atryl", "runesmith.rune.lyskel", "runesmith.rune.ranshu", "runesmith.rune.thullax",
    "runesmith.rune.kojastri",
]);
const SINGLE_COPY_DIACRITICS = new Set([
    "runesmith.diacritic.av", "runesmith.diacritic.per", "runesmith.diacritic.sun", "runesmith.diacritic.nesh",
]);
const ETCHED_RUNE_DIACRITIC_ICON = "modules/olegs-qol/assets/icons/runesmith-rune-diacritic.png";
const TRACED_RUNE_ICON = "modules/olegs-qol/assets/icons/runesmith-rune-traced.png";
const TRACED_RUNE_DIACRITIC_ICON = "modules/olegs-qol/assets/icons/runesmith-rune-diacritic-traced.png";

/** Stable content-ID compatibility data derived from the packaged Runesmith documents. */
export const DIACRITIC_COMPATIBILITY = Object.freeze(Object.fromEntries(DIACRITIC_IDS.map((contentId) => [contentId, Object.freeze({
    contentId,
    damageRequired: ["runesmith.diacritic.en", "runesmith.diacritic.kit", "runesmith.diacritic.ti", "runesmith.diacritic.ur", "runesmith.diacritic.eck"].includes(contentId),
    nonDamageRequired: contentId === "runesmith.diacritic.fob",
    elementalDamageRequired: contentId === "runesmith.diacritic.ti",
    forbiddenTraits: contentId === "runesmith.diacritic.kit" ? Object.freeze(["death", "void"]) : Object.freeze([]),
    singleCopy: SINGLE_COPY_DIACRITICS.has(contentId),
})])));

export function isDiacriticContentId(contentId) {
    return typeof contentId === "string" && Object.hasOwn(DIACRITIC_COMPATIBILITY, contentId);
}

export function validAttachedDiacritic(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value) &&
        typeof value.applicationId === "string" && value.applicationId && isDiacriticContentId(value.contentId));
}

export function getEtchedRunesUsedSlots(applications) {
    if (!Array.isArray(applications)) return 0;
    return applications.length + applications.filter((application) => validAttachedDiacritic(application?.diacritic)).length;
}

export function getRuneShortName(record) {
    return String(record?.shortName ?? record?.name ?? "").split(",", 1)[0].trim() || null;
}

export function getCompositeRuneName(baseRune, diacritic) {
    const baseName = getRuneShortName(baseRune);
    const prefix = getRuneShortName(diacritic);
    return prefix && baseName ? `${prefix}${baseName}` : baseName ?? prefix ?? null;
}

/** Shared application presentation for repertoire rows and bearer Effects. */
export function getRunesmithApplicationIcon(baseRune, diacritic, placement = "etched") {
    const attached = validAttachedDiacritic(diacritic);
    if (placement === "traced") return attached ? TRACED_RUNE_DIACRITIC_ICON : TRACED_RUNE_ICON;
    return attached ? ETCHED_RUNE_DIACRITIC_ICON : baseRune?.img ?? "";
}

export function getDiacriticCompatibility(diacritic, baseRune, applications = []) {
    if (!isDiacriticContentId(diacritic?.contentId) || baseRune?.kind !== "rune") return { compatible: false, reason: "invalid" };
    const profile = DIACRITIC_COMPATIBILITY[diacritic.contentId];
    if (validAttachedDiacritic(baseRune?.diacritic)) return { compatible: false, reason: "alreadyAttached" };
    if (profile.damageRequired && !DAMAGE_RUNES.has(baseRune.contentId)) return { compatible: false, reason: "damageRequired" };
    if (profile.nonDamageRequired && DAMAGE_RUNES.has(baseRune.contentId)) return { compatible: false, reason: "nonDamageRequired" };
    if (profile.elementalDamageRequired && !ELEMENTAL_DAMAGE_RUNES.has(baseRune.contentId)) return { compatible: false, reason: "elementalDamageRequired" };
    const traits = new Set(baseRune.traits ?? []);
    if (profile.forbiddenTraits.some((trait) => traits.has(trait))) return { compatible: false, reason: "forbiddenTrait" };
    if (profile.singleCopy && applications.some((application) => validAttachedDiacritic(application?.diacritic) && application.diacritic.contentId === diacritic.contentId && application.applicationId !== baseRune.applicationId)) return { compatible: false, reason: "singleCopy" };
    return { compatible: true, reason: null };
}

export function validateDiacriticCompatibility(records) {
    const diacritics = records.filter((record) => record.kind === "diacritic");
    return diacritics.length === DIACRITIC_IDS.length && diacritics.every((record) => isDiacriticContentId(record.contentId));
}
