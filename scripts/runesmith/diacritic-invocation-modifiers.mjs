import { getDiacriticCompatibility, validAttachedDiacritic } from "./diacritic-compatibility.mjs";
import { BY_YOUR_NAME_DIACRITIC_CONTENT_ID } from "./by-your-name.mjs";

export const TI_DAMAGE_TYPES = Object.freeze(["acid", "cold", "electricity", "fire"]);

const INVOCATION_DIACRITIC_IDS = new Set([
    "runesmith.diacritic.ur",
    "runesmith.diacritic.kit",
    "runesmith.diacritic.ti",
    "runesmith.diacritic.eck",
    "runesmith.diacritic.inth",
    "runesmith.diacritic.sar",
    BY_YOUR_NAME_DIACRITIC_CONTENT_ID,
]);
const SANCTIFIED_DAMAGE_TRAITS = new Set(["holy", "unholy"]);
const FORMULA_DAMAGE_TYPES = new Set([
    "acid", "bleed", "bludgeoning", "chaotic", "cold", "electricity",
    "evil", "fire", "force", "good", "lawful", "mental", "negative",
    "piercing", "poison", "positive", "slashing", "sonic", "spirit",
    "untyped", "vitality", "void",
]);

function isPositiveInteger(value) {
    return Number.isInteger(value) && value > 0;
}

function snapshotData(value) {
    if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
    if (Array.isArray(value)) return value.map(snapshotData);
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, snapshotData(entry)]));
    }
    return null;
}

export function isTiDamageType(value) {
    return TI_DAMAGE_TYPES.includes(value);
}

/**
 * Creates a per-Invocation snapshot after compatibility has been revalidated
 * against the exact application being consumed. It intentionally contains no
 * persistent Actor or application changes.
 */
export function getInvocationDiacriticModifier({ application, baseRune, applications = [], sourceActorUuid, runesmithLevel, tiDamageType = null }) {
    if (!isPositiveInteger(runesmithLevel) || !validAttachedDiacritic(application?.diacritic) ||
        !INVOCATION_DIACRITIC_IDS.has(application.diacritic.contentId) ||
        typeof application.applicationId !== "string" || !application.applicationId ||
        typeof sourceActorUuid !== "string" || !sourceActorUuid ||
        typeof baseRune?.contentId !== "string" || !baseRune.contentId ||
        typeof application.bearerActorUuid !== "string" || !application.bearerActorUuid ||
        getDiacriticCompatibility(application.diacritic, { ...baseRune, diacritic: null }, applications).compatible !== true) {
        return null;
    }

    const modifier = {
        applicationId: application.applicationId,
        sourceActorUuid,
        baseRuneContentId: baseRune.contentId,
        bearerActorUuid: application.bearerActorUuid,
        bearerTokenUuid: typeof application.bearerTokenUuid === "string" && application.bearerTokenUuid
            ? application.bearerTokenUuid
            : null,
        applicationOptions: snapshotData(application.options ?? {}),
        contentId: application.diacritic.contentId,
        damageStatusBonus: 0,
        nonlethal: false,
        bearerSaveStatusPenalty: 0,
        damageType: null,
        damageTrait: null,
        persistentSpiritDice: 0,
    };
    if (modifier.contentId === "runesmith.diacritic.ur") {
        modifier.damageStatusBonus = 2 + Math.floor(runesmithLevel / 2);
    } else if (modifier.contentId === "runesmith.diacritic.kit") {
        modifier.nonlethal = true;
        modifier.bearerSaveStatusPenalty = -1;
    } else if (modifier.contentId === "runesmith.diacritic.ti" && isTiDamageType(tiDamageType)) {
        modifier.damageType = tiDamageType;
    } else if (modifier.contentId === "runesmith.diacritic.ti") {
        return null;
    } else if (modifier.contentId === "runesmith.diacritic.eck") {
        modifier.damageType = "spirit";
        modifier.persistentSpiritDice = runesmithLevel >= 17 ? 2 : 1;
    } else if (modifier.contentId === "runesmith.diacritic.inth") {
        modifier.damageTrait = "unholy";
    } else if (modifier.contentId === "runesmith.diacritic.sar") {
        modifier.damageTrait = "holy";
    }
    // ChatMessage flag preparation normalizes this snapshot in place. It is
    // already detached from the application, so it must remain mutable here.
    return modifier;
}

