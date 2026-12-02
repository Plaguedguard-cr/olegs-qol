import { runeRegistry } from "./rune-registry.mjs";
import { escapeHtml } from "../ui/presentation-utils.mjs";
import { getRunesmithCharacterLevel } from "./repertoire-app.mjs";
import { getPreparedUnarmedStrikes, matchesEtchDamageRequirement } from "./etched-runes.mjs";
import { getEtchTargetProfile } from "./etch-target-profiles.mjs";
import { getRunesmithApplicationIcon, getSynchronizedRunesmithEffectIcon, validAttachedDiacritic } from "./diacritic-compatibility.mjs";
import { getIndexedRuneEffects } from "./document-index.mjs";

const MODULE_ID = "olegs-qol";
const FLAG_KEY = "passiveRuneEffect";
const PLUUNA_STEALTH_PENALTY_EFFECT_ID = "PluunaStealth001";
const PLUUNA_STEALTH_PENALTY_EFFECT_UUID = `Compendium.${MODULE_ID}.effects.Item.${PLUUNA_STEALTH_PENALTY_EFFECT_ID}`;
const YUDICI_AC_BONUS_EFFECT_ID = "YudiciACBonus001";
const YUDICI_AC_BONUS_EFFECT_UUID = `Compendium.${MODULE_ID}.effects.Item.${YUDICI_AC_BONUS_EFFECT_ID}`;
const JURROZ_OFF_GUARD_EFFECT_ID = "JurzOffGuard0001";
const JURROZ_OFF_GUARD_EFFECT_UUID = `Compendium.${MODULE_ID}.effects.Item.${JURROZ_OFF_GUARD_EFFECT_ID}`;
const PITEREGRIN_TRANSPOSITION_ACTION_ID = "PitrTransAct0001";
const PITEREGRIN_TRANSPOSITION_ACTION_UUID = `Compendium.${MODULE_ID}.effects.Item.${PITEREGRIN_TRANSPOSITION_ACTION_ID}`;
const AIUEN_TELEPORT_ACTION_ID = "AiuenGateAct0001";
const AIUEN_TELEPORT_ACTION_UUID = `Compendium.${MODULE_ID}.effects.Item.${AIUEN_TELEPORT_ACTION_ID}`;
// Retained only to reconcile the invalid embedded Aura Effects created by the
// previous implementation. New Pluuna applications never create this role.
const PLUUNA_AURA_EFFECT_ROLE = "pluuna-aura-effect";
const ULGATUS_ACTIVE_EFFECT_ROLE = "ulgatus-active";
const ULGATUS_COOLDOWN_EFFECT_ROLE = "ulgatus-cooldown";
const SUPPORTED_CONTENT_IDS = new Set([
    "runesmith.rune.kojastri",
    "runesmith.rune.astillu",
    "runesmith.rune.feikris",
    "runesmith.rune.atryl",
    "runesmith.rune.oraloq",
    "runesmith.rune.baruiel",
    "runesmith.rune.thullax",
    "runesmith.rune.camonica",
    "runesmith.rune.lyskel",
    "runesmith.rune.ledria",
    "runesmith.rune.rehgog",
    "runesmith.rune.holtrik",
    "runesmith.rune.oljinex",
    "runesmith.rune.esvadir",
    "runesmith.rune.marssyl",
    "runesmith.rune.cruonign",
    "runesmith.rune.germantria",
    "runesmith.rune.ranshu",
    "runesmith.rune.pluuna",
    "runesmith.rune.sertum",
    "runesmith.rune.tilus",
    "runesmith.rune.ichelsu",
    "runesmith.rune.ulgatus",
    "runesmith.rune.jurroz",
    "runesmith.rune.yudici",
    "runesmith.rune.zohk",
    "runesmith.rune.piteregrin",
    "runesmith.rune.aiuen",
    "runesmith.rune.trolistri",
    "runesmith.rune.rovan",
    "runesmith.rune.ochygholl",
]);
const KOJASTRI_ENERGY_TYPES = new Set(["cold", "electricity", "fire"]);
const SANCTIFIED_DIACRITIC_EFFECTS = Object.freeze({
    "runesmith.diacritic.inth": Object.freeze({ bearerTrait: "holy", damageTrait: "unholy" }),
    "runesmith.diacritic.sar": Object.freeze({ bearerTrait: "unholy", damageTrait: "holy" }),
});
const PF2E_ENFEEBLED_CONDITION_UUID = "Compendium.pf2e.conditionitems.Item.MIRkyAjyBeXivMa7";
const PF2E_DOOMED_CONDITION_UUID = "Compendium.pf2e.conditionitems.Item.3uh1r86TzbQvosxv";

export function getApplicationEffectTraits(application) {
    const diacriticTrait = validAttachedDiacritic(application?.diacritic)
        ? SANCTIFIED_DIACRITIC_EFFECTS[application.diacritic.contentId]?.damageTrait ?? null
        : null;
    return [
        ...(application?.contentId === "runesmith.rune.kojastri" ? [getKojastriEnergyType(application)].filter(Boolean) : []),
        ...[diacriticTrait].filter(Boolean),
    ];
}

function isRunesmithChangesEnabled() {
    try {
        return Boolean(game.settings.get(MODULE_ID, "runesmithChangesEnabled"));
    } catch {
        return false;
    }
}

function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readApplications(sourceActor) {
    const applications = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications ?? {};
    const etched = Array.isArray(applications.etched)
        ? applications.etched.filter((application) => application?.tattooInvokeProxy !== true)
        : [];
    const tattoo = Array.isArray(applications.tattoo)
        ? applications.tattoo.filter((application) => application?.dormant !== true)
        : [];
    return [...etched, ...tattoo];
}

function getPassiveFlags(effect) {
    return effect?.flags?.[MODULE_ID]?.[FLAG_KEY] ?? null;
}

function isPassiveEffect(effect) {
    const flags = getPassiveFlags(effect);
    return effect?.type === "effect" && isObject(flags) && typeof flags.applicationId === "string";
}

function passiveEffectRole(effectOrFlags) {
    const flags = effectOrFlags?.applicationId ? effectOrFlags : getPassiveFlags(effectOrFlags);
    return [PLUUNA_AURA_EFFECT_ROLE, ULGATUS_ACTIVE_EFFECT_ROLE, ULGATUS_COOLDOWN_EFFECT_ROLE].includes(flags?.role)
        ? flags.role
        : "main";
}

function getUlgatusEffectState(application) {
    return application?.options?.ulgatusState === "cooldown" ? "cooldown" : "active";
}

function passiveEffectKey(effectOrFlags) {
    const flags = effectOrFlags?.applicationId ? effectOrFlags : getPassiveFlags(effectOrFlags);
    return flags ? `${flags.applicationId}:${passiveEffectRole(flags)}` : null;
}

function isLegacyTilusSourceSideEffect(actor, effect, sourceActor) {
    const flags = getPassiveFlags(effect);
    return flags?.contentId === "runesmith.rune.tilus" && flags?.sourceActorUuid === sourceActor?.uuid && actor?.uuid === sourceActor?.uuid;
}

function hasSanctifiedDiacritic(application) {
    return validAttachedDiacritic(application?.diacritic) &&
        Object.hasOwn(SANCTIFIED_DIACRITIC_EFFECTS, application.diacritic.contentId);
}

function isSupportedApplication(application) {
    return isObject(application) && typeof application.applicationId === "string" &&
        (SUPPORTED_CONTENT_IDS.has(application.contentId) || hasSanctifiedDiacritic(application));
}

function getRunesmithLevel(actor) {
    return getRunesmithCharacterLevel(actor) ?? 1;
}

