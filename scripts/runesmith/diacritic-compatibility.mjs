import { BY_YOUR_NAME_DIACRITIC_CONTENT_ID } from "./by-your-name.mjs";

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
    "runesmith.rune.kojastri",
    "runesmith.rune.oraloq", "runesmith.rune.ochygholl",
]);
// Keep Eck compatibility explicit. When a new damage-dealing rune gets a
// completed Invocation flow, test it with Eck- and add it here only after the live test passes.
const ECK_DAMAGE_RUNES = new Set([
    "runesmith.rune.atryl", "runesmith.rune.camonica", "runesmith.rune.esvadir",
    "runesmith.rune.lyskel", "runesmith.rune.ranshu", "runesmith.rune.thullax",
    "runesmith.rune.kojastri", "runesmith.rune.oraloq", "runesmith.rune.cruonign",
]);
const ECK_PENDING_DAMAGE_RUNES = new Set([
    "runesmith.rune.marssyl", "runesmith.rune.pluuna",
    "runesmith.rune.ochygholl",
]);
// En- deliberately has its own explicit set. It accepts every currently
// implemented Invocation that actually deals damage, including Marssyl's
// next-Strike damage, but excludes broad-classification false positives and
// runes without a working damage Invocation.
const EN_DAMAGE_RUNES = new Set([
    "runesmith.rune.atryl", "runesmith.rune.camonica", "runesmith.rune.esvadir",
    "runesmith.rune.lyskel", "runesmith.rune.marssyl", "runesmith.rune.ranshu",
    "runesmith.rune.thullax", "runesmith.rune.kojastri", "runesmith.rune.oraloq",
    "runesmith.rune.cruonign", "runesmith.rune.ochygholl",
]);
const ELEMENTAL_DAMAGE_RUNES = new Set([
    "runesmith.rune.atryl", "runesmith.rune.lyskel", "runesmith.rune.ranshu", "runesmith.rune.thullax",
    "runesmith.rune.kojastri",
]);
const SINGLE_COPY_DIACRITICS = new Set([
    "runesmith.diacritic.av", "runesmith.diacritic.per", "runesmith.diacritic.sun", "runesmith.diacritic.nesh",
]);
const FOB_COMPATIBLE_BASE_RUNE_IDS = new Set([
    "runesmith.rune.baruiel", "runesmith.rune.holtrik", "runesmith.rune.ledria",
    "runesmith.rune.rehgog", "runesmith.rune.sertum", "runesmith.rune.tilus",
    "runesmith.rune.astillu", "runesmith.rune.ichelsu", "runesmith.rune.jurroz",
    "runesmith.rune.ulgatus", "runesmith.rune.yudici", "runesmith.rune.aiuen",
    "runesmith.rune.piteregrin",
]);
const ETCHED_RUNE_DIACRITIC_ICON = "modules/olegs-qol/assets/icons/runesmith-rune-diacritic.webp";
const TRACED_RUNE_ICON = "modules/olegs-qol/assets/icons/runesmith-rune-traced.webp";
const TRACED_RUNE_DIACRITIC_ICON = "modules/olegs-qol/assets/icons/runesmith-rune-diacritic-traced.webp";

/** Stable content-ID compatibility data derived from the packaged Runesmith documents. */
export const DIACRITIC_COMPATIBILITY = Object.freeze({
    ...Object.fromEntries(DIACRITIC_IDS.map((contentId) => [contentId, Object.freeze({
    contentId,
    damageRequired: ["runesmith.diacritic.kit", "runesmith.diacritic.ti", "runesmith.diacritic.ur", "runesmith.diacritic.eck"].includes(contentId),
    enDamageRequired: contentId === "runesmith.diacritic.en",
    nonDamageRequired: contentId === "runesmith.diacritic.fob",
    elementalDamageRequired: contentId === "runesmith.diacritic.ti",
    forbiddenTraits: contentId === "runesmith.diacritic.kit" ? Object.freeze(["death", "void"]) : Object.freeze([]),
    singleCopy: SINGLE_COPY_DIACRITICS.has(contentId),
    })])),
    // This is a feat-granted virtual diacritic, not a thirteenth packaged
    // record. It deliberately has the ordinary one-slot compatibility policy.
    [BY_YOUR_NAME_DIACRITIC_CONTENT_ID]: Object.freeze({
        contentId: BY_YOUR_NAME_DIACRITIC_CONTENT_ID,
        damageRequired: false,
        enDamageRequired: false,
        nonDamageRequired: false,
        elementalDamageRequired: false,
        forbiddenTraits: Object.freeze([]),
        singleCopy: false,
    }),
});

export function isDiacriticContentId(contentId) {
    return typeof contentId === "string" && Object.hasOwn(DIACRITIC_COMPATIBILITY, contentId);
}