export function isInvocationDiacriticModifier(value) {
    if (!value || typeof value !== "object" || !INVOCATION_DIACRITIC_IDS.has(value.contentId) ||
        typeof value.applicationId !== "string" || !value.applicationId ||
        typeof value.sourceActorUuid !== "string" || !value.sourceActorUuid ||
        typeof value.baseRuneContentId !== "string" || !value.baseRuneContentId ||
        typeof value.bearerActorUuid !== "string" || !value.bearerActorUuid ||
        (value.bearerTokenUuid !== null && (typeof value.bearerTokenUuid !== "string" || !value.bearerTokenUuid)) ||
        !value.applicationOptions || typeof value.applicationOptions !== "object" || Array.isArray(value.applicationOptions) ||
        !Number.isInteger(value.damageStatusBonus) || !Number.isInteger(value.bearerSaveStatusPenalty) ||
        typeof value.nonlethal !== "boolean" || (value.damageType !== null && !isTiDamageType(value.damageType) && value.damageType !== "spirit") ||
        (value.damageTrait !== undefined && value.damageTrait !== null && !SANCTIFIED_DAMAGE_TRAITS.has(value.damageTrait)) ||
        (value.persistentSpiritDice !== undefined && !Number.isInteger(value.persistentSpiritDice))) return false;
    const damageTrait = value.damageTrait ?? null;
    const persistentSpiritDice = value.persistentSpiritDice ?? 0;
    return (value.contentId === "runesmith.diacritic.ur" && value.damageStatusBonus > 0 && !value.nonlethal && !value.damageType && !damageTrait && persistentSpiritDice === 0) ||
        (value.contentId === "runesmith.diacritic.kit" && value.damageStatusBonus === 0 && value.nonlethal && value.bearerSaveStatusPenalty === -1 && !value.damageType && !damageTrait && persistentSpiritDice === 0) ||
        (value.contentId === "runesmith.diacritic.ti" && value.damageStatusBonus === 0 && !value.nonlethal && value.bearerSaveStatusPenalty === 0 && isTiDamageType(value.damageType) && !damageTrait && persistentSpiritDice === 0) ||
        (value.contentId === "runesmith.diacritic.eck" && value.damageStatusBonus === 0 && !value.nonlethal && value.bearerSaveStatusPenalty === 0 && value.damageType === "spirit" && !damageTrait && [1, 2].includes(persistentSpiritDice)) ||
        (value.contentId === "runesmith.diacritic.inth" && value.damageStatusBonus === 0 && !value.nonlethal && value.bearerSaveStatusPenalty === 0 && !value.damageType && damageTrait === "unholy" && persistentSpiritDice === 0) ||
        (value.contentId === "runesmith.diacritic.sar" && value.damageStatusBonus === 0 && !value.nonlethal && value.bearerSaveStatusPenalty === 0 && !value.damageType && damageTrait === "holy" && persistentSpiritDice === 0) ||
        (value.contentId === BY_YOUR_NAME_DIACRITIC_CONTENT_ID && value.damageStatusBonus === 0 && !value.nonlethal && value.bearerSaveStatusPenalty === 0 && !value.damageType && !damageTrait && persistentSpiritDice === 0);
}

/** Replaces only damage components belonging to the current Invocation. */
export function applyInvocationDamageType(formula, modifier = null) {
    if (typeof formula !== "string" || !isInvocationDiacriticModifier(modifier) || !modifier.damageType) return formula;
    return formula.replace(/\[(?:(persistent|precision|splash),)?([a-z-]+)\]/g,
        (match, category, damageType) => {
            const canReplace = modifier.contentId === "runesmith.diacritic.eck"
                ? FORMULA_DAMAGE_TYPES.has(damageType)
                : isTiDamageType(damageType);
            return canReplace ? `[${category ? `${category},` : ""}${modifier.damageType}]` : match;
        });
}

/** Resolves the single Invocation damage state shared by its label and roll. */
export function getInvocationDamagePresentation({ formula, displayFormula, damageType, modifier = null }) {
    const resolvedFormula = applyInvocationDamageType(formula, modifier);
    const statusBonus = isInvocationDiacriticModifier(modifier) ? modifier.damageStatusBonus : 0;
    return {
        formula: resolvedFormula,
        displayFormula: statusBonus > 0 ? `${displayFormula} + ${statusBonus}` : displayFormula,
        damageType: isInvocationDiacriticModifier(modifier) && modifier.damageType ? modifier.damageType : damageType,
    };
}