function lediraBonus(sourceActor) {
    const level = getRunesmithLevel(sourceActor);
    return level >= 17 ? 3 : level >= 9 ? 2 : 1;
}

function feikrisAthleticsBonus(sourceActor) {
    return getRunesmithLevel(sourceActor) >= 17 ? 3 : 2;
}

export function getOljinexHardnessBonus(sourceActor) {
    const level = getRunesmithLevel(sourceActor);
    return level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2;
}

function normalizeLoreNameSlug(value) {
    return String(value ?? "").trim().replace(/(\p{Lowercase_Letter})(\p{Uppercase_Letter}(?=$|[\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Join_Control}]))/gu, "$1-$2").toLowerCase().replace(/['’]/gu, "")
        .replace(/[^\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Join_Control}]/gu, " ")
        .trim().replace(/[-\s]+/gu, "-");
}

function getPassiveConfiguration(application, actor = null) {
    const passive = application?.options?.passive;
    const legacyBySlug = new Map((actor?.itemTypes?.lore ?? []).map((item) => [item.slug, item]));
    const loreTargets = Array.isArray(passive?.loreTargets) ? passive.loreTargets : (Array.isArray(passive?.loreSlugs)
        ? passive.loreSlugs.flatMap((slug) => {
            const item = legacyBySlug.get(slug);
            return item ? [{ type: "existing", itemId: item.id, slug: item.slug }] : [];
        }) : []);
    if (application.contentId === "runesmith.rune.kojastri") {
        return { energyType: KOJASTRI_ENERGY_TYPES.has(passive?.energyType) ? passive.energyType : "" };
    }
    if (application.contentId === "runesmith.rune.sertum") {
        return { loreTargets };
    }
    if (application.contentId === "runesmith.rune.tilus") {
        return { languageSlug: typeof passive?.languageSlug === "string" ? passive.languageSlug : "", loreTargets };
    }
    return null;
}

function getLoreTargets(actor, targets) {
    const itemsById = new Map((actor?.itemTypes?.lore ?? []).map((item) => [item.id, item]));
    const seen = new Set();
    return (Array.isArray(targets) ? targets : []).flatMap((target) => {
        let slug = "";
        let label = "";
        if (target?.type === "existing") {
            const item = itemsById.get(target.itemId);
            slug = item?.slug ?? item?.system?.slug ?? "";
            label = item?.name ?? "";
        } else if (target?.type === "named") {
            label = typeof target.label === "string" ? target.label.trim() : "";
            slug = normalizeLoreNameSlug(label);
        }
        if (!slug || !label || seen.has(slug)) return [];
        seen.add(slug);
        return [{ slug, label }];
    });
}

function hasBaseLanguage(actor, slug) {
    const values = actor?._source?.system?.details?.languages?.value;
    return Array.isArray(values) && values.includes(slug);
}

function tilusNeedsLanguageRule(actor, languageSlug) {
    return !hasBaseLanguage(actor, languageSlug);
}

function localizeLanguage(slug) {
    const key = globalThis.CONFIG?.PF2E?.languages?.[slug];
    return typeof key === "string" ? game.i18n.localize(key) : slug;
}

async function resolveUuid(uuid) {
    if (typeof uuid !== "string" || !uuid) return null;
    try {
        return await fromUuid(uuid);
    } catch {
        return null;
    }
}

function resolveEmbeddedItem(actor, uuid) {
    if (actor?.documentName !== "Actor" || typeof uuid !== "string" || !uuid) return null;
    return [...(actor.items ?? [])].find((item) => item?.uuid === uuid) ?? null;
}

async function resolveCarrierActor(uuid, bearerActor = null) {
    const resolved = await resolveUuid(uuid);
    if (resolved?.documentName === "Actor") return resolved;
    return bearerActor?.documentName === "Actor" && bearerActor.uuid === uuid ? bearerActor : null;
}

function matchesProvidedBearer(actor, bearerActor) {
    return !bearerActor || actor?.uuid === bearerActor.uuid;
}

/**
 * Resolves the one passive Effect carrier for both Etched and Traced
 * applications. A Traced synthetic Token Actor may be supplied explicitly:
 * unlike world actors it cannot always be recovered through game.actors.
 */
export async function resolvePassiveRuneCarrier(application, { bearerActor = null } = {}) {
    if (!isSupportedApplication(application)) return null;

    // Inth-/Sar- apply to the bearer of every compatible base rune, including
    // a rune that otherwise has no passive Effect implementation.
    if (hasSanctifiedDiacritic(application)) {
        const actor = await resolveCarrierActor(application.bearerActorUuid, bearerActor);
        return actor?.documentName === "Actor" ? { actor, item: null, strike: null } : null;
    }

    if (application.targetKind === "custom") return null;

    if (application.targetKind === "creature") {
        if (![
            "runesmith.rune.astillu",
            "runesmith.rune.feikris",
            "runesmith.rune.ledria",
            "runesmith.rune.rehgog",
            "runesmith.rune.pluuna",
            "runesmith.rune.sertum",
            "runesmith.rune.tilus",
            "runesmith.rune.ichelsu",
            "runesmith.rune.oraloq",
            "runesmith.rune.jurroz",
            "runesmith.rune.atryl",
            "runesmith.rune.baruiel",
            "runesmith.rune.thullax",
            "runesmith.rune.camonica",
            "runesmith.rune.germantria",
            "runesmith.rune.ranshu",
            "runesmith.rune.lyskel",
            "runesmith.rune.zohk",
            "runesmith.rune.piteregrin",
            "runesmith.rune.aiuen",
            "runesmith.rune.trolistri",
            "runesmith.rune.rovan",
            "runesmith.rune.ochygholl",
        ].includes(application.contentId)) return null;
        const actor = await resolveCarrierActor(application.targetUuid, bearerActor);
        if (application.contentId === "runesmith.rune.ranshu" && actor?.uuid !== application.bearerActorUuid) return null;
        return actor?.documentName === "Actor" && matchesProvidedBearer(actor, bearerActor) ? { actor, item: null } : null;
    }

    if (application.targetKind === "item") {
        const item = await resolveUuid(application.targetUuid) ?? resolveEmbeddedItem(bearerActor, application.targetUuid);
        const actor = item?.actor ?? null;
        if (item?.documentName !== "Item" || actor?.documentName !== "Actor") return null;
        if (!matchesProvidedBearer(actor, bearerActor)) return null;
        if (["runesmith.rune.holtrik", "runesmith.rune.oljinex"].includes(application.contentId) && item.type !== "shield") return null;
        if (application.contentId === "runesmith.rune.yudici" && item.type !== "shield") return null;
        if (["runesmith.rune.esvadir", "runesmith.rune.marssyl", "runesmith.rune.cruonign"].includes(application.contentId) &&
            (item.type !== "weapon" || !matchesEtchDamageRequirement(getEtchTargetProfile(application.contentId), item))) return null;
        if (["runesmith.rune.pluuna", "runesmith.rune.feikris", "runesmith.rune.kojastri", "runesmith.rune.ulgatus"].includes(application.contentId) && item.type !== "armor") return null;
        return { actor, item, strike: null };
    }

    if (!["runesmith.rune.esvadir", "runesmith.rune.marssyl", "runesmith.rune.cruonign"].includes(application.contentId) || application.targetKind !== "strike") return null;
    const actor = await resolveCarrierActor(application.bearerActorUuid, bearerActor);
    if (actor?.documentName !== "Actor" || !matchesProvidedBearer(actor, bearerActor)) return null;
    const strike = getPreparedUnarmedStrikes(actor).find((candidate) =>
        candidate.id === application.strikeId && candidate.itemUuid === application.targetUuid
    );
    if (!strike || !matchesEtchDamageRequirement(getEtchTargetProfile(application.contentId), strike.strike)) return null;
    return { actor, item: null, strike };
}