/** Fob- has an intentionally closed compatibility list, independent of damage classification. */
export function isFobCompatibleBaseRuneContentId(contentId) {
    return typeof contentId === "string" && FOB_COMPATIBLE_BASE_RUNE_IDS.has(contentId);
}

/** En- only accepts base runes with a completed damage Invocation. */
export function isEnCompatibleDamageRuneContentId(contentId) {
    return typeof contentId === "string" && EN_DAMAGE_RUNES.has(contentId);
}

/** Every general damage rune must have an explicit Eck- support decision. */
export function validateEckDamageRuneClassification() {
    const classifications = [ECK_DAMAGE_RUNES, ECK_PENDING_DAMAGE_RUNES];
    if (classifications.some((runes) => [...runes].some((contentId) => !DAMAGE_RUNES.has(contentId)))) return false;
    return [...DAMAGE_RUNES].every((contentId) =>
        ECK_DAMAGE_RUNES.has(contentId) !== ECK_PENDING_DAMAGE_RUNES.has(contentId)
    );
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
    if (diacritic?.contentId === BY_YOUR_NAME_DIACRITIC_CONTENT_ID && prefix && baseName) return `${prefix} — ${baseName}`;
    return prefix && baseName ? `${prefix}${baseName}` : baseName ?? prefix ?? null;
}

/** Shared application presentation for repertoire rows and bearer Effects. */
export function getRunesmithApplicationIcon(baseRune, diacritic, placement = "etched") {
    const attached = validAttachedDiacritic(diacritic);
    if (placement === "traced") return attached ? TRACED_RUNE_DIACRITIC_ICON : TRACED_RUNE_ICON;
    return attached ? ETCHED_RUNE_DIACRITIC_ICON : baseRune?.img ?? "";
}

/** Keep a saved PNG when it represents the same application art. */
export function getSynchronizedRunesmithEffectIcon(currentIcon, desiredIcon) {
    const hasLegacyPng = [ETCHED_RUNE_DIACRITIC_ICON, TRACED_RUNE_ICON, TRACED_RUNE_DIACRITIC_ICON]
        .includes(desiredIcon);
    if (hasLegacyPng && currentIcon === desiredIcon.replace(/\.webp$/, ".png")) return currentIcon;
    return desiredIcon;
}

export function getDiacriticCompatibility(diacritic, baseRune, applications = []) {
    if (!isDiacriticContentId(diacritic?.contentId) || baseRune?.kind !== "rune") return { compatible: false, reason: "invalid" };
    const profile = DIACRITIC_COMPATIBILITY[diacritic.contentId];
    if (validAttachedDiacritic(baseRune?.diacritic)) return { compatible: false, reason: "alreadyAttached" };
    if (diacritic.contentId === "runesmith.diacritic.fob" && !isFobCompatibleBaseRuneContentId(baseRune.contentId)) {
        return { compatible: false, reason: "fobBaseRuneRequired" };
    }
    if (diacritic.contentId === "runesmith.diacritic.eck" && !ECK_DAMAGE_RUNES.has(baseRune.contentId)) {
        return { compatible: false, reason: "eckBaseRuneRequired" };
    }
    if (profile.enDamageRequired && !isEnCompatibleDamageRuneContentId(baseRune.contentId)) {
        return { compatible: false, reason: "enBaseRuneRequired" };
    }
    if (profile.damageRequired && !DAMAGE_RUNES.has(baseRune.contentId)) return { compatible: false, reason: "damageRequired" };
    if (profile.nonDamageRequired && diacritic.contentId !== "runesmith.diacritic.fob" && DAMAGE_RUNES.has(baseRune.contentId)) return { compatible: false, reason: "nonDamageRequired" };
    if (profile.elementalDamageRequired && !ELEMENTAL_DAMAGE_RUNES.has(baseRune.contentId)) return { compatible: false, reason: "elementalDamageRequired" };
    const traits = new Set(baseRune.traits ?? []);
    if (profile.forbiddenTraits.some((trait) => traits.has(trait))) return { compatible: false, reason: "forbiddenTrait" };
    if (profile.singleCopy && applications.some((application) => validAttachedDiacritic(application?.diacritic) && application.diacritic.contentId === diacritic.contentId && application.applicationId !== baseRune.applicationId)) return { compatible: false, reason: "singleCopy" };
    return { compatible: true, reason: null };
}

export function validateDiacriticCompatibility(records) {
    const diacritics = records.filter((record) => record.kind === "diacritic");
    return validateEckDamageRuneClassification() && diacritics.length === DIACRITIC_IDS.length &&
        diacritics.every((record) => DIACRITIC_IDS.includes(record.contentId));
}