function effectNameKey(contentId, application = null) {
    if (contentId === "runesmith.rune.ulgatus" && getUlgatusEffectState(application) === "cooldown") {
        return "Runesmith.passiveEffects.ulgatusCooldownName";
    }
    return {
        "runesmith.rune.astillu": "Runesmith.passiveEffects.astilluName",
        "runesmith.rune.feikris": "Runesmith.passiveEffects.feikrisName",
        "runesmith.rune.ledria": "Runesmith.passiveEffects.ledriaName",
        "runesmith.rune.rehgog": "Runesmith.passiveEffects.rehgogName",
        "runesmith.rune.holtrik": "Runesmith.passiveEffects.holtrikName",
        "runesmith.rune.oljinex": "Runesmith.passiveEffects.oljinexName",
        "runesmith.rune.esvadir": "Runesmith.passiveEffects.esvadirName",
        "runesmith.rune.marssyl": "Runesmith.passiveEffects.marssylName",
        "runesmith.rune.cruonign": "Runesmith.passiveEffects.cruonignName",
        "runesmith.rune.germantria": "Runesmith.passiveEffects.germantriaName",
        "runesmith.rune.atryl": "Runesmith.passiveEffects.atrylName",
        "runesmith.rune.oraloq": "Runesmith.passiveEffects.oraloqName",
        "runesmith.rune.baruiel": "Runesmith.passiveEffects.baruielName",
        "runesmith.rune.thullax": "Runesmith.passiveEffects.thullaxName",
        "runesmith.rune.camonica": "Runesmith.passiveEffects.camonicaName",
        "runesmith.rune.lyskel": "Runesmith.passiveEffects.lyskelName",
        "runesmith.rune.ranshu": "Runesmith.passiveEffects.ranshuName",
        "runesmith.rune.pluuna": "Runesmith.passiveEffects.pluunaName",
        "runesmith.rune.sertum": "Runesmith.passiveEffects.sertumName",
        "runesmith.rune.tilus": "Runesmith.passiveEffects.tilusName",
        "runesmith.rune.ichelsu": "Runesmith.passiveEffects.ichelsuName",
        "runesmith.rune.ulgatus": "Runesmith.passiveEffects.ulgatusName",
        "runesmith.rune.jurroz": "Runesmith.passiveEffects.jurrozName",
        "runesmith.rune.yudici": "Runesmith.passiveEffects.yudiciName",
        "runesmith.rune.zohk": "Runesmith.passiveEffects.zohkName",
        "runesmith.rune.kojastri": "Runesmith.passiveEffects.kojastriName",
        "runesmith.rune.piteregrin": "Runesmith.passiveEffects.piteregrinName",
        "runesmith.rune.aiuen": "Runesmith.passiveEffects.aiuenName",
        "runesmith.rune.trolistri": "Runesmith.passiveEffects.trolistriName",
        "runesmith.rune.rovan": "Runesmith.passiveEffects.rovanName",
        "runesmith.rune.ochygholl": "Runesmith.passiveEffects.ochyghollName",
    }[contentId] ?? null;
}

function esvadirStrike(carrier) {
    return carrier.item ?? carrier.strike?.strike?.item ?? null;
}

function esvadirPersistentBleed(carrier) {
    const dice = Number(esvadirStrike(carrier)?.system?.damage?.dice);
    return Number.isInteger(dice) && dice > 0 ? dice * 2 : null;
}

function esvadirPredicate(carrier) {
    if (carrier.item?.id) return `item:id:${carrier.item.id}`;
    return carrier.strike?.predicate ?? null;
}

export function getEsvadirPassiveRules(carrier) {
    const value = esvadirPersistentBleed(carrier);
    const predicate = esvadirPredicate(carrier);
    return value && predicate ? [{
        key: "FlatModifier",
        selector: ["strike-damage"],
        slug: "esvadir-rune-of-whetstones",
        type: "untyped",
        value,
        damageType: "bleed",
        damageCategory: "persistent",
        predicate: [predicate],
    }] : [];
}

export function getEsvadirPassiveDescription(carrier, localize) {
    return localize("Runesmith.passiveEffects.esvadirDescription", {
        strikeName: esvadirStrike(carrier)?.name ?? carrier.strike?.name ?? "",
        value: esvadirPersistentBleed(carrier) ?? 0,
    });
}

export function getRanshuPassiveDamage(sourceActor) {
    const level = getRunesmithLevel(sourceActor);
    return 3 + Math.floor((level - 1) / 2);
}

export function getCamonicaPassiveDamage(sourceActor) {
    const level = getRunesmithLevel(sourceActor);
    return 2 + Math.floor((level - 1) / 2);
}

export function getAtrylResistanceReduction(sourceActor) {
    const level = getRunesmithLevel(sourceActor);
    return 5 + Math.floor((level - 1) / 2);
}

export function getAtrylPassiveDescription(sourceActor, localize) {
    return localize("Runesmith.passiveEffects.atrylDescription", {
        value: getAtrylResistanceReduction(sourceActor),
    });
}

function marssylStrike(carrier) {
    return carrier.item ?? carrier.strike?.strike?.item ?? null;
}

function marssylPredicate(carrier) {
    return carrier.item?.id ? `item:id:${carrier.item.id}` : carrier.strike?.predicate ?? null;
}

function getMarssylPassiveRules(carrier) {
    const predicate = marssylPredicate(carrier);
    // Rule elements on this Effect have the Effect as `@item`; PF2e exposes
    // the current Strike's actual weapon through the roll-time `@weapon`.
    return predicate ? [{
        key: "FlatModifier",
        selector: ["strike-damage"],
        slug: "marssyl-rune-of-impact",
        type: "untyped",
        value: "@weapon.system.damage.dice",
        damageType: "bludgeoning",
        damageCategory: "splash",
        predicate: [predicate],
    }] : [];
}

export function getCruonignScaling(sourceActor) {
    const steps = Math.max(0, Math.floor((getRunesmithLevel(sourceActor) - 9) / 2));
    return Object.freeze({ strikeDamage: 3 + steps, invocationDice: 4 + steps, healing: 12 + (steps * 3) });
}

/** The printed Germantria healing progression: 20 at 9th, then +5 per two levels. */
export function getGermantriaHealing(sourceActor) {
    const steps = Math.max(0, Math.floor((getRunesmithLevel(sourceActor) - 9) / 2));
    return Math.min(45, 20 + (steps * 5));
}

function cruonignStrike(carrier) {
    return carrier.item ?? carrier.strike?.strike?.item ?? null;
}

function getCruonignPassiveRules(application, sourceActor, carrier) {
    const predicate = carrier.item?.id ? `item:id:${carrier.item.id}` : carrier.strike?.predicate ?? null;
    if (!predicate) return [];
    return [{
        key: "FlatModifier", selector: ["strike-damage"], slug: "cruonign-rune-of-leeching", type: "untyped",
        value: getCruonignScaling(sourceActor).strikeDamage,
        damageType: application?.diacritic?.contentId === "runesmith.diacritic.eck" ? "spirit" : "void",
        predicate: [predicate],
    }];
}

export function getThullaxResistanceReduction(sourceActor) {
    return Math.ceil(getRunesmithLevel(sourceActor) / 2);
}

export function getThullaxPassiveDescription(sourceActor, localize) {
    return localize("Runesmith.passiveEffects.thullaxDescription", {
        value: getThullaxResistanceReduction(sourceActor),
    });
}

export function getKojastriEnergyType(application) {
    const energyType = application?.options?.passive?.energyType;
    return KOJASTRI_ENERGY_TYPES.has(energyType) ? energyType : null;
}

export function getKojastriScaling(sourceActor) {
    const steps = Math.max(0, Math.floor((getRunesmithLevel(sourceActor) - 9) / 2));
    return { resistance: 4 + steps, retaliationDamage: 2 + steps, invocationDice: 8 + 2 * steps };
}

function getPreparedAtrylEffectFlags(effect) {
    const passive = getPassiveFlags(effect);
    if (passive?.contentId === "runesmith.rune.atryl") return passive;
    const traced = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
    return traced?.type === "traced-rune-placeholder" && traced?.contentId === "runesmith.rune.atryl" ? traced : null;
}

function getStoredAtrylReduction(flags) {
    const reduction = Number(flags?.atrylReduction);
    return Number.isInteger(reduction) && reduction > 0 ? reduction : null;
}

function getPreparedThullaxEffectFlags(effect) {
    const passive = getPassiveFlags(effect);
    if (passive?.contentId === "runesmith.rune.thullax") return passive;
    const traced = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
    return traced?.type === "traced-rune-placeholder" && traced?.contentId === "runesmith.rune.thullax" ? traced : null;
}

function getStoredThullaxReduction(flags) {
    const reduction = Number(flags?.thullaxReduction);
    return Number.isInteger(reduction) && reduction > 0 ? reduction : null;
}

function getSynchronousActor(uuid) {
    if (typeof uuid !== "string" || !uuid || typeof globalThis.fromUuidSync !== "function") return null;
    try {
        const actor = globalThis.fromUuidSync(uuid);
        return actor?.documentName === "Actor" ? actor : null;
    } catch {
        return null;
    }
}

function activeAtrylReductionForEffect(actor, effect) {
    const flags = getPreparedAtrylEffectFlags(effect);
    if (!flags || flags?.bearerActorUuid && flags.bearerActorUuid !== actor?.uuid) return null;
    const sourceActor = getSynchronousActor(flags.sourceActorUuid);
    if (!sourceActor) return getStoredAtrylReduction(flags);
    const applications = ["etched", "traced"].flatMap((placement) =>
        Array.isArray(sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement])
            ? sourceActor.flags[MODULE_ID].runesmith.applications[placement]
            : []
    );
    const application = applications.find((entry) =>
        entry?.applicationId === flags.applicationId && entry?.contentId === "runesmith.rune.atryl" &&
        entry?.bearerActorUuid === actor?.uuid && entry?.targetKind === "creature" && entry?.targetUuid === actor?.uuid
    );
    return application ? getAtrylResistanceReduction(sourceActor) : null;
}

function activeThullaxReductionForEffect(actor, effect) {
    const flags = getPreparedThullaxEffectFlags(effect);
    if (!flags || flags?.bearerActorUuid && flags.bearerActorUuid !== actor?.uuid) return null;
    const sourceActor = getSynchronousActor(flags.sourceActorUuid);
    if (!sourceActor) return getStoredThullaxReduction(flags);
    const applications = ["etched", "traced"].flatMap((placement) =>
        Array.isArray(sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement])
            ? sourceActor.flags[MODULE_ID].runesmith.applications[placement]
            : []
    );
    const application = applications.find((entry) =>
        entry?.applicationId === flags.applicationId && entry?.contentId === "runesmith.rune.thullax" &&
        entry?.bearerActorUuid === actor?.uuid && entry?.targetKind === "creature" && entry?.targetUuid === actor?.uuid
    );
    return application ? getThullaxResistanceReduction(sourceActor) : null;
}

/**
 * PF2e has already assembled IWR when the Actor prepareData wrapper calls this
 * helper. It deliberately changes only that transient list.
 */
export function applyAtrylPreparedResistanceAdjustment(actor) {
    if (!isRunesmithChangesEnabled()) return;
    if (actor?.documentName !== "Actor") return;
    const reductions = [...(actor.items ?? [])].flatMap((effect) => {
        const reduction = activeAtrylReductionForEffect(actor, effect);
        return Number.isInteger(reduction) && reduction > 0 ? [reduction] : [];
    });
    const reduction = Math.max(0, ...reductions);
    if (!reduction) return;

    const resistances = actor.attributes?.resistances ?? actor.system?.attributes?.resistances;
    if (Array.isArray(resistances)) {
        for (let index = resistances.length - 1; index >= 0; index -= 1) {
            const entry = resistances[index];
            if (entry?.type !== "fire" || !Number.isFinite(Number(entry.value))) continue;
            const value = Math.max(Number(entry.value) - reduction, 0);
            if (value > 0) entry.value = value;
            else resistances.splice(index, 1);
        }
        return;
    }
    if (resistances instanceof Map) {
        for (const [key, entry] of resistances) {
            if (entry?.type !== "fire" || !Number.isFinite(Number(entry.value))) continue;
            const value = Math.max(Number(entry.value) - reduction, 0);
            if (value > 0) entry.value = value;
            else resistances.delete(key);
        }
    }
}

/** Applies all Runesmith resistance changes only to PF2e prepared IWR data. */
export function applyRunesmithPreparedResistanceAdjustments(actor) {
    applyAtrylPreparedResistanceAdjustment(actor);
    if (!isRunesmithChangesEnabled() || actor?.documentName !== "Actor") return;
    const reductions = [...(actor.items ?? [])].flatMap((effect) => {
        const reduction = activeThullaxReductionForEffect(actor, effect);
        return Number.isInteger(reduction) && reduction > 0 ? [reduction] : [];
    });
    const reduction = Math.max(0, ...reductions);
    if (!reduction) return;
    const affectedTypes = new Set(["bludgeoning", "piercing", "slashing", "physical"]);
    const resistances = actor.attributes?.resistances ?? actor.system?.attributes?.resistances;
    const adjust = (entry) => {
        if (!affectedTypes.has(entry?.type) || !Number.isFinite(Number(entry.value))) return false;
        const value = Math.max(Number(entry.value) - reduction, 0);
        if (value > 0) entry.value = value;
        return value === 0;
    };
    if (Array.isArray(resistances)) {
        for (let index = resistances.length - 1; index >= 0; index -= 1) {
            if (adjust(resistances[index])) resistances.splice(index, 1);
        }
    } else if (resistances instanceof Map) {
        for (const [key, entry] of resistances) {
            if (adjust(entry)) resistances.delete(key);
        }
    }
}

export function getRanshuPassiveDescription(sourceActor, localize) {
    return localize("Runesmith.passiveEffects.ranshuDescription", {
        value: getRanshuPassiveDamage(sourceActor),
    });
}

export function getCamonicaPassiveDescription(sourceActor, localize) {
    return localize("Runesmith.passiveEffects.camonicaDescription", {
        value: getCamonicaPassiveDamage(sourceActor),
    });
}

function buildBaseRules(application, sourceActor, carrier) {
    const configuration = getPassiveConfiguration(application, carrier.actor);
    switch (application.contentId) {
        case "runesmith.rune.astillu":
            // Start from the unmodified land-Speed base. PF2e then applies
            // all-speeds and swim-speed modifiers to this Speed normally;
            // copying land.value here would absorb penalties below 30 feet.
            return [{
                key: "BaseSpeed",
                selector: "swim",
                value: "max(30, @actor.system.movement.speeds.land.base)",
            }, {
                // Effect: Aquatic Combat's FlatModifier has no explicit slug.
                // PF2e derives "aquatic-combat" from its reduced item label.
                key: "AdjustModifier",
                selector: "attack-roll",
                slug: "aquatic-combat",
                suppress: true,
            }];
        case "runesmith.rune.feikris":
            return [{
                key: "FlatModifier",
                selector: ["athletics"],
                slug: "feikris-rune-of-gravity-athletics",
                type: "status",
                value: feikrisAthleticsBonus(sourceActor),
            }];
        case "runesmith.rune.ledria":
            return ["deception", "diplomacy", "performance"].map((selector) => ({
                key: "FlatModifier",
                selector: [selector],
                slug: "ledria-rune-of-appeal",
                type: "status",
                value: lediraBonus(sourceActor),
            }));
        case "runesmith.rune.rehgog":
            return [{
                key: "Sense",
                selector: "scent",
                acuity: "imprecise",
                range: 30,
            }];
        case "runesmith.rune.holtrik":
            return [{
                key: "FlatModifier",
                selector: ["ac"],
                slug: "holtrik-rune-of-dwarven-ramparts",
                type: "status",
                value: 1,
                predicate: ["self:shield:raised"],
            }];
        case "runesmith.rune.oljinex":
            // PF2e 8.4.0 resolves Shield Block hardness inside applyDamage,
            // after IWR. Oljinex injects its contextual bonus at that point,
            // never as a permanent alteration of the shield Item.
            return [];
        case "runesmith.rune.esvadir":
            return getEsvadirPassiveRules(carrier);
        case "runesmith.rune.marssyl":
            return getMarssylPassiveRules(carrier);
        case "runesmith.rune.cruonign":
            return getCruonignPassiveRules(application, sourceActor, carrier);
        case "runesmith.rune.germantria":
            // The Effect is the source-linked marker consumed by the narrow
            // PF2e 8.4.0 health-delta instrumentation in the module.
            return [];
        case "runesmith.rune.atryl":
            return [];
        case "runesmith.rune.oraloq":
            // The flat check and its consequence remain a player/GM decision.
            return [];
        case "runesmith.rune.baruiel":
            // PF2e has no Aura rule-element event for a condition-value
            // replacement. The passive Effect is the authoritative marker
            // consumed by the narrow preUpdateItem integration in the module.
            return [];
        case "runesmith.rune.ulgatus":
            // PF2e has no rule element that can cancel an incoming valued
            // condition change. The passive Effect is the source-linked marker
            // consumed by the preCreateItem / preUpdateItem integration.
            return [];
        case "runesmith.rune.thullax":
            return [];
        case "runesmith.rune.ranshu":
            return [];
        case "runesmith.rune.camonica":
            return [];
        case "runesmith.rune.lyskel":
            return [{
                key: "FlatModifier",
                selector: ["speed"],
                slug: "lyskel-rune-of-frost-speed",
                type: "circumstance",
                value: -5,
            }];
        case "runesmith.rune.piteregrin":
            // Transposition is a player-controlled granted Action, not an
            // automatic movement Rule Element.
            return [];
        case "runesmith.rune.aiuen":
            // Teleportation is a player-controlled granted Action, not an
            // automatic movement Rule Element.
            return [];
        case "runesmith.rune.trolistri":
            // The directional terrain calculation belongs to Foundry V14's
            // movement-cost pipeline. This source-linked Effect is its
            // authoritative, immediately removable bearer marker.
            return [];
        case "runesmith.rune.rovan":
            // SpeedStatistic exposes land as `land-speed` and every other
            // movement type as its own domain. Do not use `all-speeds` here:
            // it would incorrectly apply both penalties to land Speed.
            return [{
                key: "FlatModifier",
                selector: "land-speed",
                slug: "rovan-land-speed-penalty",
                type: "status",
                value: -20,
            }, {
                key: "FlatModifier",
                selector: ["burrow-speed", "climb-speed", "fly-speed", "swim-speed"],
                slug: "rovan-other-speeds-penalty",
                type: "status",
                value: -40,
            }];
        case "runesmith.rune.kojastri": {
            const energyType = getKojastriEnergyType(application);
            if (!energyType) return [];
            return [{ key: "Resistance", type: [energyType], value: getKojastriScaling(sourceActor).resistance }];
        }
        case "runesmith.rune.zohk":
            // Zohk's conditional Speed bonus is intentionally a rules
            // reminder: determining whether movement ended closer requires
            // player/GM judgement and is not a persistent Speed modifier.
            return [];
        case "runesmith.rune.pluuna":
            return [{
                key: "TokenLight",
                value: { bright: 20, dim: 40 },
            }, {
                key: "Aura",
                slug: "pluuna-rune-of-illumination",
                radius: 20,
                traits: [],
                effects: [{
                    uuid: PLUUNA_STEALTH_PENALTY_EFFECT_UUID,
                    affects: "all",
                    events: ["enter"],
                    removeOnExit: true,
                    includesSelf: true,
                }],
            }];
        case "runesmith.rune.sertum": {
            const value = lediraBonus(sourceActor);
            return [{
                key: "FlatModifier",
                selector: ["survival"],
                slug: "sertum-rune-of-preparedness-survival",
                type: "status",
                value,
            }, ...getLoreTargets(carrier.actor, configuration.loreTargets).map((lore) => ({
                key: "FlatModifier",
                selector: [lore.slug],
                slug: `sertum-rune-of-preparedness-${lore.slug}`,
                type: "status",
                value,
            }))];
        }
        case "runesmith.rune.tilus": {
            if (!(configuration?.languageSlug in (globalThis.CONFIG?.PF2E?.languages ?? {}))) return [];
            const value = lediraBonus(sourceActor);
            const languageRule = tilusNeedsLanguageRule(carrier.actor, configuration.languageSlug) ? [{
                key: "ActiveEffectLike",
                mode: "add",
                path: "system.build.languages.granted",
                value: { slug: configuration.languageSlug, source: "{item|name}" },
            }] : [];
            return [...languageRule, {
                key: "FlatModifier",
                selector: ["society"],
                slug: "tilus-rune-of-vocabulary-society",
                type: "status",
                value,
            }, ...getLoreTargets(carrier.actor, configuration.loreTargets).map((lore) => ({
                key: "FlatModifier",
                selector: [lore.slug],
                slug: `tilus-rune-of-vocabulary-${lore.slug}`,
                type: "status",
                value,
            }))];
        }
        case "runesmith.rune.ichelsu":
            return [{
                key: "Sense",
                selector: "see-invisibility",
            }, {
                key: "FlatModifier",
                selector: ["perception", "will"],
                slug: "ichelsu-rune-of-observation-illusions",
                type: "status",
                value: 2,
                predicate: ["illusion"],
            }, {
                key: "ActiveEffectLike",
                mode: "override",
                path: "system.attributes.flanking.flankable",
                value: false,
            }];
        case "runesmith.rune.yudici":
            return [{
                key: "Aura",
                slug: "yudici-rune-of-remonstrance",
                radius: 10,
                traits: [],
                predicate: ["self:shield:raised"],
                effects: [{
                    uuid: YUDICI_AC_BONUS_EFFECT_UUID,
                    affects: "allies",
                    events: ["enter"],
                    removeOnExit: true,
                    includesSelf: false,
                }],
            }];
        case "runesmith.rune.jurroz":
            return [];
        default:
            return [];
    }
}

function getSanctifiedDiacriticEnfeebledRule(application, carrier) {
    const definition = validAttachedDiacritic(application?.diacritic)
        ? SANCTIFIED_DIACRITIC_EFFECTS[application.diacritic.contentId]
        : null;
    const traits = carrier?.actor?.system?.traits?.value;
    if (!definition || !Array.isArray(traits) || !traits.includes(definition.bearerTrait)) return [];
    return [{
        key: "GrantItem",
        uuid: PF2E_ENFEEBLED_CONDITION_UUID,
        flag: "sanctifiedDiacriticEnfeebled",
        allowDuplicate: true,
        alterations: [{ mode: "override", property: "badge-value", value: 2 }],
        onDeleteActions: { grantee: "cascade", granter: "cascade" },
    }];
}

function getPiteregrinTranspositionRule(application) {
    if (application?.contentId !== "runesmith.rune.piteregrin") return [];
    return [{
        key: "GrantItem",
        uuid: PITEREGRIN_TRANSPOSITION_ACTION_UUID,
        flag: "piteregrinTransposition",
        allowDuplicate: false,
        onDeleteActions: { grantee: "cascade", granter: "cascade" },
    }];
}

function getAiuenTeleportRule(application) {
    if (application?.contentId !== "runesmith.rune.aiuen") return [];
    return [{
        key: "GrantItem",
        uuid: AIUEN_TELEPORT_ACTION_UUID,
        flag: "aiuenTeleport",
        allowDuplicate: false,
        onDeleteActions: { grantee: "cascade", granter: "cascade" },
    }];
}

function getOchyghollDoomedRule(application) {
    if (application?.contentId !== "runesmith.rune.ochygholl") return [];
    // This GrantItem owns only the Doomed condition from this application;
    // cascading its child therefore cannot touch another source's Doomed.
    return [{
        key: "GrantItem",
        uuid: PF2E_DOOMED_CONDITION_UUID,
        flag: "ochyghollDoomed",
        allowDuplicate: true,
        alterations: [{ mode: "override", property: "badge-value", value: 1 }],
        onDeleteActions: { grantee: "cascade", granter: "cascade" },
    }];
}

function buildRules(application, sourceActor, carrier) {
    return [
        ...getSanctifiedDiacriticEnfeebledRule(application, carrier),
        ...getPiteregrinTranspositionRule(application),
        ...getAiuenTeleportRule(application),
        ...getOchyghollDoomedRule(application),
        ...buildBaseRules(application, sourceActor, carrier),
    ];
}

function buildDescription(application, sourceActor, carrier, localize) {
    const configuration = getPassiveConfiguration(application, carrier.actor);
    switch (application.contentId) {
        case "runesmith.rune.astillu":
            return localize("Runesmith.passiveEffects.astilluDescription");
        case "runesmith.rune.feikris":
            return localize("Runesmith.passiveEffects.feikrisDescription", {
                value: feikrisAthleticsBonus(sourceActor),
            });
        case "runesmith.rune.ledria":
            return localize("Runesmith.passiveEffects.ledriaDescription", {
                value: lediraBonus(sourceActor),
            });
        case "runesmith.rune.rehgog":
            return localize("Runesmith.passiveEffects.rehgogDescription");
        case "runesmith.rune.holtrik":
            return localize("Runesmith.passiveEffects.holtrikDescription", {
                shieldName: carrier.item?.name ?? "",
            });
        case "runesmith.rune.oljinex":
            return localize("Runesmith.passiveEffects.oljinexDescription", {
                shieldName: carrier.item?.name ?? "",
                value: getOljinexHardnessBonus(sourceActor),
            });
        case "runesmith.rune.esvadir":
            return getEsvadirPassiveDescription(carrier, localize);
        case "runesmith.rune.marssyl":
            return localize("Runesmith.passiveEffects.marssylDescription", {
                strikeName: marssylStrike(carrier)?.name ?? carrier.strike?.name ?? "",
            });
        case "runesmith.rune.cruonign":
            return localize("Runesmith.passiveEffects.cruonignDescription", {
                strikeName: cruonignStrike(carrier)?.name ?? carrier.strike?.name ?? "",
                value: getCruonignScaling(sourceActor).strikeDamage,
                damageType: localize(application?.diacritic?.contentId === "runesmith.diacritic.eck"
                    ? "Runesmith.runicDamageTypeSpirit" : "Runesmith.runicDamageTypeVoid"),
            });
        case "runesmith.rune.germantria":
            return localize("Runesmith.passiveEffects.germantriaDescription");
        case "runesmith.rune.atryl":
            return getAtrylPassiveDescription(sourceActor, localize);
        case "runesmith.rune.oraloq":
            return localize("Runesmith.passiveEffects.oraloqDescription", {
                flatCheck: `@Check[flat|dc:5|name:Oraloq|showDC:all]{${localize("Runesmith.oraloqFlatCheck")}}`,
            });
        case "runesmith.rune.baruiel":
            return localize("Runesmith.passiveEffects.baruielDescription");
        case "runesmith.rune.thullax":
            return getThullaxPassiveDescription(sourceActor, localize);
        case "runesmith.rune.ranshu":
            return getRanshuPassiveDescription(sourceActor, localize);
        case "runesmith.rune.camonica":
            return getCamonicaPassiveDescription(sourceActor, localize);
        case "runesmith.rune.lyskel":
            return localize("Runesmith.passiveEffects.lyskelDescription");
        case "runesmith.rune.piteregrin":
            return localize("Runesmith.passiveEffects.piteregrinDescription");
        case "runesmith.rune.aiuen":
            return localize("Runesmith.passiveEffects.aiuenDescription");
        case "runesmith.rune.trolistri":
            return localize("Runesmith.passiveEffects.trolistriDescription");
        case "runesmith.rune.rovan":
            return localize("Runesmith.passiveEffects.rovanDescription");
        case "runesmith.rune.ochygholl":
            return localize("Runesmith.passiveEffects.ochyghollDescription");
        case "runesmith.rune.kojastri": {
            const energyType = getKojastriEnergyType(application);
            if (!energyType) return "";
            const scaling = getKojastriScaling(sourceActor);
            const formula = `${scaling.retaliationDamage}[${energyType}]`;
            const damageLink = `@Damage[${formula}|baseFormula:${formula}|immutable:true]{${localize(`Runesmith.kojastriRetaliationDamage`, { value: scaling.retaliationDamage, energy: localize(`Runesmith.kojastriEnergy${energyType[0].toUpperCase()}${energyType.slice(1)}`) })}}`;
            return localize("Runesmith.passiveEffects.kojastriDescription", {
                energy: localize(`Runesmith.kojastriEnergy${energyType[0].toUpperCase()}${energyType.slice(1)}`),
                resistance: scaling.resistance,
                retaliationDamage: scaling.retaliationDamage,
                damageLink,
            });
        }
        case "runesmith.rune.zohk":
            return localize("Runesmith.passiveEffects.zohkDescription");
        case "runesmith.rune.pluuna":
            return localize("Runesmith.passiveEffects.pluunaDescription");
        case "runesmith.rune.sertum": {
            const lore = getLoreTargets(carrier.actor, configuration.loreTargets);
            const description = localize("Runesmith.passiveEffects.sertumDescription", {
                value: lediraBonus(sourceActor),
            });
            return lore.length ? `${description}<p>${localize("Runesmith.passiveEffects.selectedLore", { lore: lore.map((entry) => escapeHtml(entry.label)).join(", ") })}</p>` : description;
        }
        case "runesmith.rune.tilus": {
            if (!configuration?.languageSlug) return "";
            const lore = getLoreTargets(carrier.actor, configuration.loreTargets);
            const description = localize("Runesmith.passiveEffects.tilusDescription", {
                value: lediraBonus(sourceActor),
                language: escapeHtml(localizeLanguage(configuration.languageSlug)),
            });
            return lore.length ? `${description}<p>${localize("Runesmith.passiveEffects.selectedLore", { lore: lore.map((entry) => escapeHtml(entry.label)).join(", ") })}</p>` : description;
        }
        case "runesmith.rune.ichelsu":
            return localize("Runesmith.passiveEffects.ichelsuDescription");
        case "runesmith.rune.ulgatus":
            return getUlgatusEffectState(application) === "cooldown"
                ? localize("Runesmith.passiveEffects.ulgatusCooldownDescription")
                : localize("Runesmith.passiveEffects.ulgatusDescription");
        case "runesmith.rune.yudici":
            return localize("Runesmith.passiveEffects.yudiciDescription", {
                shieldName: carrier.item?.name ?? "",
            });
        case "runesmith.rune.jurroz": {
            const effectLink = `@UUID[${JURROZ_OFF_GUARD_EFFECT_UUID}]{${localize("Runesmith.jurrozOffGuardRoundName")}}`;
            return localize("Runesmith.passiveEffects.jurrozDescription")
                .replace("[[jurroz-off-guard-effect-link]]", effectLink);
        }
        default:
            return "";
    }
}

// Kept public for complete Traced Effects: they use the same single passive
// Effect source as Etched applications, rather than a second mechanical Effect.
export function getPassiveRuneDescription(application, sourceActor, carrier, localize) {
    return buildDescription(application, sourceActor, carrier, localize);
}

export function getPassiveRuneRules(application, sourceActor, carrier) {
    return buildRules(application, sourceActor, carrier);
}

function buildEffectSource({ sourceActor, application, carrier, record, localize }) {
    const ulgatusState = application.contentId === "runesmith.rune.ulgatus"
        ? getUlgatusEffectState(application)
        : null;
    const nameKey = effectNameKey(application.contentId, application);
    const flags = {
        applicationId: application.applicationId,
        contentId: application.contentId,
        sourceActorUuid: sourceActor.uuid,
        bearerActorUuid: carrier.actor.uuid,
        ...(application.contentId === "runesmith.rune.atryl" ? { atrylReduction: getAtrylResistanceReduction(sourceActor) } : {}),
        ...(application.contentId === "runesmith.rune.thullax" ? { thullaxReduction: getThullaxResistanceReduction(sourceActor) } : {}),
        ...(application.contentId === "runesmith.rune.ulgatus" ? {
            role: ulgatusState === "cooldown" ? ULGATUS_COOLDOWN_EFFECT_ROLE : ULGATUS_ACTIVE_EFFECT_ROLE,
            ulgatusState,
        } : {}),
        ...(carrier.item ? { itemId: carrier.item.id } : {}),
        ...(application.contentId === "runesmith.rune.oljinex" && carrier.item ? { shieldUuid: carrier.item.uuid } : {}),
        ...(carrier.strike ? { strikeId: application.strikeId } : {}),
    };
    return {
        name: nameKey ? localize(nameKey) : record.name,
        type: "effect",
        img: getRunesmithApplicationIcon(record, application.diacritic),
        system: {
            description: {
                value: buildDescription(application, sourceActor, carrier, localize),
                gm: "",
            },
            rules: buildRules(application, sourceActor, carrier),
            slug: `effect-${application.contentId.replaceAll(".", "-")}`,
            level: { value: 1 },
            traits: { value: getApplicationEffectTraits(application), otherTags: [] },
            duration: ulgatusState === "cooldown"
                ? { value: 10, unit: "minutes", expiry: null, sustained: false }
                : { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: { [MODULE_ID]: { [FLAG_KEY]: flags } },
    };
}

function buildEffectSources({ sourceActor, application, carrier, record, localize }) {
    const configuration = getPassiveConfiguration(application, carrier.actor);
    if (application.contentId === "runesmith.rune.tilus" && !(configuration?.languageSlug in (globalThis.CONFIG?.PF2E?.languages ?? {}))) return [];
    return [buildEffectSource({ sourceActor, application, carrier, record, localize })];
}

function comparableEffect(effectOrSource) {
    const system = effectOrSource?.system ?? {};
    return {
        name: effectOrSource?.name,
        type: effectOrSource?.type,
        img: effectOrSource?.img,
        system: {
            rules: system.rules ?? [],
            slug: system.slug,
            duration: system.duration,
            tokenIcon: system.tokenIcon,
            level: system.level,
            traits: system.traits,
            description: system.description,
            unidentified: system.unidentified,
            fromSpell: system.fromSpell,
            badge: system.badge,
            context: system.context,
        },
        flags: effectOrSource?.flags?.[MODULE_ID]?.[FLAG_KEY] ?? null,
    };
}

function effectMatches(effect, source) {
    return JSON.stringify(comparableEffect(effect)) === JSON.stringify(comparableEffect(source));
}

const PASSIVE_GRANT_FLAGS = Object.freeze([
    "sanctifiedDiacriticEnfeebled",
    "piteregrinTransposition",
    "aiuenTeleport",
]);

function hasPassiveGrant(effectOrSource, flag) {
    const rules = effectOrSource?.system?.rules ?? [];
    return Array.isArray(rules) && rules.some((rule) =>
        rule?.key === "GrantItem" && rule?.flag === flag
    );
}

/**
 * PF2e normally cascades GrantItem children, but synthetic token actors can
 * retain the child condition after their parent Effect is deleted. Remove
 * only a Doomed condition whose PF2e grant points to one of our own
 * Ochygholl parent Effects; unrelated Doomed sources remain untouched.
 */
export async function removeOchyghollGrantedConditions(actor, parentEffectIds) {
    const parentIds = new Set((Array.isArray(parentEffectIds) ? parentEffectIds : [])
        .filter((id) => typeof id === "string" && id));
    if (actor?.documentName !== "Actor" || !parentIds.size) return 0;
    const ownedParents = new Set([...(actor.items ?? [])]
        .filter((item) => parentIds.has(item.id) && hasPassiveGrant(item, "ochyghollDoomed"))
        .map((item) => item.id));
    if (!ownedParents.size) return 0;
    const childIds = [...(actor.items ?? [])].filter((item) =>
        item?.type === "condition" && item.slug === "doomed" &&
        ownedParents.has(item.flags?.pf2e?.grantedBy?.id)
    ).map((item) => item.id);
    if (childIds.length) await actor.deleteEmbeddedDocuments("Item", childIds);
    return childIds.length;
}

// PF2e evaluates GrantItem only when the granting Effect is created. Recreate
// a passive carrier whenever a required grant changes or its child is absent.
export function requiresPassiveGrantRecreation(actor, effect, source) {
    return PASSIVE_GRANT_FLAGS.some((flag) => {
        const currentHasGrant = hasPassiveGrant(effect, flag);
        const desiredHasGrant = hasPassiveGrant(source, flag);
        if (currentHasGrant !== desiredHasGrant) return true;
        if (!desiredHasGrant) return false;
        const grantedId = effect?.flags?.pf2e?.itemGrants?.[flag]?.id;
        return typeof grantedId !== "string" || !actor?.items?.has?.(grantedId);
    });
}

function getAllPassiveEffects() {
    return getIndexedRuneEffects("passive").map((effect) => ({ actor: effect.actor, effect }));
}

function planOperation(operations, type, actor, effect = null, source = null) {
    operations.push({ type, actor, effect, source });
}

async function buildSynchronizationPlan(sourceActor, applicationId, localize) {
    const saved = readApplications(sourceActor);
    const knownApplicationIds = new Set(saved
        .filter((application) => typeof application?.applicationId === "string")
        .map((application) => application.applicationId));
    const applications = saved.filter((application) =>
        isSupportedApplication(application) && (!applicationId || application.applicationId === applicationId)
    );
    const belongsToSynchronization = (effect) => {
        const flags = getPassiveFlags(effect);
        const belongsToSource = flags.sourceActorUuid === sourceActor.uuid ||
            (!flags.sourceActorUuid && knownApplicationIds.has(flags.applicationId));
        return belongsToSource && (!applicationId || flags.applicationId === applicationId);
    };
    const effectKey = applicationId ? `passive:${sourceActor.uuid}:${applicationId}` : `passive:${sourceActor.uuid}`;
    const indexedEffects = [...getIndexedRuneEffects(effectKey), ...getIndexedRuneEffects("legacyPassive")];
    const current = new Map(indexedEffects.filter(belongsToSynchronization)
        .map((effect) => [effect.uuid, { actor: effect.actor, effect }]));
    const desired = new Map();
    for (const application of applications) {
        const carrier = await resolvePassiveRuneCarrier(application);
        const record = runeRegistry.get(application.contentId);
        if (!carrier || !record) continue;
        // Unlinked Token actors are synthetic and are not present in
        // game.actors. Include their embedded Effects explicitly so repeated
        // synchronization updates or removes the existing application Effect
        // instead of creating another copy on every source-actor update.
        if (carrier.actor.isToken) {
            for (const effect of carrier.actor.itemTypes?.effect ?? []) {
                if (isPassiveEffect(effect) && belongsToSynchronization(effect)) {
                    current.set(effect.uuid, { actor: carrier.actor, effect });
                }
            }
        }
        for (const source of buildEffectSources({
            sourceActor,
            application,
            carrier,
            record,
            localize,
        })) {
            desired.set(`${application.applicationId}:${passiveEffectRole(source.flags?.[MODULE_ID]?.[FLAG_KEY])}`, {
                actor: carrier.actor,
                source,
            });
        }
    }
    const operations = [];
    const seen = new Set();
    for (const { actor, effect } of current.values()) {
        const effectKey = passiveEffectKey(effect);
        const target = desired.get(effectKey);
        // Earlier Tilus revisions created a second helper Effect on the source
        // Runesmith. Its module flags identify it; retain it only if the source
        // actor is also the actual bearer selected by the application.
        const legacySourceSideTilus = isLegacyTilusSourceSideEffect(actor, effect, sourceActor) && target?.actor.uuid !== sourceActor.uuid;
        if (!target || legacySourceSideTilus || target.actor.uuid !== actor.uuid || seen.has(effectKey)) {
            planOperation(operations, "delete", actor, effect);
            continue;
        }
        seen.add(effectKey);
        target.source.img = getSynchronizedRunesmithEffectIcon(effect.img, target.source.img);
        if (requiresPassiveGrantRecreation(actor, effect, target.source)) {
            planOperation(operations, "delete", actor, effect);
            planOperation(operations, "create", target.actor, null, target.source);
        } else if (!effectMatches(effect, target.source)) {
            planOperation(operations, "update", actor, effect, target.source);
        }
    }
    for (const [effectKey, target] of desired) {
        if (!seen.has(effectKey)) planOperation(operations, "create", target.actor, null, target.source);
    }
    return operations;
}

function canModifyActor(actor, user = game.user) {
    return Boolean(user?.isGM || actor?.testUserPermission?.(user, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) || actor?.isOwner);
}

async function executePlan(operations) {
    const grouped = new Map();
    for (const operation of operations) {
        const group = grouped.get(operation.actor) ?? { creates: [], updates: [], deletes: [] };
        grouped.set(operation.actor, group);
        if (operation.type === "create") group.creates.push(operation.source);
        else if (operation.type === "update") group.updates.push({ ...operation.source, _id: operation.effect.id });
        else group.deletes.push(operation.effect.id);
    }
    for (const [actor, group] of grouped) {
        const existingDeletes = group.deletes.filter((id) => actor.items?.has?.(id));
        if (existingDeletes.length) {
            await removeOchyghollGrantedConditions(actor, existingDeletes);
            await actor.deleteEmbeddedDocuments("Item", existingDeletes);
        }
        if (group.creates.length) await actor.createEmbeddedDocuments("Item", group.creates);
        if (group.updates.length) await actor.updateEmbeddedDocuments("Item", group.updates);
    }
}

export async function synchronizePassiveRuneEffects({ sourceActor, applicationId = null, localize, user = game.user, force = false } = {}) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (sourceActor?.documentName !== "Actor" || typeof sourceActor.uuid !== "string" || typeof localize !== "function") {
        return { ok: false, code: "invalid-source" };
    }
    if (applicationId !== null && (typeof applicationId !== "string" || !applicationId)) {
        return { ok: false, code: "invalid-application" };
    }

    const operations = await buildSynchronizationPlan(sourceActor, applicationId, localize);
    if (!force && operations.some((operation) => !canModifyActor(operation.actor, user))) {
        return { ok: false, code: "authority-required" };
    }
    await executePlan(operations);
    return { ok: true, changed: operations.length };
}

/**
 * Remove only the passive Effect(s) linked to one application. This is used by
 * consuming/removing paths after the application flag has already been
 * written, so reconciliation cannot depend on a later actor-update hook.
 */
export async function removePassiveRuneEffects({ sourceActor, application = null, applicationId = application?.applicationId, user = game.user, force = false } = {}) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (sourceActor?.documentName !== "Actor" || typeof sourceActor.uuid !== "string" ||
        typeof applicationId !== "string" || !applicationId) return { ok: false, code: "invalid-application" };
    const snapshot = application && application.applicationId === applicationId ? application : readApplications(sourceActor)
        .find((entry) => entry?.applicationId === applicationId) ?? null;
    if (!snapshot || !isSupportedApplication(snapshot)) return { ok: false, code: "application-not-found" };
    const carrier = await resolvePassiveRuneCarrier(snapshot);
    const bearerActor = carrier?.actor?.uuid ? carrier.actor : await resolveUuid(snapshot.bearerActorUuid);
    // Custom targets and already-missing bearers cannot retain a reachable
    // embedded Effect. Treat them as an idempotent cleanup success.
    if (bearerActor?.documentName !== "Actor") return { ok: true, changed: 0 };
    const matches = [...(bearerActor.items ?? [])].filter((effect) => {
        const flags = getPassiveFlags(effect);
        return effect.type === "effect" && flags?.sourceActorUuid === sourceActor.uuid &&
            flags.applicationId === applicationId && flags.contentId === snapshot.contentId &&
            flags.bearerActorUuid === bearerActor.uuid;
    });
    if (!force && !canModifyActor(bearerActor, user)) return { ok: false, code: "authority-required" };
    const current = matches.map((effect) => effect.id).filter((id) => bearerActor.items?.has?.(id));
    if (current.length) {
        await removeOchyghollGrantedConditions(bearerActor, current);
        await bearerActor.deleteEmbeddedDocuments("Item", current);
    }
    return { ok: true, changed: matches.length };
}

export async function reconcilePassiveRuneEffects({ localize } = {}) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || typeof localize !== "function") return { ok: false, code: "not-active-gm" };
    const sourceActors = new Map();
    for (const actor of game.actors ?? []) {
        if (readApplications(actor).some(isSupportedApplication)) sourceActors.set(actor.uuid, actor);
    }
    for (const { effect } of getAllPassiveEffects()) {
        const sourceUuid = getPassiveFlags(effect).sourceActorUuid;
        const sourceActor = await resolveUuid(sourceUuid);
        if (sourceActor?.documentName === "Actor") sourceActors.set(sourceUuid, sourceActor);
    }

    let changed = 0;
    for (const sourceActor of sourceActors.values()) {
        const result = await synchronizePassiveRuneEffects({ sourceActor, localize, force: true });
        if (result.ok) changed += result.changed;
    }
    const orphanedSources = getAllPassiveEffects().filter(({ effect }) => !sourceActors.has(getPassiveFlags(effect).sourceActorUuid));
    for (const { actor, effect } of orphanedSources) await actor.deleteEmbeddedDocuments("Item", [effect.id]);
    return { ok: true, changed: changed + orphanedSources.length };
}

export function isPassiveRuneEffectItem(item) {
    return isPassiveEffect(item);
}
