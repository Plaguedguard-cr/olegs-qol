import { runeRegistry } from "./rune-registry.mjs";
import {
    escapeHtml,
    getApplicationElement,
} from "../ui/presentation-utils.mjs";
import { getKnownRunesmithContentIds, getRunesmithCharacterLevel } from "./repertoire-app.mjs";
import { getEtchTargetProfile, validateEtchTargetProfiles } from "./etch-target-profiles.mjs";
import { executeAuthorityAsGM } from "../authority/socketlib-authority.mjs";
import {
    getAtrylResistanceReduction,
    getApplicationEffectTraits,
    getKojastriEnergyType,
    getPassiveRuneDescription,
    getPassiveRuneRules,
    removeOchyghollGrantedConditions,
    requiresPassiveGrantRecreation,
    resolvePassiveRuneCarrier,
    getThullaxResistanceReduction,
} from "./passive-rune-effects.mjs";
import {
    getCompositeRuneName,
    getDiacriticCompatibility,
    getEtchedRunesUsedSlots,
    getRunesmithApplicationIcon,
    getSynchronizedRunesmithEffectIcon,
    isDiacriticContentId,
    validAttachedDiacritic,
    validateDiacriticCompatibility,
} from "./diacritic-compatibility.mjs";
import {
    getRunesmithDiacriticCooldownUnavailableKey,
    isRunesmithDiacriticOnCooldown,
} from "./diacritic-cooldowns.mjs";
import {
    consumeRunesmithPerTraceOverride,
    hasRunesmithPerTraceOverride,
} from "./diacritic-per-trace.mjs";
import { getRunesmithTraceRange } from "./trace-range.mjs";
import { cleanupXinsalaApplication, isXinsalaApplication } from "./xinsala-region.mjs";
import { getIndexedRuneEffects, getIndexedRuneSources } from "./document-index.mjs";
import {
    BY_YOUR_NAME_DIACRITIC_CONTENT_ID,
    getFeatGrantedRunesmithDiacritics,
    getRunesmithDiacriticRecord,
    hasByYourName,
} from "./by-your-name.mjs";
import { ORBITING_RUNESTONE_APPLICATION_STATE } from "./orbiting-runestone.mjs";
import { playRunesmithTokenVfx } from "../vfx/runesmith-token-vfx.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.Runesmith";
const RUNESMITH_CLASS_SLUG = "runesmith";
const warned = new Set();
const removingApplications = new Set();
const changingDiacritics = new Set();
const activeTraceOperations = new Set();
const tracedRunePlaceholderSynchronizations = new Map();
const CUSTOM_TARGET_MAX_LENGTH = 160;
const RUNESMITH_CHANGES_ENABLED_SETTING = "runesmithChangesEnabled";
const KOJASTRI_ENERGY_TYPES = new Set(["cold", "electricity", "fire"]);
const PASSIVE_CONFIGURATION_IDS = new Set(["runesmith.rune.sertum", "runesmith.rune.tilus", "runesmith.rune.kojastri"]);
const ULGATUS_ACTIVE_EFFECT_ROLE = "ulgatus-active";
const ULGATUS_COOLDOWN_EFFECT_ROLE = "ulgatus-cooldown";
const NESH_DIACRITIC_CONTENT_ID = "runesmith.diacritic.nesh";
const XINSALA_CONTENT_ID = "runesmith.rune.xinsala";
export const RUNIC_TATTOO_FEAT_SLUG = "runic-tattoo";
export const RUNIC_TATTOO_APPLICATION_STATE = "tattoo";
export const RUNIC_TATTOO_CONTENT_IDS = new Set([
    "runesmith.rune.baruiel", "runesmith.rune.ledria", "runesmith.rune.rehgog",
    "runesmith.rune.sertum", "runesmith.rune.tilus", "runesmith.rune.esvadir",
    "runesmith.rune.marssyl", "runesmith.rune.astillu", "runesmith.rune.feikris",
    "runesmith.rune.ichelsu", "runesmith.rune.jurroz", "runesmith.rune.piteregrin",
    "runesmith.rune.trolistri", "runesmith.rune.aiuen",
]);

function isRunesmithChangesEnabled() {
    try {
        return Boolean(game.settings.get(MODULE_ID, RUNESMITH_CHANGES_ENABLED_SETTING));
    } catch {
        return false;
    }
}
const TRACED_RUNE_PLACEHOLDER_TYPE = "traced-rune-placeholder";
// The current normalized usage metadata preserves target categories but omits
// these three printed damage restrictions. Keep the missing machine-readable
// constraints here, keyed by immutable content IDs rather than display text.

function localize(key, replacements = {}) {
    return game.i18n.format(`${I18N_PREFIX}.${key}`, replacements);
}

function isRunesmith(actor) {
    const primaryClass = actor?.type === "character" ? actor.class : null;
    return primaryClass?.type === "class" && primaryClass.actor === actor &&
        actor.itemTypes?.class?.includes(primaryClass) && primaryClass.slug === RUNESMITH_CLASS_SLUG;
}

function canUpdate(actor) {
    return Boolean(game.user?.isGM || actor?.isOwner);
}

export function isRunesmithInActiveCombat(actor) {
    const combat = game.combat;
    return Boolean(combat?.started && combat.active !== false && combat.combatants?.some((combatant) =>
        combatant?.actor?.uuid === actor?.uuid
    ));
}

export function getEtchedRunesMaximum(actor) {
    const level = getRunesmithCharacterLevel(actor);
    if (!isRunesmith(actor) || level === null || level > 20) return null;
    return Math.min(6, Math.floor((level - 1) / 4) + 2);
}

export function canEtchRunesmithRune(actor, record) {
    if (!isRunesmithChangesEnabled()) return false;
    const profile = getEtchTargetProfile(record?.contentId);
    return Boolean(isRunesmith(actor) && canUpdate(actor) && !isRunesmithInActiveCombat(actor) &&
        ["rune", "diacritic"].includes(record?.kind) && record.level <= (getRunesmithCharacterLevel(actor) ?? 0) &&
        getKnownRunesmithContentIds(actor).has(record.contentId) &&
        !isRunesmithDiacriticOnCooldown(actor, record.contentId) &&
        (record.kind !== "diacritic" || getEtchedRunesUsedSlots(readEtched(actor)) < (getEtchedRunesMaximum(actor) ?? 0)) &&
        (record.kind === "diacritic" || Boolean(profile)));
}

function readEtched(actor) {
    const etched = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.etched;
    return Array.isArray(etched) ? etched : [];
}

function readTraced(actor) {
    const traced = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.traced;
    return Array.isArray(traced) ? traced : [];
}

function getDiacriticRecord(contentId) {
    return runeRegistry.get(contentId) ?? getRunesmithDiacriticRecord(contentId);
}

function getAvailableDiacriticRecords(actor) {
    const known = getKnownRunesmithContentIds(actor);
    const level = getRunesmithCharacterLevel(actor) ?? 0;
    const records = runeRegistry.getByKind("diacritic")
        .filter((record) => known.has(record.contentId) && record.level <= level);
    return [...records, ...getFeatGrantedRunesmithDiacritics(actor)];
}

function readTattoo(actor) {
    const tattoo = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.[RUNIC_TATTOO_APPLICATION_STATE];
    return Array.isArray(tattoo) ? tattoo : [];
}

function readApplications(actor, state) {
    if (state === "traced") return readTraced(actor);
    if (state === RUNIC_TATTOO_APPLICATION_STATE) return readTattoo(actor);
    if (state === ORBITING_RUNESTONE_APPLICATION_STATE) {
        const orbiting = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.[ORBITING_RUNESTONE_APPLICATION_STATE];
        return Array.isArray(orbiting) ? orbiting : [];
    }
    return readEtched(actor);
}

export function getRunicTattooApplication(actor) {
    return readTattoo(actor).find(validApplication) ?? null;
}

export function hasRunicTattooFeat(actor) {
    return Boolean(actor?.items?.some((item) => item?.type === "feat" &&
        (item.slug ?? item.system?.slug) === RUNIC_TATTOO_FEAT_SLUG));
}

function validApplication(application) {
    if (!application || typeof application !== "object" || Array.isArray(application) ||
        typeof application.applicationId !== "string" || typeof application.contentId !== "string" ||
        !Number.isInteger(application.sequence) || !["creature", "item", "strike", "custom"].includes(application.targetKind)) return false;
    if (application.targetKind === "custom") {
        return application.bearerActorUuid === null && application.bearerTokenUuid === null &&
            application.targetUuid === null && application.strikeId === null && isValidCustomTargetLabel(application.targetLabel);
    }
    return typeof application.bearerActorUuid === "string" &&
        (application.targetUuid === null || typeof application.targetUuid === "string") &&
        (application.strikeId === null || typeof application.strikeId === "string");
}

function normalizeCustomTargetLabel(value) {
    return typeof value === "string" ? value.trim() : "";
}

function isValidCustomTargetLabel(value) {
    const label = normalizeCustomTargetLabel(value);
    return Boolean(label && label.length <= CUSTOM_TARGET_MAX_LENGTH);
}

function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getLoreStatistics(actor) {
    const loreItems = actor?.itemTypes?.lore ?? [...(actor?.items ?? [])].filter((item) => item?.type === "lore");
    const seen = new Set();
    return loreItems.flatMap((item) => {
        const slug = item?.slug ?? item?.system?.slug;
        if (typeof slug !== "string" || !slug || seen.has(slug)) return [];
        seen.add(slug);
        return [{ itemId: item.id, slug, label: item.name ?? slug }];
    });
}

function getStandardLanguageSlugs(actor) {
    const values = actor?._source?.system?.details?.languages?.value ?? actor?.system?.details?.languages?.value;
    const languages = globalThis.CONFIG?.PF2E?.languages ?? {};
    return [...new Set(Array.isArray(values) ? values.filter((slug) => typeof slug === "string" && slug in languages) : [])];
}

function localizeLanguage(slug) {
    const key = globalThis.CONFIG?.PF2E?.languages?.[slug];
    return typeof key === "string" ? game.i18n.localize(key) : slug;
}

// Mirrors PF2e 8.4.0's internal sluggify(name) path used for Lore Item slugs.
function normalizeLoreNameSlug(value) {
    const label = typeof value === "string" ? value.trim() : "";
    return label.replace(/(\p{Lowercase_Letter})(\p{Uppercase_Letter}(?=$|[\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Join_Control}]))/gu, "$1-$2").toLowerCase().replace(/['’]/gu, "")
        .replace(/[^\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Join_Control}]/gu, " ")
        .trim().replace(/[-\s]+/gu, "-");
}

function normalizeLoreTargets(value, actor = null) {
    const existingById = new Map(getLoreStatistics(actor).map((lore) => [lore.itemId, lore]));
    const seen = new Set();
    return (Array.isArray(value) ? value : []).flatMap((target) => {
        if (!isObject(target)) return [];
        if (target.type === "existing") {
            const lore = existingById.get(target.itemId);
            if (!lore || seen.has(lore.slug)) return [];
            seen.add(lore.slug);
            return [{ type: "existing", itemId: lore.itemId, slug: lore.slug }];
        }
        if (target.type !== "named") return [];
        const label = typeof target.label === "string" ? target.label.trim() : "";
        const slug = normalizeLoreNameSlug(label);
        if (!label || !slug || seen.has(slug)) return [];
        seen.add(slug);
        return [{ type: "named", label, slug }];
    });
}

function addManualLoreTarget(loreTargets, label, actor = null) {
    const normalizedLabel = typeof label === "string" ? label.trim() : "";
    const slug = normalizeLoreNameSlug(normalizedLabel);
    const normalizedTargets = normalizeLoreTargets(loreTargets, actor);
    if (!normalizedLabel || !slug) return { accepted: false, added: false, loreTargets: normalizedTargets };
    if (normalizedTargets.some((target) => target.slug === slug)) {
        return { accepted: true, added: false, loreTargets: normalizedTargets };
    }
    const existing = getLoreStatistics(actor).find((lore) => lore.slug === slug);
    const target = existing
        ? { type: "existing", itemId: existing.itemId, slug: existing.slug }
        : { type: "named", label: normalizedLabel, slug };
    return {
        accepted: true,
        added: true,
        loreTargets: normalizeLoreTargets([...normalizedTargets, target], actor),
    };
}

function migrateLegacyLoreTargets(options, actor = null) {
    const passive = isObject(options?.passive) ? options.passive : {};
    if (Array.isArray(passive.loreTargets)) return passive.loreTargets;
    const bySlug = new Map(getLoreStatistics(actor).map((lore) => [lore.slug, lore]));
    return (Array.isArray(passive.loreSlugs) ? passive.loreSlugs : []).flatMap((slug) => {
        const lore = bySlug.get(slug);
        return lore ? [{ type: "existing", itemId: lore.itemId, slug: lore.slug }] : [];
    });
}

function getPassiveConfiguration(contentId, options = {}, actor = null) {
    const passive = isObject(options?.passive) ? options.passive : {};
    if (contentId === "runesmith.rune.kojastri") {
        return { energyType: typeof passive.energyType === "string" ? passive.energyType : "" };
    }
    if (contentId === "runesmith.rune.sertum") {
        return { loreTargets: migrateLegacyLoreTargets(options, actor) };
    }
    if (contentId === "runesmith.rune.tilus") {
        return {
            languageSlug: typeof passive.languageSlug === "string" ? passive.languageSlug : "",
            loreTargets: migrateLegacyLoreTargets(options, actor),
        };
    }
    return null;
}

function isPassiveConfigurationComplete(contentId, options, bearerActor = null) {
    const configuration = getPassiveConfiguration(contentId, options, bearerActor);
    if (!configuration) return true;
    if (contentId === "runesmith.rune.kojastri") return KOJASTRI_ENERGY_TYPES.has(configuration.energyType);
    return contentId !== "runesmith.rune.tilus" ||
        (Boolean(configuration.languageSlug) && normalizeLoreTargets(configuration.loreTargets, bearerActor).length > 0);
}

function normalizePassiveConfiguration(contentId, options, sourceActor, bearerActor = null) {
    const configuration = getPassiveConfiguration(contentId, options, bearerActor);
    if (!configuration || !isPassiveConfigurationComplete(contentId, options, bearerActor)) return null;
    if (contentId === "runesmith.rune.kojastri") return { passive: { energyType: configuration.energyType } };
    if (contentId === "runesmith.rune.sertum") {
        return {
            passive: {
                loreTargets: normalizeLoreTargets(configuration.loreTargets, bearerActor),
            },
        };
    }
    if (!getStandardLanguageSlugs(sourceActor).includes(configuration.languageSlug)) return null;
    return {
        passive: {
            languageSlug: configuration.languageSlug,
            loreTargets: normalizeLoreTargets(configuration.loreTargets, bearerActor),
        },
    };
}

function passiveConfigurationHtml(contentId, sourceActor, bearerActor, options) {
    if (!PASSIVE_CONFIGURATION_IDS.has(contentId)) return "";
    const configuration = getPassiveConfiguration(contentId, options, bearerActor) ?? {};
    if (contentId === "runesmith.rune.kojastri") {
        const choices = [...KOJASTRI_ENERGY_TYPES].map((type) => `<option value="${type}" ${configuration.energyType === type ? "selected" : ""}>${escapeHtml(localize(`kojastriEnergy${type[0].toUpperCase()}${type.slice(1)}`))}</option>`).join("");
        return `<section class="olegs-qol-etch__configuration"><h3>${escapeHtml(localize("kojastriConfiguration"))}</h3><label class="olegs-qol-etch__custom-label"><span>${escapeHtml(localize("kojastriEnergyType"))}</span><select data-olegs-qol-kojastri-energy><option value="">${escapeHtml(localize("kojastriChooseEnergy"))}</option>${choices}</select></label></section>`;
    }
    const lore = bearerActor ? getLoreStatistics(bearerActor) : [];
    const loreTargets = normalizeLoreTargets(configuration.loreTargets, bearerActor);
    const selectedLore = new Set(loreTargets.filter((target) => target.type === "existing").map((target) => target.itemId));
    const namedLore = loreTargets.filter((target) => target.type === "named");
    const loreChoices = bearerActor
        ? (lore.length
            ? lore.map((entry) => `<label class="olegs-qol-etch__configuration-choice"><input type="checkbox" data-olegs-qol-passive-lore value="${escapeHtml(entry.itemId)}" ${selectedLore.has(entry.itemId) ? "checked" : ""}><span>${escapeHtml(entry.label)}</span></label>`).join("")
            : `<p>${escapeHtml(localize("noLoreStatistics"))}</p>`)
        : "";
    const placeholderKey = contentId === "runesmith.rune.sertum" ? "sertumAdditionalLoreNamePlaceholder" : "tilusAdditionalLoreNamePlaceholder";
    const namedChoices = `<div class="olegs-qol-etch__additional-lore"><strong>${escapeHtml(localize("additionalLoreNames"))}</strong><div class="olegs-qol-etch__additional-lore-input"><input type="text" data-olegs-qol-passive-lore-name placeholder="${escapeHtml(localize(placeholderKey))}"><button type="button" data-olegs-qol-add-passive-lore>${escapeHtml(localize("add"))}</button></div>${namedLore.length ? `<div class="olegs-qol-etch__lore-chips">${namedLore.map((target, index) => `<div class="olegs-qol-etch__lore-chip"><span class="olegs-qol-etch__lore-chip-label">${escapeHtml(target.label)}</span><button type="button" class="olegs-qol-etch__lore-chip-remove" data-olegs-qol-remove-passive-lore="${index}" aria-label="${escapeHtml(localize("removeLoreName", { name: target.label }))}">×</button></div>`).join("")}</div>` : ""}</div>`;
    if (contentId === "runesmith.rune.sertum") return `<section class="olegs-qol-etch__configuration"><h3>${escapeHtml(localize("sertumConfiguration"))}</h3>${bearerActor ? `<div class="olegs-qol-etch__configuration-lore"><strong>${escapeHtml(localize("relatedLoreStatistics"))}</strong>${loreChoices}</div>` : ""}${namedChoices}</section>`;
    const languages = getStandardLanguageSlugs(sourceActor);
    const languageOptions = languages.map((slug) => `<option value="${escapeHtml(slug)}" ${configuration.languageSlug === slug ? "selected" : ""}>${escapeHtml(localizeLanguage(slug))}</option>`).join("");
    return `<section class="olegs-qol-etch__configuration"><h3>${escapeHtml(localize("tilusConfiguration"))}</h3><label class="olegs-qol-etch__custom-label"><span>${escapeHtml(localize("language"))}</span><select data-olegs-qol-tilus-language><option value="">${escapeHtml(localize("chooseLanguage"))}</option>${languageOptions}</select></label>${bearerActor ? `<div class="olegs-qol-etch__configuration-lore"><strong>${escapeHtml(localize("relatedLoreStatistics"))}</strong>${loreChoices}</div>` : ""}${namedChoices}</section>`;
}

export { getEtchedRunesUsedSlots };

function warnOnce(kind, key, details) {
    const warningKey = `${kind}:${key}`;
    if (warned.has(warningKey)) return;
    warned.add(warningKey);
    console.warn(`Oleg's QoL | ${kind} etched rune.`, details);
}

// Registry usage is normalized data, not a displayed description. Unknown values
// intentionally produce no targets so new content fails closed until supported.
export function resolveRuneUsage(usage) {
    if (!Array.isArray(usage) || usage.length === 0) return null;
    const values = new Set(usage);
    const supported = new Set(["creature", "willing-creature", "object", "armor", "shield", "weapon", "unarmed-attack"]);
    if ([...values].some((value) => !supported.has(value))) return null;
    return Object.freeze({
        creature: values.has("creature") || values.has("willing-creature"),
        willing: values.has("willing-creature"),
        object: values.has("object"),
        armor: values.has("armor"),
        shield: values.has("shield"),
        weapon: values.has("weapon"),
        unarmed: values.has("unarmed-attack"),
    });
}

function getPossibleDamageTypes(source) {
    const types = new Set();
    const add = (value) => { if (typeof value === "string") types.add(value); };
    for (const candidate of [source, source?.item]) {
        const damage = candidate?.system?.damage ?? candidate?.damage;
        add(candidate?.damageType);
        add(damage?.damageType);
        for (const entry of Object.values(damage?.rolls ?? damage ?? {})) {
            add(entry?.damageType);
            add(entry?.type);
            for (const type of entry?.types ?? []) add(type);
        }
        for (const type of candidate?.damageTypes ?? []) add(typeof type === "string" ? type : type?.value);
        const traits = candidate?.system?.traits?.value ?? candidate?.traits ?? [];
        for (const trait of traits) {
            const slug = typeof trait === "string" ? trait : trait?.slug;
            const versatile = /^versatile-(b|p|s)$/.exec(slug ?? "");
            if (versatile) add({ b: "bludgeoning", p: "piercing", s: "slashing" }[versatile[1]]);
        }
    }
    return types;
}

export function matchesEtchDamageRequirement(profile, source) {
    const required = profile.damageTypesAny;
    if (!required) return true;
    const types = getPossibleDamageTypes(source);
    return required.some((type) => types.has(type));
}

function isPhysicalItem(item) {
    return item?.isOfType?.("physical") ??
        ["armor", "shield", "weapon", "equipment", "consumable", "treasure", "backpack", "book"].includes(item?.type);
}

export function getPreparedUnarmedStrikes(actor) {
    const actions = Array.isArray(actor?.system?.actions) ? actor.system.actions : [];
    return actions.flatMap((strike, index) => {
        if (strike?.type && strike.type !== "strike") return [];
        if (strike?.ready === false) return [];
        const item = strike.item;
        const traits = item?.traits ?? item?.system?.traits?.value ?? strike.traits ?? [];
        const unarmed = strike.category === "unarmed" || item?.category === "unarmed" || item?.system?.category === "unarmed" ||
            Array.from(traits).some((trait) => (typeof trait === "string" ? trait : trait?.slug) === "unarmed");
        if (!unarmed) return [];
        const rollOptions = typeof item?.getRollOptions === "function" ? item.getRollOptions("item") : [];
        const itemIdOption = typeof item?.id === "string" && item.id ? `item:id:${item.id}` : null;
        if (!itemIdOption || !rollOptions.includes(itemIdOption)) {
            console.warn("Oleg's QoL | Prepared unarmed strike has no exact item roll option.", { actorUuid: actor?.uuid, index, strike });
            return [];
        }
        const identifier = item?.uuid ?? itemIdOption;
        return [{
            id: identifier,
            name: strike.label ?? item?.name ?? strike.name ?? strike.slug,
            img: item?.img ?? strike.img ?? actor.img,
            itemUuid: item?.uuid ?? null,
            predicate: itemIdOption,
            traits,
            strike,
        }];
    });
}

function getAlliance(actor) {
    const alliance = actor?.alliance ?? actor?.system?.details?.alliance;
    return typeof alliance === "string" && alliance.trim() ? alliance.trim().toLowerCase() : null;
}

function getDisposition(token) {
    const disposition = token?.disposition ?? token?.document?.disposition;
    return Number.isInteger(disposition) ? disposition : null;
}

function isAlliedCreatureTarget(sourceActor, targetActor, targetToken = null) {
    if (sourceActor?.uuid && sourceActor.uuid === targetActor?.uuid) return true;
    const sourceAlliance = getAlliance(sourceActor);
    const targetAlliance = getAlliance(targetActor);
    if (sourceAlliance && targetAlliance) return sourceAlliance === targetAlliance;
    const sourceToken = sourceActor?.getActiveTokens?.().find((token) => token?.document ?? token) ?? null;
    const sourceDisposition = getDisposition(sourceToken);
    const targetDisposition = getDisposition(targetToken);
    return sourceDisposition !== null && targetDisposition !== null && sourceDisposition === targetDisposition;
}

function getApplicationTargets(actor, profile, sourceActor = null, bearerToken = null) {
    const targets = [];
    if (profile.oppositionTargetOnly) {
        if (getAlliance(actor) !== "opposition") return { targets, unavailable: localize("oppositionTargetRequired") };
        if (profile.targetKinds.includes("creature")) {
            targets.push({ kind: "creature", uuid: actor.uuid, strikeId: null, name: localize("body"), img: actor.img, reason: localize("target") });
        }
        if (profile.targetKinds.includes("object")) {
            for (const item of actor?.items ?? []) {
                if (isPhysicalItem(item)) targets.push({ kind: "item", uuid: item.uuid, strikeId: null, name: item.name, img: item.img, reason: localize("item") });
            }
        }
        return { targets, unavailable: targets.length ? null : localize("oppositionTargetRequired") };
    }
    const alliedCreatureBlocked = Boolean(profile.forbidAlliedCreatureTarget && isAlliedCreatureTarget(sourceActor, actor, bearerToken));
    if (profile.targetKinds.includes("creature")) {
        if (!alliedCreatureBlocked) targets.push({ kind: "creature", uuid: actor.uuid, strikeId: null, name: localize("body"), img: actor.img, reason: profile.willing ? localize("willingCreatureReminder") : "" });
    }
    const canInspect = Boolean(actor?.items);
    if (!canInspect && profile.targetKinds.some((kind) => kind !== "creature")) {
        return { targets, unavailable: localize("unableToInspectInventory") };
    }
    for (const item of actor?.items ?? []) {
        const matches = (profile.targetKinds.includes("object") && isPhysicalItem(item)) ||
            (profile.targetKinds.includes("armor") && item.type === "armor") ||
            (profile.targetKinds.includes("shield") && item.type === "shield") ||
            (profile.targetKinds.includes("weapon") && item.type === "weapon");
        if (matches && matchesEtchDamageRequirement(profile, item)) targets.push({ kind: "item", uuid: item.uuid, strikeId: null, name: item.name, img: item.img, reason: localize("item") });
    }
    if (profile.targetKinds.includes("unarmed")) {
        for (const strike of getPreparedUnarmedStrikes(actor)) {
            if (matchesEtchDamageRequirement(profile, strike.strike)) targets.push({ kind: "strike", uuid: strike.itemUuid, strikeId: strike.id, name: strike.name, img: strike.img, reason: localize("unarmedAttack") });
        }
    }
    if (targets.length) return { targets, unavailable: null };
    if (alliedCreatureBlocked) return { targets, unavailable: localize("cannotEtchAlliedCreature") };
    if (profile.targetKinds.includes("shield")) return { targets, unavailable: localize("noValidShield") };
    if (profile.targetKinds.includes("armor")) return { targets, unavailable: localize("noValidArmor") };
    if (profile.targetKinds.includes("weapon")) return { targets, unavailable: localize("noValidWeapon") };
    if (profile.targetKinds.includes("unarmed")) return { targets, unavailable: localize("noValidUnarmedAttack") };
    return { targets, unavailable: localize("noValidApplicationTargets") };
}

function isArmoredCreature(actor) {
    const armor = actor?.itemTypes?.armor ?? [...(actor?.items ?? [])].filter((item) => item?.type === "armor");
    return armor.some((item) => item?.isEquipped === true || item?.system?.equipped?.value === true);
}

// Runic Tattoo is always drawn on the Runesmith's body. Its bearer resolution
// deliberately does not reuse the ordinary Etch target list: a printed
// creature option wins over object/armor alternatives, while weapon-or-unarmed
// runes can use only one of the Runesmith's compatible unarmed attacks.
function getRunicTattooTargets(actor, profile, contentId) {
    if (contentId === "runesmith.rune.feikris" && !isArmoredCreature(actor)) {
        return { targets: [], unavailable: localize("runicTattooArmoredCreatureRequired") };
    }
    if (profile.targetKinds.includes("unarmed")) {
        const targets = getPreparedUnarmedStrikes(actor)
            .filter((strike) => matchesEtchDamageRequirement(profile, strike.strike))
            .map((strike) => ({
                kind: "strike",
                uuid: strike.itemUuid,
                strikeId: strike.id,
                name: strike.name,
                img: strike.img,
                reason: localize("unarmedAttack"),
            }));
        return { targets, unavailable: targets.length ? null : localize("noValidUnarmedAttack") };
    }
    if (profile.targetKinds.includes("creature")) {
        return {
            targets: [{ kind: "creature", uuid: actor.uuid, strikeId: null, name: localize("body"), img: actor.img, reason: "" }],
            unavailable: null,
        };
    }
    return { targets: [], unavailable: localize("noValidApplicationTargets") };
}

function isAlly(source, actor) {
    if (typeof source?.isAllyOf === "function") return source.isAllyOf(actor);
    const alliance = String(actor?.alliance ?? actor?.system?.details?.alliance ?? "").toLowerCase();
    return alliance === "party";
}

function bearerCandidates(sourceActor, profile = null) {
    const candidates = new Map();
    const add = (actor, token, source) => {
        if (!actor?.uuid || candidates.has(actor.uuid)) return;
        candidates.set(actor.uuid, { actor, token, source });
    };
    if (profile?.oppositionTargetOnly) {
        for (const target of game.user?.targets ?? []) {
            const actor = target?.actor;
            if (actor?.uuid && getAlliance(actor) === "opposition") add(actor, target.document ?? target, "target");
        }
        return [...candidates.values()];
    }
    add(sourceActor, null, "self");
    for (const party of sourceActor.parties ?? []) {
        if (!party?.isOfType?.("party")) continue;
        for (const member of party.members ?? []) add(member, null, "party");
    }
    for (const target of game.user?.targets ?? []) {
        const actor = target?.actor;
        if (!actor || (!profile?.forbidAlliedCreatureTarget && !isAlly(sourceActor, actor))) continue;
        const existing = candidates.get(actor.uuid);
        if (existing) existing.token = target.document ?? target;
        else add(actor, target.document ?? target, "target");
    }
    return [...candidates.values()];
}

function isCurrentUserTarget(tokenUuid, actorUuid) {
    return [...(game.user?.targets ?? [])].some((target) => {
        const document = target?.document ?? target;
        return document?.uuid === tokenUuid && target?.actor?.uuid === actorUuid;
    });
}

function getDialog() {
    return foundry.appv1?.api?.Dialog ?? globalThis.Dialog ?? null;
}

function fitRunesmithApplicationDialog(dialog, root) {
    requestAnimationFrame(() => {
        if (!root?.isConnected || typeof dialog?.setPosition !== "function") return;
        const app = root.closest(".app");
        const content = root.closest(".window-content");
        const viewportHeight = globalThis.innerHeight ?? document.documentElement?.clientHeight ?? 0;
        if (!app || !content || viewportHeight <= 0) return;

        const chromeHeight = app.offsetHeight - content.offsetHeight;
        const maximumHeight = Math.max(0, viewportHeight - 32);
        const contentHeight = content.scrollHeight;
        dialog.setPosition({ height: Math.min(maximumHeight, Math.ceil(chromeHeight + contentHeight)) });
    });
}

function choose(title, content, confirmLabel, read) {
    const Dialog = getDialog();
    if (!Dialog) {
        ui.notifications.error(game.i18n.localize("OLEGSQOL.common.dialogUnavailable"));
        return Promise.resolve(null);
    }
    return new Promise((resolve) => {
        let completed = false;
        const finish = (value) => { if (!completed) { completed = true; resolve(value); } };
        new Dialog({ title, content, buttons: {
            confirm: { label: confirmLabel, callback: (html) => finish(read(getApplicationElement(html))) },
            cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel"), callback: () => finish(null) },
        }, default: "confirm", close: () => finish(null) }).render(true);
    });
}

async function resolveUuid(uuid) {
    if (!uuid) return null;
    try { return await fromUuid(uuid); } catch { return null; }
}

export function createRunicRepertoireResolver() {
    const documents = new Map();
    return (uuid) => {
        if (!uuid) return null;
        if (!documents.has(uuid)) documents.set(uuid, resolveUuid(uuid));
        return documents.get(uuid);
    };
}

async function validateNewApplication(sourceActor, contentId, bearerActorUuid, bearerTokenUuid, targetKind, targetUuid, strikeId, targetLabel = null, configurationOptions = {}, applicationState = "etched", { allowedTargetTokenUuid = null } = {}) {
    if (!isRunesmith(sourceActor) || !canUpdate(sourceActor)) return { error: "noPermission" };
    if (applicationState === "etched" && isRunesmithInActiveCombat(sourceActor)) return { error: "combatUnavailable" };
    const record = runeRegistry.get(contentId);
    const maximum = applicationState === "etched" ? getEtchedRunesMaximum(sourceActor) : null;
    if (!record || record.kind !== "rune" || record.level > (getRunesmithCharacterLevel(sourceActor) ?? 0) || !getKnownRunesmithContentIds(sourceActor).has(contentId) || (applicationState === "etched" && maximum === null) || (applicationState === RUNIC_TATTOO_APPLICATION_STATE && !RUNIC_TATTOO_CONTENT_IDS.has(contentId))) return { error: "createFailed" };
    if (targetKind === "custom") {
        if (applicationState === RUNIC_TATTOO_APPLICATION_STATE) return { error: "createFailed" };
        const label = normalizeCustomTargetLabel(targetLabel);
        if (!isValidCustomTargetLabel(label) || bearerActorUuid !== null || bearerTokenUuid !== null || targetUuid !== null || strikeId !== null) return { error: "customTargetRequired" };
        const normalizedOptions = normalizePassiveConfiguration(contentId, configurationOptions, sourceActor);
        if (PASSIVE_CONFIGURATION_IDS.has(contentId) && !normalizedOptions) return { error: "configurationRequired" };
        // Xinsala's scene Region is the target. Unlike ordinary custom labels,
        // its stable Region UUID is required later by passive sync and Invoke.
        const xinsalaRegionUuid = configurationOptions?.xinsala?.regionUuid;
        if (contentId === XINSALA_CONTENT_ID && (typeof xinsalaRegionUuid !== "string" || !xinsalaRegionUuid)) return { error: "createFailed" };
        return {
            record, maximum, bearer: null, target: { kind: "custom", label }, bearerTokenUuid: null,
            options: contentId === XINSALA_CONTENT_ID
                ? { xinsala: { regionUuid: xinsalaRegionUuid } }
                : normalizedOptions ?? {},
        };
    }
    const bearer = await resolveUuid(bearerActorUuid);
    if (!bearer?.uuid) return { error: "createFailed" };
    if (applicationState === RUNIC_TATTOO_APPLICATION_STATE && bearer.uuid !== sourceActor.uuid) return { error: "createFailed" };
    if (applicationState === RUNIC_TATTOO_APPLICATION_STATE && bearerTokenUuid !== null) return { error: "createFailed" };
    let bearerToken = null;
    if (bearerTokenUuid) {
        bearerToken = await resolveUuid(bearerTokenUuid);
        if (bearerToken?.actor?.uuid !== bearer.uuid) return { error: "createFailed" };
    }
    const profile = getEtchTargetProfile(contentId);
    if (!profile || !validateEtchTargetProfiles(runeRegistry.getAll())) { console.warn("Oleg's QoL | Invalid etched rune target profile.", { contentId, usage: record.usage }); return { error: "createFailed" }; }
    const targetOptions = applicationState === RUNIC_TATTOO_APPLICATION_STATE
        ? getRunicTattooTargets(sourceActor, profile, contentId).targets
        : getApplicationTargets(bearer, profile, sourceActor, bearerToken).targets;
    const target = targetOptions.find((option) => option.kind === targetKind && option.uuid === targetUuid && option.strikeId === strikeId);
    const selectedTraceBearer = applicationState === "traced" &&
        typeof allowedTargetTokenUuid === "string" && allowedTargetTokenUuid &&
        bearerTokenUuid === allowedTargetTokenUuid && Boolean(target);
    const permitted = applicationState === RUNIC_TATTOO_APPLICATION_STATE || selectedTraceBearer || bearerCandidates(sourceActor, profile)
        .some((candidate) => candidate.actor.uuid === bearer.uuid);
    if (!permitted) return { error: "createFailed" };
    if (profile.oppositionTargetOnly && (!["creature", "item"].includes(targetKind) || !bearerToken?.uuid || (!isCurrentUserTarget(bearerToken.uuid, bearer.uuid) && bearerToken.uuid !== allowedTargetTokenUuid) || getAlliance(bearer) !== "opposition")) return { error: "oppositionTargetRequired" };
    if (targetKind === "creature" && profile.forbidAlliedCreatureTarget && isAlliedCreatureTarget(sourceActor, bearer, bearerToken)) return { error: "alliedCreatureForbidden" };
    if (!target) return { error: "createFailed" };
    const normalizedOptions = normalizePassiveConfiguration(contentId, configurationOptions, sourceActor, bearer);
    if (PASSIVE_CONFIGURATION_IDS.has(contentId) && !normalizedOptions) return { error: "configurationRequired" };
    return { record, maximum, bearer, target, bearerTokenUuid: bearerTokenUuid ?? null, options: normalizedOptions ?? {} };
}

function nextSequence(applications) {
    return applications.reduce((maximum, application) => Math.max(maximum, Number.isInteger(application?.sequence) ? application.sequence : 0), 0) + 1;
}

function getTracedCombatLifecycle(actor) {
    const combat = game.combat;
    if (!combat?.started || combat.active === false) return null;
    const sourceCombatant = combat.combatants?.find((combatant) => combatant?.actor?.uuid === actor?.uuid);
    if (!sourceCombatant?.id) return null;
    const createdRound = Number.isInteger(combat.round) ? combat.round : null;
    const createdTurn = Number.isInteger(combat.turn) ? combat.turn : null;
    const createdDuringSourceTurn = combat.combatant?.id === sourceCombatant.id;
    return {
        mode: "combat",
        combatId: combat.id,
        sourceCombatantId: sourceCombatant.id,
        createdRound,
        createdTurn,
        createdDuringSourceTurn,
        ownerTurnEndsRemaining: createdDuringSourceTurn ? 2 : 1,
        lastProcessedTurnKey: null,
    };
}

async function saveApplication(actor, details, replaceId = null, onBeforeUpdate, applicationState = "etched", { notify = true, returnResult = false, allowedTargetTokenUuid = null } = {}) {
    const result = (ok, code = null, extra = {}) => returnResult ? { ok, code, ...extra } : ok;
    const validation = await validateNewApplication(actor, details.contentId, details.bearerActorUuid, details.bearerTokenUuid, details.targetKind, details.targetUuid, details.strikeId, details.targetLabel, details.options, applicationState, { allowedTargetTokenUuid });
    if (validation.error) {
        if (notify) ui.notifications.error(localize(["alliedCreatureForbidden", "customTargetRequired", "oppositionTargetRequired", "configurationRequired"].includes(validation.error) ? validation.error : `error.${validation.error}`));
        return result(false, validation.error);
    }
    const current = readApplications(actor, applicationState);
    const usedSlots = getEtchedRunesUsedSlots(current);
    if (applicationState === "etched" && usedSlots > validation.maximum) { if (notify) ui.notifications.warn(localize("maximumEtchedRunesReached")); return result(false, "maximumEtchedRunesReached"); }
    if (applicationState === RUNIC_TATTOO_APPLICATION_STATE && current.length > 1) {
        if (notify) ui.notifications.error(localize("error.createFailed"));
        return result(false, "createFailed");
    }
    if (replaceId && applicationState === RUNIC_TATTOO_APPLICATION_STATE) {
        if (!current.some((application) => application?.applicationId === replaceId)) {
            if (notify) ui.notifications.error(localize("error.createFailed"));
            return result(false, "createFailed");
        }
    } else if (replaceId) {
        const oldest = current.filter(validApplication).sort((left, right) => left.sequence - right.sequence)[0];
        if (usedSlots !== validation.maximum || oldest?.applicationId !== replaceId) {
            if (notify) ui.notifications.error(localize("error.createFailed"));
            return result(false, "createFailed");
        }
    } else if (applicationState === "etched" && usedSlots >= validation.maximum) { if (notify) ui.notifications.warn(localize("maximumEtchedRunesReached")); return result(false, "maximumEtchedRunesReached"); }
    else if (applicationState === RUNIC_TATTOO_APPLICATION_STATE && current.length) { if (notify) ui.notifications.error(localize("error.createFailed")); return result(false, "createFailed"); }
    const applications = current.filter((application) => application?.applicationId !== replaceId);
    const applicationId = typeof details.applicationId === "string" && details.applicationId ? details.applicationId : foundry.utils.randomID();
    const tracedLifecycle = applicationState === "traced" ? getTracedCombatLifecycle(actor) : null;
    applications.push({ applicationId, contentId: details.contentId, sequence: nextSequence(current), ...(applicationState === RUNIC_TATTOO_APPLICATION_STATE ? { dormant: false } : {}), ...(applicationState === "traced" ? {
        sourceActorUuid: actor.uuid,
        targetAlliance: typeof details.targetAlliance === "string" ? details.targetAlliance : null,
        targetDisplayName: typeof details.targetDisplayName === "string" ? details.targetDisplayName : null,
        targetApplicationDisplayName: typeof details.targetApplicationDisplayName === "string" ? details.targetApplicationDisplayName : null,
        ...(tracedLifecycle ? { lifecycle: tracedLifecycle } : {}),
    } : {}), bearerActorUuid: validation.bearer?.uuid ?? null, bearerTokenUuid: validation.bearerTokenUuid, targetKind: details.targetKind, targetUuid: details.targetKind === "custom" ? null : details.targetUuid, strikeId: details.targetKind === "custom" ? null : details.strikeId, ...(details.targetKind === "custom" ? { targetLabel: validation.target.label } : {}), options: validation.options });
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), [applicationState]: applications };
    try { const operationId = foundry.utils.randomID(); await onBeforeUpdate?.(actor, operationId); await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: applicationState, olegsQolOperationId: operationId }); return result(true, null, { applicationId }); }
    catch (error) { console.error(`Oleg's QoL | Failed to save ${applicationState} rune.`, error); if (notify) ui.notifications.error(localize("error.createFailed")); return result(false, "createFailed"); }
}

async function placeXinsalaRegion({ actor, applicationId, placement }) {
    const scene = canvas.scene ?? null;
    const gridSize = Number(scene?.grid?.size ?? canvas.grid?.size);
    const gridDistance = Number(scene?.grid?.distance ?? canvas.grid?.distance);
    if (scene?.documentName !== "Scene" || !Number.isFinite(gridSize) || gridSize <= 0 || !Number.isFinite(gridDistance) || gridDistance <= 0 || typeof canvas.regions?.placeRegion !== "function") throw new Error("Xinsala Region placement is unavailable.");
    const region = await canvas.regions.placeRegion({
        name: localize("xinsalaRegionName"), color: game.user?.color?.toString() ?? "#5b8ecb", visibility: CONST.REGION_VISIBILITY.ALWAYS,
        highlightMode: "coverage", displayMeasurements: true, ownership: { [game.user.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER }, attachment: { token: null },
        // A scene point has no token base. The Region is a free-placed circle;
        // PF2e's area metadata below preserves its emanation semantics.
        shapes: [{ type: "ellipse", x: 0, y: 0, radiusX: (30 * gridSize) / gridDistance, radiusY: (30 * gridSize) / gridDistance, rotation: 0, hole: false, gridBased: true }],
        flags: { [MODULE_ID]: { xinsalaRegion: { contentId: XINSALA_CONTENT_ID, applicationId, placement, sourceActorUuid: actor.uuid, regionUuid: null } }, pf2e: { areaShape: "emanation", origin: { actor: actor.uuid, traits: ["magical"] } } },
    });
    if (!region?.uuid) return null;
    await region.update({ [`flags.${MODULE_ID}.xinsalaRegion.regionUuid`]: region.uuid });
    return region;
}

async function openXinsalaRuneApplication({ actor, applicationState, onChanged, onBeforeUpdate }) {
    const record = runeRegistry.get(XINSALA_CONTENT_ID);
    if (!isRunesmith(actor) || !canUpdate(actor) || !record || record.level > (getRunesmithCharacterLevel(actor) ?? 0) || !getKnownRunesmithContentIds(actor).has(XINSALA_CONTENT_ID)) { ui.notifications.error(localize("error.createFailed")); return false; }
    if (applicationState === "etched" && isRunesmithInActiveCombat(actor)) { ui.notifications.warn(localize("combatUnavailable")); return false; }
    const sheet = actor.sheet ?? null;
    const wasMinimized = Boolean(sheet?.minimized ?? sheet?._minimized);
    const applicationId = foundry.utils.randomID();
    let region = null;
    try {
        if (!wasMinimized && typeof sheet?.minimize === "function") await sheet.minimize();
        region = await placeXinsalaRegion({ actor, applicationId, placement: applicationState });
        if (!region) return false;
        const saved = await saveApplication(actor, { applicationId, contentId: XINSALA_CONTENT_ID, bearerActorUuid: null, bearerTokenUuid: null, targetKind: "custom", targetUuid: null, strikeId: null, targetLabel: localize("xinsalaRegionName"), options: { xinsala: { regionUuid: region.uuid } } }, null, onBeforeUpdate, applicationState, { notify: false, returnResult: true });
        if (!saved?.ok) { await region.parent.deleteEmbeddedDocuments("Region", [region.id]); ui.notifications.error(localize("xinsalaPlacementFailed")); return false; }
        await onChanged?.(actor);
        return true;
    } catch (error) {
        if (region?.parent?.deleteEmbeddedDocuments) await region.parent.deleteEmbeddedDocuments("Region", [region.id]);
        console.error("Oleg's QoL | Xinsala Region placement failed.", error);
        ui.notifications.error(localize("xinsalaPlacementFailed"));
        return false;
    } finally {
        if (!wasMinimized && typeof sheet?.maximize === "function") await sheet.maximize();
    }
}

async function openRunesmithRuneApplication({ actor, contentId, onChanged, onBeforeUpdate, applicationState = "etched", replaceId = null }) {
    const tracing = applicationState === "traced";
    const tattoo = applicationState === RUNIC_TATTOO_APPLICATION_STATE;
    const record = runeRegistry.get(contentId);
    if (!isRunesmith(actor) || !canUpdate(actor) || !record || !["rune", "diacritic"].includes(record.kind) || record.level > (getRunesmithCharacterLevel(actor) ?? 0) || !getKnownRunesmithContentIds(actor).has(contentId)) { ui.notifications.error(localize("error.createFailed")); return; }
    if (!tracing && isRunesmithInActiveCombat(actor)) { ui.notifications.warn(localize("combatUnavailable")); return; }
    if (record.kind === "diacritic") {
        if (tracing) { ui.notifications.error(localize("error.createFailed")); return; }
        await openDiacriticEtch({ actor, diacritic: record, onChanged, onBeforeUpdate });
        return;
    }
    if (contentId === XINSALA_CONTENT_ID) return openXinsalaRuneApplication({ actor, applicationState, onChanged, onBeforeUpdate });
    const profile = getEtchTargetProfile(contentId);
    if (!profile || !validateEtchTargetProfiles(runeRegistry.getAll())) { console.warn("Oleg's QoL | Invalid etched rune target profile.", { contentId, usage: record.usage }); ui.notifications.error(localize("error.createFailed")); return; }
    const candidates = tattoo
        ? [{ actor, token: null, source: "self", ...getRunicTattooTargets(actor, profile, contentId), index: 0 }]
        : bearerCandidates(actor, profile)
            .map((candidate, index) => ({ ...candidate, ...getApplicationTargets(candidate.actor, profile, actor, candidate.token), index }));
    if (tattoo && !candidates[0].targets.length) {
        ui.notifications.warn(candidates[0].unavailable ?? localize("noValidApplicationTargets"));
        return false;
    }
    const automaticTarget = tattoo && !PASSIVE_CONFIGURATION_IDS.has(contentId)
        ? candidates.flatMap((candidate) => candidate.targets.map((target) => ({ candidate, target })))
        : [];
    if (automaticTarget.length === 1) {
        const { candidate, target } = automaticTarget[0];
        const saved = await saveApplication(actor, {
            contentId,
            bearerActorUuid: candidate.actor.uuid,
            bearerTokenUuid: candidate.token?.uuid ?? null,
            targetKind: target.kind,
            targetUuid: target.uuid,
            strikeId: target.strikeId,
            options: {},
        }, replaceId, onBeforeUpdate, applicationState, { returnResult: true });
        if (saved?.ok) await onChanged?.(actor);
        return saved?.ok ?? false;
    }
    const Dialog = getDialog();
    if (!Dialog) { ui.notifications.error(game.i18n.localize("OLEGSQOL.common.dialogUnavailable")); return; }
    let selectedBearer = tattoo && candidates.length === 1 ? candidates[0].index : null;
    let selectedTarget = tattoo && candidates.length === 1 && candidates[0].targets.length === 1 ? 0 : null;
    let customSelected = false;
    let customLabel = "";
    let passiveOptions = {};
    let dialog;
    const render = async (root) => {
        const current = readApplications(actor, applicationState);
        const usedSlots = getEtchedRunesUsedSlots(current);
        const maximum = tracing ? null : tattoo ? 1 : getEtchedRunesMaximum(actor) ?? 0;
        const bearer = candidates[selectedBearer];
        const standardTarget = bearer?.targets?.[selectedTarget];
        const target = customSelected ? { kind: "custom", name: customLabel || localize("custom") } : standardTarget;
        const configurationVisible = !tracing && PASSIVE_CONFIGURATION_IDS.has(contentId) && Boolean(bearer || customSelected);
        const configuration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null);
        const configurationComplete = tracing || !PASSIVE_CONFIGURATION_IDS.has(contentId) || isPassiveConfigurationComplete(contentId, passiveOptions, bearer?.actor ?? null);
        const oldest = current.filter(validApplication).sort((left, right) => left.sequence - right.sequence)[0];
        const rows = candidates.map((candidate) => `<label class="olegs-qol-etch__choice ${candidate.targets.length ? "" : "is-disabled"}"><input type="radio" name="bearer" value="${candidate.index}" ${candidate.targets.length ? "" : "disabled"} ${selectedBearer === candidate.index ? "checked" : ""}><img src="${escapeHtml(candidate.actor.img)}" alt=""><span><strong>${escapeHtml(candidate.actor.name)}</strong><small>${escapeHtml(localize(candidate.source))} — ${escapeHtml(candidate.targets.length ? `${candidate.targets.length} ${localize("validTargets")}` : candidate.unavailable ?? localize("noValidApplicationTargets"))}</small></span></label>`).join("");
        const standardTargets = bearer?.targets?.map((entry, index) => `<label class="olegs-qol-etch__choice"><input type="radio" name="target" value="${index}" ${!customSelected && selectedTarget === index ? "checked" : ""}><img src="${escapeHtml(entry.img)}" alt=""><span><strong>${escapeHtml(entry.name)}</strong><small>${escapeHtml(entry.reason)}</small></span></label>`).join("") ?? "";
        const customTarget = tattoo ? "" : `<section class="olegs-qol-etch__custom"><label class="olegs-qol-etch__choice olegs-qol-etch__choice--custom"><input type="radio" name="target" value="custom" ${customSelected ? "checked" : ""}><span class="olegs-qol-etch__choice-text"><strong>${escapeHtml(localize("custom"))}</strong><small>${escapeHtml(localize("customTargetHint"))}</small></span></label>${customSelected ? `<label class="olegs-qol-etch__custom-label"><span>${escapeHtml(localize("customTargetLabel"))}</span><input type="text" data-olegs-qol-custom-target maxlength="${CUSTOM_TARGET_MAX_LENGTH}" value="${escapeHtml(customLabel)}" placeholder="${escapeHtml(localize("customTargetPlaceholder"))}"></label>` : ""}</section>`;
        const summary = `<p>${escapeHtml(localize("bearer"))}: ${escapeHtml(bearer?.actor.name ?? "—")}<br>${escapeHtml(localize("target"))}: ${escapeHtml(target?.name ?? "—")}${tracing ? "" : `<br>${escapeHtml(localize("etchedRunesCount", { current: usedSlots, maximum }))}`}</p>`;
        const etchDetails = !tracing && !tattoo && usedSlots === maximum && oldest ? `<p class="olegs-qol-etch__warning">${escapeHtml(localize("oldestRuneWillFade"))}</p>` : "";
        const etchReminder = tracing || tattoo ? "" : `<p><small>${escapeHtml(localize("etchingTimeReminder"))}</small></p>`;
        const submitDisabled = !target || !configurationComplete || (!tracing && !tattoo && usedSlots > maximum);
        const submitLabel = tracing ? localize("trace") : tattoo && replaceId ? localize("replace") : tattoo ? localize("etch") : usedSlots === maximum ? localize("replaceOldestAndEtch") : localize("etch");
        const bearerColumn = tattoo ? "" : `<section><h3>${escapeHtml(localize("chooseBearer"))}</h3><div class="olegs-qol-etch__choices">${rows}</div></section>`;
        const targetColumn = tattoo && bearer?.targets?.length === 1 ? "" : `<section><h3>${escapeHtml(localize("chooseApplicationTarget"))}</h3><div class="olegs-qol-etch__choices">${standardTargets || `<p>${escapeHtml(localize("noValidApplicationTargets"))}</p>`}</div></section>`;
        root.innerHTML = `<div class="olegs-qol-etch"><p><strong>${escapeHtml(record.name)}</strong></p>${bearerColumn || targetColumn ? `<div class="olegs-qol-etch__columns">${bearerColumn}${targetColumn}</div>` : ""}${customTarget}${configurationVisible ? passiveConfigurationHtml(contentId, actor, bearer?.actor ?? null, passiveOptions) : ""}${summary}${etchDetails}${etchReminder}<button type="button" class="olegs-qol-etch__submit" data-olegs-qol-etch-save ${submitDisabled ? "disabled" : ""}>${escapeHtml(submitLabel)}</button></div>`;
        if (customSelected && !isValidCustomTargetLabel(customLabel)) root.querySelector("[data-olegs-qol-etch-save]").disabled = true;
        root.querySelectorAll('input[name="bearer"]').forEach((input) => input.addEventListener("change", () => { selectedBearer = Number(input.value); selectedTarget = null; customSelected = false; if (PASSIVE_CONFIGURATION_IDS.has(contentId)) passiveOptions = { passive: { ...(configuration ?? {}), loreTargets: normalizeLoreTargets(configuration?.loreTargets, candidates[selectedBearer]?.actor ?? null) } }; void render(root); }));
        root.querySelectorAll('input[name="target"]').forEach((input) => input.addEventListener("change", () => { if (input.value === "custom") { customSelected = true; selectedTarget = null; } else { customSelected = false; selectedTarget = Number(input.value); } void render(root); }));
        const refreshSubmitState = () => {
            const save = root.querySelector("[data-olegs-qol-etch-save]");
            const complete = tracing || !PASSIVE_CONFIGURATION_IDS.has(contentId) || isPassiveConfigurationComplete(contentId, passiveOptions, bearer?.actor ?? null);
            if (save) save.disabled = !target || !isValidCustomTargetLabel(customSelected ? customLabel : "valid") || !complete || (!tracing && usedSlots > maximum);
        };
        root.querySelector("[data-olegs-qol-custom-target]")?.addEventListener("input", (event) => { customLabel = event.currentTarget.value; refreshSubmitState(); });
        root.querySelector("[data-olegs-qol-tilus-language]")?.addEventListener("change", (event) => { const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; passiveOptions = { passive: { ...currentConfiguration, languageSlug: event.currentTarget.value, loreTargets: normalizeLoreTargets(currentConfiguration.loreTargets, bearer?.actor ?? null) } }; refreshSubmitState(); });
        root.querySelector("[data-olegs-qol-kojastri-energy]")?.addEventListener("change", (event) => { passiveOptions = { passive: { energyType: event.currentTarget.value } }; refreshSubmitState(); });
        root.querySelectorAll("[data-olegs-qol-passive-lore]").forEach((input) => input.addEventListener("change", () => { const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; const selected = new Set([...root.querySelectorAll("[data-olegs-qol-passive-lore]:checked")].map((entry) => entry.value)); const existing = getLoreStatistics(bearer?.actor).filter((entry) => selected.has(entry.itemId)).map((entry) => ({ type: "existing", itemId: entry.itemId, slug: entry.slug })); passiveOptions = { passive: { ...currentConfiguration, loreTargets: normalizeLoreTargets([...existing, ...currentConfiguration.loreTargets.filter((target) => target.type === "named")], bearer?.actor ?? null) } }; refreshSubmitState(); }));
        root.querySelector("[data-olegs-qol-add-passive-lore]")?.addEventListener("click", () => { const input = root.querySelector("[data-olegs-qol-passive-lore-name]"); const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; const addition = addManualLoreTarget(currentConfiguration.loreTargets, input?.value, bearer?.actor ?? null); if (!addition.accepted) return; passiveOptions = { passive: { ...currentConfiguration, loreTargets: addition.loreTargets } }; if (input) input.value = ""; if (addition.added) void render(root); else input?.focus(); });
        root.querySelectorAll("[data-olegs-qol-remove-passive-lore]").forEach((button) => button.addEventListener("click", () => { const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; const named = currentConfiguration.loreTargets.filter((target) => target.type === "named"); const index = Number(button.dataset.olegsQolRemovePassiveLore); const removed = named[index]; passiveOptions = { passive: { ...currentConfiguration, loreTargets: currentConfiguration.loreTargets.filter((target) => target !== removed) } }; void render(root); }));
        root.querySelector("[data-olegs-qol-etch-save]")?.addEventListener("click", async () => {
            const detail = customSelected
                ? { contentId, bearerActorUuid: null, bearerTokenUuid: null, targetKind: "custom", targetUuid: null, strikeId: null, targetLabel: customLabel, options: passiveOptions }
                : { contentId, bearerActorUuid: bearer.actor.uuid, bearerTokenUuid: bearer.token?.uuid ?? null, targetKind: target.kind, targetUuid: target.uuid, strikeId: target.strikeId, options: passiveOptions };
            if (await saveApplication(actor, detail, tattoo ? replaceId : !tracing && usedSlots === maximum ? oldest?.applicationId : null, onBeforeUpdate, applicationState)) {
                if (applicationState === "etched" && !customSelected) playRunesmithTokenVfx(bearer?.actor, "assets/vfx/runesmith/etch.webm");
                await onChanged?.(actor);
                await dialog.close();
            }
            else { selectedTarget = null; await render(root); }
        });
        fitRunesmithApplicationDialog(dialog, root);
    };
    dialog = new Dialog({ title: localize(tracing ? "confirmTrace" : "confirmEtching"), content: '<div class="olegs-qol-etch-root"></div>', buttons: { cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel") } }, render: (html) => { const root = getApplicationElement(html); void render(root?.matches(".olegs-qol-etch-root") ? root : root?.querySelector(".olegs-qol-etch-root")); } });
    dialog.render(true);
}

export async function openEtchRunesmithRune(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return openRunesmithRuneApplication({ ...options, applicationState: "etched" });
}

function getSelectedTraceTarget() {
    const targets = [...(game.user?.targets ?? [])];
    if (targets.length !== 1) return { ok: false, code: "traceTargetRequired" };
    const targetToken = targets[0]?.document ?? targets[0] ?? null;
    const targetActor = targets[0]?.actor ?? targetToken?.actor ?? null;
    if (!targetToken?.uuid || !targetActor?.uuid) return { ok: false, code: "traceTargetRequired" };
    return { ok: true, targetActor, targetToken };
}

function measureTraceDistance(sourceActor, targetToken) {
    const sourceTokens = (sourceActor?.getActiveTokens?.() ?? [])
        .map((token) => {
            const document = token?.document ?? token;
            return token?.object ?? document?.object ?? (canvas?.tokens?.placeables ?? []).find((entry) => entry?.document?.uuid === document?.uuid) ?? token;
        })
        .filter((token) => typeof token?.distanceTo === "function");
    const targetTokenObject = targetToken?.object ?? (canvas?.tokens?.placeables ?? []).find((token) => token?.document?.uuid === targetToken?.uuid) ?? null;
    if (sourceTokens.length !== 1 || !targetTokenObject) return Number.NaN;
    try {
        const distance = Number(sourceTokens[0].distanceTo(targetTokenObject));
        return Number.isFinite(distance) ? distance : Number.NaN;
    } catch {
        return Number.NaN;
    }
}

function getTracePlan(sourceActor, contentId, targetActor, targetToken) {
    const record = runeRegistry.get(contentId);
    const profile = getEtchTargetProfile(contentId);
    if (!record || record.kind !== "rune" || record.level > (getRunesmithCharacterLevel(sourceActor) ?? 0) ||
        !getKnownRunesmithContentIds(sourceActor).has(contentId) || !profile || !validateEtchTargetProfiles(runeRegistry.getAll())) {
        return { ok: false, code: "traceFailed" };
    }
    if (profile.targetKinds.includes("unoccupied-square")) return { ok: false, code: "traceUnsupportedTarget" };

    const available = getApplicationTargets(targetActor, profile, sourceActor, targetToken).targets;
    const actorTarget = available.find((candidate) => candidate.kind === "creature");
    if (actorTarget) return { ok: true, record, automatic: actorTarget, candidates: [] };
    if (available.length === 1) return { ok: true, record, automatic: available[0], candidates: [] };
    if (available.length > 1) return { ok: true, record, automatic: null, candidates: available };
    return { ok: false, code: "noValidApplicationTargets" };
}

function serializeTraceCandidates(candidates) {
    return candidates.map((candidate) => ({
        kind: candidate.kind,
        uuid: candidate.uuid,
        strikeId: candidate.strikeId,
        name: candidate.name,
        img: candidate.img,
    }));
}

function isTraceCandidate(candidate) {
    if (!candidate || !["creature", "item", "strike"].includes(candidate.kind)) return false;
    if (candidate.kind === "strike") {
        return (candidate.uuid === null || (typeof candidate.uuid === "string" && candidate.uuid)) &&
            typeof candidate.strikeId === "string" && candidate.strikeId;
    }
    return typeof candidate.uuid === "string" && candidate.uuid && candidate.strikeId === null;
}

function sameTraceCandidate(left, right) {
    return isTraceCandidate(left) && isTraceCandidate(right) &&
        left.kind === right.kind && left.uuid === right.uuid && left.strikeId === right.strikeId;
}

function getTraceTargetDisplayData(targetActor, targetToken, candidate) {
    const targetAlliance = getAlliance(targetActor);
    return {
        targetAlliance,
        // Never persist an opposition Actor name: target names can be hidden from players.
        targetDisplayName: targetAlliance === "opposition" ? null : targetToken?.name ?? targetActor?.name ?? null,
        targetApplicationDisplayName: typeof candidate?.name === "string" ? candidate.name : null,
    };
}

function getTracedRunePlaceholderFlags(effect) {
    const flags = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
    return flags?.type === TRACED_RUNE_PLACEHOLDER_TYPE ? flags : null;
}

function getTracedRunePlaceholderEffects(actor, sourceActorUuid, applicationId) {
    return [...(actor?.items ?? [])].filter((item) => {
        const flags = getTracedRunePlaceholderFlags(item);
        return item.type === "effect" && flags?.applicationId === applicationId && flags.sourceActorUuid === sourceActorUuid;
    }).sort((left, right) => String(left.id).localeCompare(String(right.id)));
}

function normalizeTracedRuneDescription(description) {
    return {
        value: typeof description?.value === "string" ? description.value : "",
        gm: typeof description?.gm === "string" ? description.gm : "",
    };
}

function normalizeTracedRuneRules(rules) {
    return (Array.isArray(rules) ? rules : []).map((rule) => {
        const plainRule = foundry.utils.deepClone(rule?.toObject?.() ?? rule ?? {});
        delete plainRule._id;
        return plainRule;
    });
}

function getExistingTracedRunePlaceholderIds(targetActor, effectIds, sourceActorUuid, applicationId) {
    const requestedIds = new Set((Array.isArray(effectIds) ? effectIds : []).filter((id) => typeof id === "string" && id));
    if (!requestedIds.size) return [];
    return [...(targetActor?.items ?? [])].filter((item) => {
        if (!requestedIds.has(item.id)) return false;
        const flags = getTracedRunePlaceholderFlags(item);
        return item.type === "effect" && flags?.sourceActorUuid === sourceActorUuid && flags.applicationId === applicationId;
    }).map((item) => item.id);
}

async function deleteTracedRunePlaceholderIds(targetActor, effectIds, sourceActorUuid, applicationId) {
    const currentIds = getExistingTracedRunePlaceholderIds(targetActor, effectIds, sourceActorUuid, applicationId);
    if (!currentIds.length) return true;
    try {
        await removeOchyghollGrantedConditions(targetActor, currentIds);
        await targetActor.deleteEmbeddedDocuments("Item", currentIds);
        return true;
    } catch (error) {
        // A concurrent cleanup can legitimately remove the Effect after the collection refresh.
        if (!getExistingTracedRunePlaceholderIds(targetActor, currentIds, sourceActorUuid, applicationId).length) return true;
        throw error;
    }
}

async function runTracedRunePlaceholderSynchronization(targetActor, applicationId, operation, { waitForPending = false } = {}) {
    const lockKey = `${targetActor.uuid}:${applicationId}`;
    const pending = tracedRunePlaceholderSynchronizations.get(lockKey);
    if (pending) {
        if (!waitForPending) return await pending;
        try {
            await pending;
        } catch {
            // The operation below performs its own state validation after the previous lock releases.
        }
        return await runTracedRunePlaceholderSynchronization(targetActor, applicationId, operation, { waitForPending: true });
    }
    const synchronization = Promise.resolve().then(operation);
    tracedRunePlaceholderSynchronizations.set(lockKey, synchronization);
    try {
        return await synchronization;
    } finally {
        if (tracedRunePlaceholderSynchronizations.get(lockKey) === synchronization) {
            tracedRunePlaceholderSynchronizations.delete(lockKey);
        }
    }
}

export function getTracedRuneCombatTurnKey(combatId, round, sourceCombatantId) {
    if (typeof combatId !== "string" || !combatId || !Number.isInteger(round) ||
        typeof sourceCombatantId !== "string" || !sourceCombatantId) return null;
    return `${combatId}:${round}:${sourceCombatantId}`;
}

function getFirstUnprocessedSourceTurnEndRound(lifecycle, combat, sourceCombatant) {
    const currentRound = Number.isInteger(combat?.round) && combat.round > 0 ? combat.round : null;
    if (!currentRound || !sourceCombatant?.id) return null;
    const currentTurnKey = getTracedRuneCombatTurnKey(lifecycle.combatId, currentRound, sourceCombatant.id);
    if (lifecycle.lastProcessedTurnKey === currentTurnKey) return currentRound + 1;

    const combatants = [...(combat?.turns ?? [])];
    const sourceIndex = combatants.findIndex((combatant) => combatant?.id === sourceCombatant.id);
    const activeCombatant = combat?.combatant ?? combatants[combat?.turn] ?? null;
    const activeIndex = combatants.findIndex((combatant) => combatant?.id === activeCombatant?.id);
    if (sourceIndex < 0 || activeIndex < 0) return null;
    return activeIndex <= sourceIndex ? currentRound : currentRound + 1;
}

function getTracedRunePresentation(application) {
    const rune = runeRegistry.get(application?.contentId);
    if (!rune) return null;
    const diacritic = validAttachedDiacritic(application?.diacritic) ? getDiacriticRecord(application.diacritic.contentId) : null;
    return {
        name: diacritic ? getCompositeRuneName(rune, diacritic) ?? rune.name : rune.name,
        img: getRunesmithApplicationIcon(rune, application?.diacritic, "traced"),
        runeUuid: rune.uuid,
    };
}

function runicTattooSelectorChoices(candidates) {
    return candidates.map((record) => `<label class="olegs-qol-etch__choice"><input type="radio" name="runic-tattoo" value="${escapeHtml(record.contentId)}"><img src="${escapeHtml(record.img)}" alt=""><span><strong>${escapeHtml(record.name)}</strong></span></label>`).join("");
}

export async function openRunicTattooSelector({ actor, replaceId = null, onChanged, onBeforeUpdate } = {}) {
    if (!isRunesmithChangesEnabled() || !isRunesmith(actor) || !canUpdate(actor)) return false;
    const existing = getRunicTattooApplication(actor);
    if ((replaceId && existing?.applicationId !== replaceId) || (!replaceId && existing)) return false;
    const level = getRunesmithCharacterLevel(actor) ?? 0;
    const known = getKnownRunesmithContentIds(actor);
    const candidates = [...RUNIC_TATTOO_CONTENT_IDS]
        .map((contentId) => runeRegistry.get(contentId))
        .filter((record) => record?.kind === "rune" && known.has(record.contentId) && record.level <= level);
    if (!candidates.length) {
        ui.notifications.warn(localize("noRunicTattooCandidates"));
        return false;
    }
    const contentId = await choose(localize(replaceId ? "replaceRunicTattoo" : "runicTattoo"), `<div class="olegs-qol-etch"><h3>${escapeHtml(localize("chooseRunicTattoo"))}</h3><div class="olegs-qol-etch__choices">${runicTattooSelectorChoices(candidates)}</div></div>`, localize(replaceId ? "replace" : "etch"), (root) => root.querySelector('input[name="runic-tattoo"]:checked')?.value ?? null);
    if (!contentId) return false;
    return openRunesmithRuneApplication({ actor, contentId, onChanged, onBeforeUpdate, applicationState: RUNIC_TATTOO_APPLICATION_STATE, replaceId });
}

function getUlgatusEffectState(application) {
    return application?.options?.ulgatusState === "cooldown" ? "cooldown" : "active";
}

function getTracedRuneExpiryDescription(application, sourceActor, existingDescription = null, passiveDescription = null) {
    const lifecycle = application?.lifecycle;
    let expiryText = null;
    if (lifecycle?.mode === "combat" && typeof lifecycle.combatId === "string" &&
        typeof lifecycle.sourceCombatantId === "string" &&
        Number.isInteger(lifecycle.ownerTurnEndsRemaining) && lifecycle.ownerTurnEndsRemaining > 0) {
        const combat = game.combats?.get(lifecycle.combatId);
        const sourceCombatant = combat?.combatants?.get?.(lifecycle.sourceCombatantId) ?? null;
        const rawInitiative = sourceCombatant?.initiative;
        const initiative = Number(rawInitiative);
        if (combat?.started && combat.active !== false && sourceCombatant &&
            rawInitiative !== null && rawInitiative !== undefined && Number.isFinite(initiative)) {
            const firstUnprocessedTurnEndRound = getFirstUnprocessedSourceTurnEndRound(lifecycle, combat, sourceCombatant);
            if (firstUnprocessedTurnEndRound !== null) {
                expiryText = localize("tracedExpiryCombat", {
                    name: escapeHtml(sourceActor?.name ?? ""),
                    round: firstUnprocessedTurnEndRound + lifecycle.ownerTurnEndsRemaining - 1,
                    initiative,
                });
            }
        }
    }
    const expiryBlock = `<p data-olegs-qol-traced-expiry="true"><strong>${expiryText ?? localize("tracedExpiryManual")}</strong></p>`;
    const existingValue = typeof existingDescription?.value === "string"
        ? existingDescription.value
        : "";
    const descriptionWithoutExpiry = existingValue.replace(
        /<p\b[^>]*\bdata-olegs-qol-traced-expiry\s*=\s*(?:"true"|'true'|true)[^>]*>[\s\S]*?<\/p>\s*/gi,
        ""
    );
    const value = `${expiryBlock}${typeof passiveDescription === "string" ? passiveDescription : descriptionWithoutExpiry}`;
    return {
        value,
        gm: typeof existingDescription?.gm === "string" ? existingDescription.gm : "",
    };
}

async function createTracedRunePlaceholderSource({ sourceActorUuid, sourceActor, application, presentation, bearerActor, existingDescription = null }) {
    const carrier = await resolvePassiveRuneCarrier(application, { bearerActor });
    const localizePassive = (key, replacements) => game.i18n.format(`OLEGSQOL.${key}`, replacements);
    const passiveDescription = carrier
        ? getPassiveRuneDescription(application, sourceActor, carrier, localizePassive)
        : null;
    const ulgatusState = application.contentId === "runesmith.rune.ulgatus"
        ? getUlgatusEffectState(application)
        : null;
    const effectName = ulgatusState === "cooldown"
        ? game.i18n.localize("OLEGSQOL.Runesmith.passiveEffects.ulgatusCooldownName")
        : presentation.name;
    return {
        name: effectName,
        type: "effect",
        img: presentation.img,
        system: {
            description: getTracedRuneExpiryDescription(application, sourceActor, existingDescription, passiveDescription),
            rules: carrier ? getPassiveRuneRules(application, sourceActor, carrier) : [],
            slug: null,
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
        flags: {
            [MODULE_ID]: {
                tracedRunePlaceholder: {
                    type: TRACED_RUNE_PLACEHOLDER_TYPE,
                    applicationId: application.applicationId,
                    sourceActorUuid,
                    bearerActorUuid: bearerActor.uuid,
                    runeUuid: presentation.runeUuid,
                    contentId: application.contentId,
                    ...(application.contentId === "runesmith.rune.atryl" ? { atrylReduction: getAtrylResistanceReduction(sourceActor) } : {}),
                    ...(application.contentId === "runesmith.rune.thullax" ? { thullaxReduction: getThullaxResistanceReduction(sourceActor) } : {}),
                    ...(application.contentId === "runesmith.rune.ulgatus" ? {
                        role: ulgatusState === "cooldown" ? ULGATUS_COOLDOWN_EFFECT_ROLE : ULGATUS_ACTIVE_EFFECT_ROLE,
                        ulgatusState,
                    } : {}),
                    ...(carrier?.item ? { itemId: carrier.item.id } : {}),
                    ...(application.contentId === "runesmith.rune.oljinex" && carrier?.item ? { shieldUuid: carrier.item.uuid } : {}),
                    ...(carrier?.strike ? { strikeId: application.strikeId } : {}),
                },
            },
        },
    };
}

async function synchronizeTracedRunePlaceholderEffect({ sourceActor, applicationId, allowRemote = true }) {
    const application = readTraced(sourceActor).find((entry) => entry?.applicationId === applicationId);
    const targetActor = await resolveUuid(application?.bearerActorUuid);
    if (!application || targetActor?.documentName !== "Actor") return false;
    if (allowRemote && !game.user?.isGM) {
        const remote = await executeAuthorityAsGM("synchronizeTracedRunePlaceholder", { sourceActorUuid: sourceActor.uuid, applicationId }, { notify: false });
        return Boolean(remote?.ok);
    }
    return await runTracedRunePlaceholderSynchronization(targetActor, applicationId, async () => {
        try {
            const currentApplication = readTraced(sourceActor).find((entry) => entry?.applicationId === applicationId);
            const presentation = getTracedRunePresentation(currentApplication);
            if (!currentApplication || !presentation) return false;
            const effects = getTracedRunePlaceholderEffects(targetActor, sourceActor.uuid, applicationId);
            const [primary, ...duplicates] = effects;
            await deleteTracedRunePlaceholderIds(targetActor, duplicates.map((effect) => effect.id), sourceActor.uuid, applicationId);
            const currentPrimary = primary && getTracedRunePlaceholderEffects(targetActor, sourceActor.uuid, applicationId)
                .find((effect) => effect.id === primary.id);
            if (currentPrimary) {
                const source = await createTracedRunePlaceholderSource({
                    sourceActorUuid: sourceActor.uuid,
                    sourceActor,
                    application: currentApplication,
                    presentation,
                    bearerActor: targetActor,
                    existingDescription: currentPrimary.system?.description,
                });
                source.img = getSynchronizedRunesmithEffectIcon(currentPrimary.img, source.img);
                const needsUpdate = currentPrimary.name !== source.name || currentPrimary.img !== source.img ||
                    !foundry.utils.equals(
                        normalizeTracedRuneDescription(currentPrimary.system?.description),
                        normalizeTracedRuneDescription(source.system.description)
                    ) ||
                    !foundry.utils.equals(
                        normalizeTracedRuneRules(currentPrimary.system?.rules),
                        normalizeTracedRuneRules(source.system.rules)
                    ) ||
                    currentPrimary.system?.tokenIcon?.show !== true ||
                    !foundry.utils.equals(
                        currentPrimary.flags?.[MODULE_ID]?.tracedRunePlaceholder,
                        source.flags?.[MODULE_ID]?.tracedRunePlaceholder,
                    );
                if (requiresPassiveGrantRecreation(targetActor, currentPrimary, source)) {
                    await targetActor.deleteEmbeddedDocuments("Item", [currentPrimary.id]);
                    const [created] = await targetActor.createEmbeddedDocuments("Item", [source]);
                    if (!created) return false;
                } else if (needsUpdate) await targetActor.updateEmbeddedDocuments("Item", [{
                    _id: currentPrimary.id,
                    name: source.name,
                    img: source.img,
                    "system.description": source.system.description,
                    "system.rules": source.system.rules,
                    "system.slug": null,
                    "system.level": { value: 1 },
                    "system.traits": source.system.traits,
                    "system.duration": source.system.duration,
                    "system.tokenIcon.show": true,
                    "system.unidentified": false,
                    "system.fromSpell": false,
                    "system.badge": null,
                    "system.context": null,
                    [`flags.${MODULE_ID}.tracedRunePlaceholder`]: source.flags[MODULE_ID].tracedRunePlaceholder,
                }]);
            } else {
                const source = await createTracedRunePlaceholderSource({
                    sourceActorUuid: sourceActor.uuid,
                    sourceActor,
                    application: currentApplication,
                    presentation,
                    bearerActor: targetActor,
                });
                const [created] = await targetActor.createEmbeddedDocuments("Item", [source]);
                if (!created) return false;
            }
            const [, ...remainingDuplicates] = getTracedRunePlaceholderEffects(targetActor, sourceActor.uuid, applicationId);
            await deleteTracedRunePlaceholderIds(targetActor, remainingDuplicates.map((effect) => effect.id), sourceActor.uuid, applicationId);
            return true;
        } catch (error) {
            console.error("Oleg's QoL | Failed to synchronize traced rune placeholder Effect.", error);
            return false;
        }
    });
}

async function removeTracedRunePlaceholderEffect({ sourceActorUuid, targetActorUuid, applicationId, allowRemote = true }) {
    const targetActor = await resolveUuid(targetActorUuid);
    if (targetActor?.documentName !== "Actor") return false;
    if (allowRemote && !game.user?.isGM) {
        const remote = await executeAuthorityAsGM("removeTracedRunePlaceholder", { sourceActorUuid, targetActorUuid, applicationId }, { notify: false });
        return Boolean(remote?.ok);
    }
    try {
        return await runTracedRunePlaceholderSynchronization(targetActor, applicationId, async () => {
            const effects = getTracedRunePlaceholderEffects(targetActor, sourceActorUuid, applicationId);
            return await deleteTracedRunePlaceholderIds(targetActor, effects.map((effect) => effect.id), sourceActorUuid, applicationId);
        }, { waitForPending: true });
    } catch (error) {
        console.error("Oleg's QoL | Failed to remove traced rune placeholder Effect.", error);
        return false;
    }
}

async function rollbackTracedApplication(sourceActor, applicationId) {
    const current = readTraced(sourceActor);
    if (!current.some((entry) => entry?.applicationId === applicationId)) return true;
    return restoreTracedApplications(sourceActor, current.filter((entry) => entry?.applicationId !== applicationId));
}

async function restoreTracedApplications(sourceActor, applications) {
    const flags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), traced: applications };
    try {
        await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: "traced", olegsQolOperationId: foundry.utils.randomID() });
        return true;
    } catch (error) {
        console.error("Oleg's QoL | Failed to restore traced rune applications after placeholder Effect failure.", error);
        return false;
    }
}

export async function synchronizeTracedRunePlaceholderAuthority({ sourceActorUuid, applicationId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    const sourceActor = await resolveUuid(sourceActorUuid);
    if (!isRunesmith(sourceActor) || typeof applicationId !== "string" || !applicationId) return { ok: false, code: "traceEffectFailed" };
    return await synchronizeTracedRunePlaceholderEffect({ sourceActor, applicationId, allowRemote: false })
        ? { ok: true }
        : { ok: false, code: "traceEffectFailed" };
}

export async function removeTracedRunePlaceholderAuthority({ sourceActorUuid, targetActorUuid, applicationId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (![sourceActorUuid, targetActorUuid, applicationId].every((value) => typeof value === "string" && value)) return { ok: false, code: "traceEffectFailed" };
    return await removeTracedRunePlaceholderEffect({ sourceActorUuid, targetActorUuid, applicationId, allowRemote: false })
        ? { ok: true }
        : { ok: false, code: "traceEffectFailed" };
}

function isCombatLifecycle(application, combatId = null) {
    const lifecycle = application?.lifecycle;
    return lifecycle?.mode === "combat" && typeof lifecycle.combatId === "string" &&
        (!combatId || lifecycle.combatId === combatId);
}

async function writeTracedApplicationsAuthority(sourceActor, applications) {
    const flags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = {
        ...(isObject(flags.applications) ? flags.applications : {}),
        traced: applications,
    };
    await sourceActor.update({
        [`flags.${MODULE_ID}.runesmith`]: flags,
    }, {
        olegsQolRunesmithApplicationUpdate: "traced-lifecycle",
        olegsQolOperationId: foundry.utils.randomID(),
    });
}

function getRunesmithSources(combatId) {
    return getIndexedRuneSources(combatId ? `traced:${combatId}` : "traced").filter(isRunesmith);
}

async function removeTracedPlaceholderIds(targetActor, sourceActorUuid, applicationId, effectIds) {
    if (!targetActor || typeof sourceActorUuid !== "string" || !sourceActorUuid ||
        typeof applicationId !== "string" || !applicationId) return true;
    return await runTracedRunePlaceholderSynchronization(targetActor, applicationId, async () =>
        await deleteTracedRunePlaceholderIds(targetActor, effectIds, sourceActorUuid, applicationId),
    { waitForPending: true });
}

export async function reconcileTracedRunesmithPlaceholdersAuthority({ combatId = null } = {}) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (combatId !== null && (typeof combatId !== "string" || !combatId)) {
        return { ok: false, code: "invalid-combat" };
    }
    try {
        const expected = new Map();
        for (const sourceActor of getRunesmithSources(combatId)) {
            for (const application of readTraced(sourceActor)) {
                if (!validApplication(application) || !isCombatLifecycle(application, combatId)) continue;
                expected.set(`${sourceActor.uuid}:${application.applicationId}`, {
                    sourceActor,
                    application,
                });
            }
        }

        for (const { sourceActor, application } of expected.values()) {
            await synchronizeTracedRunePlaceholderEffect({
                sourceActor,
                applicationId: application.applicationId,
                allowRemote: false,
            });
        }

        const effectsByActor = new Map();
        for (const effect of getIndexedRuneEffects("tracedRunePlaceholder")) {
            const actor = effect.actor;
            if (actor?.isToken || !actor?.items?.has(effect.id)) continue;
            const effects = effectsByActor.get(actor) ?? [];
            effects.push(effect);
            effectsByActor.set(actor, effects);
        }
        const resolvedSources = new Map();
        for (const [actor, effects] of effectsByActor) {
            const removals = new Map();
            for (const effect of effects) {
                const flags = getTracedRunePlaceholderFlags(effect);
                if (!flags) continue;
                const entry = expected.get(`${flags.sourceActorUuid}:${flags.applicationId}`);
                if (!entry) {
                    if (!resolvedSources.has(flags.sourceActorUuid)) resolvedSources.set(flags.sourceActorUuid, resolveUuid(flags.sourceActorUuid));
                    const sourceActor = await resolvedSources.get(flags.sourceActorUuid);
                    const sourceApplication = sourceActor?.documentName === "Actor"
                        ? readTraced(sourceActor).find((application) => application?.applicationId === flags.applicationId)
                        : null;
                    if (!sourceApplication || (combatId && isCombatLifecycle(sourceApplication) && sourceApplication.lifecycle.combatId === combatId)) {
                        const key = `${flags.sourceActorUuid}:${flags.applicationId}`;
                        const removal = removals.get(key) ?? { sourceActorUuid: flags.sourceActorUuid, applicationId: flags.applicationId, effectIds: [] };
                        removal.effectIds.push(effect.id);
                        removals.set(key, removal);
                    }
                    continue;
                }
                if (entry.application.bearerActorUuid !== actor.uuid) {
                    const key = `${flags.sourceActorUuid}:${flags.applicationId}`;
                    const removal = removals.get(key) ?? { sourceActorUuid: flags.sourceActorUuid, applicationId: flags.applicationId, effectIds: [] };
                    removal.effectIds.push(effect.id);
                    removals.set(key, removal);
                }
            }
            for (const removal of removals.values()) {
                await removeTracedPlaceholderIds(actor, removal.sourceActorUuid, removal.applicationId, removal.effectIds);
            }
        }
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Failed to reconcile traced rune placeholder Effects.", error);
        return { ok: false, code: "traceEffectFailed" };
    }
}

export async function processTracedRunesmithCombatTurnAuthority({ combatId, sourceCombatantId, turnKey }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (![combatId, sourceCombatantId, turnKey].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-combat-turn" };
    }
    try {
        for (const sourceActor of getRunesmithSources(combatId)) {
            const current = readTraced(sourceActor);
            const expired = [];
            let changed = false;
            const next = current.flatMap((application) => {
                const lifecycle = application?.lifecycle;
                if (!isCombatLifecycle(application, combatId) || lifecycle.sourceCombatantId !== sourceCombatantId || lifecycle.lastProcessedTurnKey === turnKey) {
                    return [application];
                }
                const remaining = Math.max(0, Number(lifecycle.ownerTurnEndsRemaining) - 1);
                changed = true;
                if (remaining === 0) {
                    expired.push(application);
                    return [];
                }
                return [{
                    ...application,
                    lifecycle: { ...lifecycle, ownerTurnEndsRemaining: remaining, lastProcessedTurnKey: turnKey },
                }];
            });
            if (!changed) continue;
            await writeTracedApplicationsAuthority(sourceActor, next);
            for (const application of expired) {
                if (isXinsalaApplication(application)) await cleanupXinsalaApplication({ sourceActor, application });
                else await removeTracedRunePlaceholderEffect({
                    sourceActorUuid: sourceActor.uuid,
                    targetActorUuid: application.bearerActorUuid,
                    applicationId: application.applicationId,
                    allowRemote: false,
                });
            }
        }
        return await reconcileTracedRunesmithPlaceholdersAuthority({ combatId });
    } catch (error) {
        console.error("Oleg's QoL | Failed to process traced rune combat expiry.", error);
        return { ok: false, code: "traceEffectFailed" };
    }
}

function validCombatApplicationIds(applicationIds) {
    return Array.isArray(applicationIds) && applicationIds.length > 0 &&
        applicationIds.every((applicationId) => typeof applicationId === "string" && applicationId) &&
        new Set(applicationIds).size === applicationIds.length;
}

async function getCombatLifecycleSource(sourceActorUuid, combatId, applicationIds) {
    if (![sourceActorUuid, combatId].every((value) => typeof value === "string" && value) || !validCombatApplicationIds(applicationIds)) return null;
    const sourceActor = await resolveUuid(sourceActorUuid);
    if (!isRunesmith(sourceActor)) return null;
    const applications = readTraced(sourceActor);
    const selected = applications.filter((application) => applicationIds.includes(application?.applicationId));
    if (selected.length !== applicationIds.length || selected.some((application) => !isCombatLifecycle(application, combatId))) return null;
    return { sourceActor, applications, selected };
}

export async function clearTracedRunesmithCombatAuthority({ sourceActorUuid, combatId, applicationIds }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    const context = await getCombatLifecycleSource(sourceActorUuid, combatId, applicationIds);
    if (!context) return { ok: false, code: "invalid-traced-cleanup" };
    try {
        await writeTracedApplicationsAuthority(context.sourceActor, context.applications.filter((application) => !applicationIds.includes(application?.applicationId)));
        for (const application of context.selected) {
            if (isXinsalaApplication(application)) await cleanupXinsalaApplication({ sourceActor: context.sourceActor, application });
            else await removeTracedRunePlaceholderEffect({
                sourceActorUuid,
                targetActorUuid: application.bearerActorUuid,
                applicationId: application.applicationId,
                allowRemote: false,
            });
        }
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Failed to clear traced runes after combat.", error);
        return { ok: false, code: "traceEffectFailed" };
    }
}

export async function keepTracedRunesmithCombatAuthority({ sourceActorUuid, combatId, applicationIds }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    const context = await getCombatLifecycleSource(sourceActorUuid, combatId, applicationIds);
    if (!context) return { ok: false, code: "invalid-traced-cleanup" };
    try {
        const selectedIds = new Set(applicationIds);
        await writeTracedApplicationsAuthority(context.sourceActor, context.applications.map((application) => {
            if (!selectedIds.has(application?.applicationId)) return application;
            const { lifecycle, ...manualApplication } = application;
            return manualApplication;
        }));
        for (const application of context.selected) {
            await synchronizeTracedRunePlaceholderEffect({
                sourceActor: context.sourceActor,
                applicationId: application.applicationId,
                allowRemote: false,
            });
        }
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Failed to keep traced runes after combat.", error);
        return { ok: false, code: "traceEffectFailed" };
    }
}

async function saveTracedRuneApplication({ sourceActor, contentId, targetActor, targetToken, candidate, onChanged, onBeforeUpdate, passiveOptions = {}, saveOptions = {} }) {
    if (!isTraceCandidate(candidate) || !targetActor?.uuid || !targetToken?.uuid) return false;
    const consumesPerTraceOverride = hasRunesmithPerTraceOverride(sourceActor, contentId);
    const applicationId = foundry.utils.randomID();
    const targetDisplay = getTraceTargetDisplayData(targetActor, targetToken, candidate);
    const saved = await saveApplication(
        sourceActor,
        {
            applicationId,
            contentId,
            bearerActorUuid: targetActor.uuid,
            bearerTokenUuid: targetToken.uuid,
            targetKind: candidate.kind,
            targetUuid: candidate.uuid,
            strikeId: candidate.strikeId,
            ...targetDisplay,
            options: passiveOptions,
        },
        null,
        onBeforeUpdate,
        "traced",
        saveOptions
    );
    if (saved === true || saved?.ok) {
        const synchronized = await synchronizeTracedRunePlaceholderEffect({ sourceActor, applicationId });
        if (!synchronized) {
            const rolledBack = await rollbackTracedApplication(sourceActor, applicationId);
            if (saveOptions.returnResult) return { ok: false, code: rolledBack ? "traceEffectFailed" : "traceEffectRollbackFailed" };
            if (saveOptions.notify !== false) ui.notifications.error(localize(rolledBack ? "traceEffectFailed" : "traceEffectRollbackFailed"));
            return false;
        }
        if (consumesPerTraceOverride && !await consumeRunesmithPerTraceOverride(sourceActor, contentId)) {
            console.error("Oleg's QoL | Failed to consume Per- Trace permission after a successful Trace.", { sourceActorUuid: sourceActor.uuid, contentId, applicationId });
        }
        playRunesmithTokenVfx(targetActor, "assets/vfx/runesmith/trace-dark-purple.webm");
        await onChanged?.(sourceActor);
    }
    return saved;
}

function validateTraceRange(sourceActor, contentId, targetToken) {
    const distance = measureTraceDistance(sourceActor, targetToken);
    if (Number.isFinite(distance) && distance > getRunesmithTraceRange(sourceActor, targetToken?.actor ?? null) && !hasRunesmithPerTraceOverride(sourceActor, contentId)) {
        return { ok: false, code: "traceOutOfRange" };
    }
    return { ok: true };
}

function notifyTraceFailure(result) {
    if (result?.message) {
        ui.notifications.error(result.message);
        return;
    }
    const code = typeof result === "string" ? result : result?.code;
    const key = {
        alliedCreatureForbidden: "cannotEtchAlliedCreature",
        noPermission: "error.noPermission",
        oppositionTargetRequired: "oppositionTargetRequired",
        traceEffectFailed: "traceEffectFailed",
        traceEffectRollbackFailed: "traceEffectRollbackFailed",
    }[code] ?? (["traceTargetRequired", "traceOutOfRange", "traceUnsupportedTarget", "noValidApplicationTargets", "traceFailed"].includes(code)
        ? code
        : "traceFailed");
    ui.notifications.error(localize(key));
}

function openTraceTargetChoice(record, candidates, onSelect, onClose, { sourceActor = null, bearerActor = null } = {}) {
    const Dialog = getDialog();
    if (!Dialog) {
        ui.notifications.error(game.i18n.localize("OLEGSQOL.common.dialogUnavailable"));
        return false;
    }
    const contentId = record?.contentId;
    const configurePassive = PASSIVE_CONFIGURATION_IDS.has(contentId);
    if (!configurePassive) {
        let dialog;
        let closed = false;
        const finish = () => {
            if (closed) return;
            closed = true;
            onClose?.();
        };
        const content = `<div class="olegs-qol-etch"><p><strong>${escapeHtml(record.name)}</strong></p><p>${escapeHtml(localize("chooseApplicationTarget"))}</p><div class="olegs-qol-etch__choices">${candidates.map((candidate, index) => `<label class="olegs-qol-etch__choice"><input type="radio" name="trace-target" value="${index}"><img src="${escapeHtml(candidate.img)}" alt=""><span><strong>${escapeHtml(candidate.name)}</strong><small>${escapeHtml(candidate.kind === "strike" ? localize("unarmedAttack") : localize("item"))}</small></span></label>`).join("")}</div></div>`;
        dialog = new Dialog({
            title: localize("trace"),
            content,
            buttons: { cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel") } },
            close: finish,
            render: (html) => {
                const root = getApplicationElement(html);
                root?.querySelectorAll?.('input[name="trace-target"]').forEach((input) => input.addEventListener("change", async () => {
                    const candidate = candidates[Number(input.value)];
                    if (!candidate) return;
                    root.querySelectorAll('input[name="trace-target"]').forEach((entry) => { entry.disabled = true; });
                    const saved = await onSelect(candidate);
                    if (saved) await dialog.close();
                    else root.querySelectorAll('input[name="trace-target"]').forEach((entry) => { entry.disabled = false; });
                }));
            },
        });
        dialog.render(true);
        return true;
    }
    let passiveOptions = {};
    let selectedCandidate = candidates.length === 1 ? candidates[0] : null;
    let dialog;
    let closed = false;
    const finish = () => {
        if (closed) return;
        closed = true;
        onClose?.();
    };
    const render = (root) => {
        const complete = !configurePassive || isPassiveConfigurationComplete(contentId, passiveOptions, bearerActor);
        root.innerHTML = `<div class="olegs-qol-etch"><p><strong>${escapeHtml(record.name)}</strong></p><p>${escapeHtml(localize("chooseApplicationTarget"))}</p><div class="olegs-qol-etch__choices">${candidates.map((candidate, index) => `<label class="olegs-qol-etch__choice"><input type="radio" name="trace-target" value="${index}" ${selectedCandidate === candidate ? "checked" : ""}><img src="${escapeHtml(candidate.img)}" alt=""><span><strong>${escapeHtml(candidate.name)}</strong><small>${escapeHtml(candidate.kind === "strike" ? localize("unarmedAttack") : localize("item"))}</small></span></label>`).join("")}</div>${configurePassive && (contentId !== "runesmith.rune.kojastri" || selectedCandidate) ? passiveConfigurationHtml(contentId, sourceActor, bearerActor, passiveOptions) : ""}<button type="button" class="olegs-qol-etch__submit" data-olegs-qol-trace-save ${selectedCandidate && complete ? "" : "disabled"}>${escapeHtml(localize("trace"))}</button></div>`;
        root.querySelectorAll('input[name="trace-target"]').forEach((input) => input.addEventListener("change", () => {
            selectedCandidate = candidates[Number(input.value)] ?? null;
            if (contentId === "runesmith.rune.kojastri") { render(root); return; }
            const save = root.querySelector("[data-olegs-qol-trace-save]");
            if (save) save.disabled = !selectedCandidate || !isPassiveConfigurationComplete(contentId, passiveOptions, bearerActor);
        }));
        const refreshSubmitState = () => {
            const save = root.querySelector("[data-olegs-qol-trace-save]");
            if (save) save.disabled = !selectedCandidate || !isPassiveConfigurationComplete(contentId, passiveOptions, bearerActor);
        };
        root.querySelector("[data-olegs-qol-tilus-language]")?.addEventListener("change", (event) => { const current = getPassiveConfiguration(contentId, passiveOptions, bearerActor) ?? {}; passiveOptions = { passive: { ...current, languageSlug: event.currentTarget.value, loreTargets: normalizeLoreTargets(current.loreTargets, bearerActor) } }; refreshSubmitState(); });
        root.querySelector("[data-olegs-qol-kojastri-energy]")?.addEventListener("change", (event) => { passiveOptions = { passive: { energyType: event.currentTarget.value } }; refreshSubmitState(); });
        root.querySelectorAll("[data-olegs-qol-passive-lore]").forEach((input) => input.addEventListener("change", () => { const current = getPassiveConfiguration(contentId, passiveOptions, bearerActor) ?? {}; const selected = new Set([...root.querySelectorAll("[data-olegs-qol-passive-lore]:checked")].map((entry) => entry.value)); const existing = getLoreStatistics(bearerActor).filter((entry) => selected.has(entry.itemId)).map((entry) => ({ type: "existing", itemId: entry.itemId, slug: entry.slug })); passiveOptions = { passive: { ...current, loreTargets: normalizeLoreTargets([...existing, ...current.loreTargets.filter((target) => target.type === "named")], bearerActor) } }; refreshSubmitState(); }));
        root.querySelector("[data-olegs-qol-add-passive-lore]")?.addEventListener("click", () => { const input = root.querySelector("[data-olegs-qol-passive-lore-name]"); const current = getPassiveConfiguration(contentId, passiveOptions, bearerActor) ?? {}; const addition = addManualLoreTarget(current.loreTargets, input?.value, bearerActor); if (!addition.accepted) return; passiveOptions = { passive: { ...current, loreTargets: addition.loreTargets } }; render(root); });
        root.querySelectorAll("[data-olegs-qol-remove-passive-lore]").forEach((button) => button.addEventListener("click", () => { const current = getPassiveConfiguration(contentId, passiveOptions, bearerActor) ?? {}; const named = current.loreTargets.filter((target) => target.type === "named"); const index = Number(button.dataset.olegsQolRemovePassiveLore); const removed = named[index]; passiveOptions = { passive: { ...current, loreTargets: current.loreTargets.filter((target) => target !== removed) } }; render(root); }));
        root.querySelector("[data-olegs-qol-trace-save]")?.addEventListener("click", async () => {
            if (!selectedCandidate) return;
            root.querySelectorAll("input, button").forEach((entry) => { entry.disabled = true; });
            const saved = await onSelect(selectedCandidate, passiveOptions);
            if (saved) await dialog.close();
            else { render(root); }
        });
        fitRunesmithApplicationDialog(dialog, root);
    };
    dialog = new Dialog({
        title: localize("trace"),
        content: '<div class="olegs-qol-etch-root"></div>',
        buttons: { cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel") } },
        close: finish,
        render: (html) => {
            const root = getApplicationElement(html);
            const target = root?.matches(".olegs-qol-etch-root") ? root : root?.querySelector(".olegs-qol-etch-root");
            if (target) render(target);
        },
    });
    dialog.render(true);
    return true;
}

/** Recreates a consumed application through the normal Traced save path, without a dialog. */
export async function retraceRunesmithApplicationAuthority({ sourceActor, application }) {
    if (!isRunesmithChangesEnabled() || !isRunesmith(sourceActor) || !canUpdate(sourceActor) || !validApplication(application)) {
        return { ok: false, code: "traceFailed" };
    }
    if (application.targetKind === "custom" || typeof application.bearerActorUuid !== "string") {
        return { ok: false, code: "traceUnsupportedTarget" };
    }
    const targetActor = await resolveUuid(application.bearerActorUuid);
    const targetTokenDocument = typeof application.bearerTokenUuid === "string"
        ? await resolveUuid(application.bearerTokenUuid)
        // Etched applications have no token UUID. Only use an unambiguous active bearer token,
        // so the normal Traced save path still owns validation and persistence.
        : (() => {
            const activeTokens = (targetActor?.getActiveTokens?.(false, true) ?? targetActor?.getActiveTokens?.())
                .map((token) => token?.document ?? token)
                .filter((token) => token?.documentName === "Token" && token?.actor?.uuid === targetActor?.uuid);
            return activeTokens.length === 1 ? activeTokens[0] : null;
        })();
    const targetToken = targetTokenDocument?.documentName === "Token"
        ? targetTokenDocument
        : targetTokenDocument?.document ?? null;
    if (targetActor?.documentName !== "Actor" || targetToken?.actor?.uuid !== targetActor.uuid) {
        return { ok: false, code: "traceFailed" };
    }
    const profile = getEtchTargetProfile(application.contentId);
    if (!profile || !validateEtchTargetProfiles(runeRegistry.getAll())) return { ok: false, code: "traceFailed" };
    const candidate = getApplicationTargets(targetActor, profile, sourceActor, targetToken).targets.find((entry) =>
        entry.kind === application.targetKind && entry.uuid === application.targetUuid && entry.strikeId === application.strikeId
    );
    if (!candidate) return { ok: false, code: "traceUnsupportedTarget" };
    const saved = await saveTracedRuneApplication({
        sourceActor,
        contentId: application.contentId,
        targetActor,
        targetToken,
        candidate,
        passiveOptions: foundry.utils.deepClone(application.options ?? {}),
        saveOptions: { notify: false, returnResult: true, allowedTargetTokenUuid: targetToken.uuid },
    });
    return saved?.ok ? { ok: true } : { ok: false, code: saved?.code ?? "traceFailed" };
}

/**
 * Presentation-neutral snapshot of the optional configuration attached to a
 * rune application. The application flags remain the source of truth.
 */
export async function getRunicApplicationConfigurationState(application) {
    const contentId = typeof application?.contentId === "string"
        ? application.contentId
        : null;
    const required = PASSIVE_CONFIGURATION_IDS.has(contentId);
    if (!required) return { required: false, complete: true, value: null };

    const bearerActor = typeof application?.bearerActorUuid === "string"
        ? await resolveUuid(application.bearerActorUuid)
        : null;
    const actor = bearerActor?.documentName === "Actor" ? bearerActor : null;
    const value = getPassiveConfiguration(contentId, application?.options, actor);
    return {
        required: true,
        complete: isPassiveConfigurationComplete(contentId, application?.options, actor),
        value: value ? foundry.utils.deepClone(value) : null,
    };
}

async function resolveTraceAuthorityContext({ sourceActorUuid, targetActorUuid, targetTokenUuid, contentId }) {
    if (![sourceActorUuid, targetActorUuid, targetTokenUuid, contentId].every((value) => typeof value === "string" && value)) return null;
    const sourceActor = await resolveUuid(sourceActorUuid);
    const resolvedTarget = await resolveUuid(targetTokenUuid);
    const targetToken = resolvedTarget?.documentName === "Token" ? resolvedTarget : resolvedTarget?.document ?? null;
    const targetActor = targetToken?.actor ?? null;
    if (!isRunesmith(sourceActor) || !canUpdate(sourceActor) || targetActor?.uuid !== targetActorUuid) return null;
    return { sourceActor, targetActor, targetToken, contentId };
}

export async function prepareTracedRuneAuthority(payload) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    const context = await resolveTraceAuthorityContext(payload);
    if (!context) return { ok: false, code: "traceFailed" };
    const range = validateTraceRange(context.sourceActor, context.contentId, context.targetToken);
    if (!range.ok) return range;
    const plan = getTracePlan(context.sourceActor, context.contentId, context.targetActor, context.targetToken);
    if (!plan.ok) return { ok: false, code: plan.code };
    if (!plan.automatic || PASSIVE_CONFIGURATION_IDS.has(context.contentId)) return { ok: true, applied: false, candidates: serializeTraceCandidates(plan.automatic ? [plan.automatic] : plan.candidates) };
    const saved = await saveTracedRuneApplication({
        ...context,
        candidate: plan.automatic,
        saveOptions: { notify: false, returnResult: true, allowedTargetTokenUuid: context.targetToken.uuid },
    });
    return saved?.ok ? { ok: true, applied: true } : { ok: false, code: saved?.code ?? "traceFailed" };
}

export async function applyTracedRuneAuthority({ candidate, passiveOptions = {}, ...payload }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    const context = await resolveTraceAuthorityContext(payload);
    if (!context || !isTraceCandidate(candidate)) return { ok: false, code: "traceFailed" };
    const range = validateTraceRange(context.sourceActor, context.contentId, context.targetToken);
    if (!range.ok) return range;
    const plan = getTracePlan(context.sourceActor, context.contentId, context.targetActor, context.targetToken);
    if (!plan.ok) return { ok: false, code: plan.code ?? "traceFailed" };
    const candidates = plan.automatic ? [plan.automatic] : plan.candidates;
    if (!candidates.some((entry) => sameTraceCandidate(entry, candidate))) {
        return { ok: false, code: plan.code ?? "traceFailed" };
    }
    const selected = candidates.find((entry) => sameTraceCandidate(entry, candidate));
    const saved = await saveTracedRuneApplication({
        ...context,
        candidate: selected,
        passiveOptions,
        saveOptions: { notify: false, returnResult: true, allowedTargetTokenUuid: context.targetToken.uuid },
    });
    return saved?.ok ? { ok: true, applied: true } : { ok: false, code: saved?.code ?? "traceFailed" };
}

export async function openTraceRunesmithRune({ actor, contentId, onChanged, onBeforeUpdate }) {
    if (!isRunesmithChangesEnabled()) return false;
    const record = runeRegistry.get(contentId);
    if (!isRunesmith(actor) || !canUpdate(actor) || record?.kind !== "rune" ||
        record.level > (getRunesmithCharacterLevel(actor) ?? 0) || !getKnownRunesmithContentIds(actor).has(contentId)) {
        notifyTraceFailure("traceFailed");
        return;
    }
    if (contentId === XINSALA_CONTENT_ID) return openXinsalaRuneApplication({ actor, applicationState: "traced", onChanged, onBeforeUpdate });
    const selectedTarget = getSelectedTraceTarget();
    if (!selectedTarget.ok) {
        notifyTraceFailure(selectedTarget.code);
        return;
    }

    const { targetActor, targetToken } = selectedTarget;
    const range = validateTraceRange(actor, contentId, targetToken);
    if (!range.ok) { notifyTraceFailure(range); return; }
    const operationKey = `${actor.uuid}:${contentId}:${targetToken.uuid}`;
    if (activeTraceOperations.has(operationKey)) return;
    activeTraceOperations.add(operationKey);
    let selectionOpen = false;
    try {
    const remote = !game.user?.isGM && !targetActor.isOwner;
    if (!remote) {
        const plan = getTracePlan(actor, contentId, targetActor, targetToken);
        if (!plan.ok) {
            notifyTraceFailure(plan.code);
            return;
        }
        if (plan.automatic && !PASSIVE_CONFIGURATION_IDS.has(contentId)) {
            const saved = await saveTracedRuneApplication({
                sourceActor: actor,
                contentId,
                targetActor,
                targetToken,
                candidate: plan.automatic,
                onChanged,
                onBeforeUpdate,
                saveOptions: { notify: false, returnResult: true },
            });
            if (!saved?.ok) notifyTraceFailure(saved);
            return;
        }
        selectionOpen = openTraceTargetChoice(plan.record, plan.automatic ? [plan.automatic] : plan.candidates, async (candidate, passiveOptions) => {
            const saved = await saveTracedRuneApplication({
                sourceActor: actor,
                contentId,
                targetActor,
                targetToken,
                candidate,
                passiveOptions,
                onChanged,
                onBeforeUpdate,
                saveOptions: { notify: false, returnResult: true },
            });
            if (!saved?.ok) notifyTraceFailure(saved);
            return saved?.ok === true;
        }, () => activeTraceOperations.delete(operationKey), { sourceActor: actor, bearerActor: targetActor });
        return;
    }

    const payload = { sourceActorUuid: actor.uuid, targetActorUuid: targetActor.uuid, targetTokenUuid: targetToken.uuid, contentId };
    const prepared = await executeAuthorityAsGM("prepareTracedRune", payload, { notify: false });
    if (!prepared?.ok) {
        notifyTraceFailure(prepared);
        return;
    }
    if (prepared.applied) {
        await onChanged?.(actor);
        return;
    }
    const candidates = Array.isArray(prepared.candidates) ? prepared.candidates.filter(isTraceCandidate) : [];
    if (!candidates.length) {
        notifyTraceFailure("noValidApplicationTargets");
        return;
    }
    selectionOpen = openTraceTargetChoice(record, candidates, async (candidate, passiveOptions) => {
        const applied = await executeAuthorityAsGM("applyTracedRune", { ...payload, candidate, passiveOptions }, { notify: false });
        if (!applied?.ok) {
            notifyTraceFailure(applied);
            return false;
        }
        await onChanged?.(actor);
        return true;
    }, () => activeTraceOperations.delete(operationKey), { sourceActor: actor, bearerActor: targetActor });
    } finally {
        if (!selectionOpen) activeTraceOperations.delete(operationKey);
    }
}

export async function configureEtchedRunesmithApplication({ actor, applicationId, onChanged, onBeforeUpdate, applicationState = "etched" }) {
    if (!isRunesmithChangesEnabled()) return false;
    if (!isRunesmith(actor) || !canUpdate(actor) || isRunesmithInActiveCombat(actor)) {
        ui.notifications.error(localize(isRunesmithInActiveCombat(actor) ? "combatUnavailable" : "error.noPermission"));
        return;
    }
    const application = readApplications(actor, applicationState).find((entry) => entry?.applicationId === applicationId);
    if (!validApplication(application) || application?.dormant === true || !PASSIVE_CONFIGURATION_IDS.has(application.contentId)) {
        ui.notifications.error(localize("error.createFailed"));
        return;
    }
    const record = runeRegistry.get(application.contentId);
    if (!record) {
        ui.notifications.error(localize("error.createFailed"));
        return;
    }
    const bearer = application.targetKind === "custom" ? null : await resolveUuid(application.bearerActorUuid);
    if (application.targetKind !== "custom" && bearer?.documentName !== "Actor") {
        ui.notifications.error(localize("error.createFailed"));
        return;
    }
    const Dialog = getDialog();
    if (!Dialog) {
        ui.notifications.error(game.i18n.localize("OLEGSQOL.common.dialogUnavailable"));
        return;
    }
    let passiveOptions = isObject(application.options) ? foundry.utils.deepClone(application.options) : {};
    let dialog;
    const render = (root) => {
        const complete = isPassiveConfigurationComplete(application.contentId, passiveOptions, bearer);
        root.innerHTML = `<div class="olegs-qol-etch"><p><strong>${escapeHtml(record.name)}</strong></p>${passiveConfigurationHtml(application.contentId, actor, bearer, passiveOptions)}<button type="button" class="olegs-qol-etch__submit" data-olegs-qol-etch-configure ${complete ? "" : "disabled"}>${escapeHtml(localize("configure"))}</button></div>`;
        const refreshSubmitState = () => {
            const save = root.querySelector("[data-olegs-qol-etch-configure]");
            if (save) save.disabled = !isPassiveConfigurationComplete(application.contentId, passiveOptions, bearer);
        };
        root.querySelector("[data-olegs-qol-tilus-language]")?.addEventListener("change", (event) => {
            const current = getPassiveConfiguration(application.contentId, passiveOptions, bearer) ?? {};
            passiveOptions = { passive: { ...current, languageSlug: event.currentTarget.value, loreTargets: normalizeLoreTargets(current.loreTargets, bearer) } };
            refreshSubmitState();
        });
        root.querySelector("[data-olegs-qol-kojastri-energy]")?.addEventListener("change", (event) => {
            passiveOptions = { passive: { energyType: event.currentTarget.value } };
            refreshSubmitState();
        });
        root.querySelectorAll("[data-olegs-qol-passive-lore]").forEach((input) => input.addEventListener("change", () => {
            const current = getPassiveConfiguration(application.contentId, passiveOptions, bearer) ?? {};
            const selected = new Set([...root.querySelectorAll("[data-olegs-qol-passive-lore]:checked")].map((entry) => entry.value));
            const existing = getLoreStatistics(bearer).filter((entry) => selected.has(entry.itemId)).map((entry) => ({ type: "existing", itemId: entry.itemId, slug: entry.slug }));
            passiveOptions = { passive: { ...current, loreTargets: normalizeLoreTargets([...existing, ...current.loreTargets.filter((target) => target.type === "named")], bearer) } };
            refreshSubmitState();
        }));
        root.querySelector("[data-olegs-qol-add-passive-lore]")?.addEventListener("click", () => {
            const input = root.querySelector("[data-olegs-qol-passive-lore-name]");
            const current = getPassiveConfiguration(application.contentId, passiveOptions, bearer) ?? {};
            const addition = addManualLoreTarget(current.loreTargets, input?.value, bearer);
            if (!addition.accepted) return;
            passiveOptions = { passive: { ...current, loreTargets: addition.loreTargets } };
            if (input) input.value = "";
            if (addition.added) render(root);
            else input?.focus();
        });
        root.querySelectorAll("[data-olegs-qol-remove-passive-lore]").forEach((button) => button.addEventListener("click", () => {
            const current = getPassiveConfiguration(application.contentId, passiveOptions, bearer) ?? {};
            const named = current.loreTargets.filter((target) => target.type === "named");
            const removed = named[Number(button.dataset.olegsQolRemovePassiveLore)];
            passiveOptions = { passive: { ...current, loreTargets: current.loreTargets.filter((target) => target !== removed) } };
            render(root);
        }));
        root.querySelector("[data-olegs-qol-etch-configure]")?.addEventListener("click", async () => {
            const normalizedOptions = normalizePassiveConfiguration(application.contentId, passiveOptions, actor, bearer);
            if (!normalizedOptions) {
                ui.notifications.error(localize("configurationRequired"));
                return;
            }
            const current = readApplications(actor, applicationState);
            const index = current.findIndex((entry) => entry?.applicationId === applicationId);
            if (index < 0) {
                ui.notifications.error(localize("error.createFailed"));
                return;
            }
            const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
            flags.applications = {
                ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}),
                [applicationState]: current.map((entry, entryIndex) => entryIndex === index ? { ...entry, options: normalizedOptions } : entry),
            };
            try {
                const operationId = foundry.utils.randomID();
                await onBeforeUpdate?.(actor, operationId);
                await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: applicationState, olegsQolOperationId: operationId });
                await onChanged?.(actor);
                await dialog.close();
            } catch (error) {
                console.error("Oleg's QoL | Failed to configure etched rune.", error);
                ui.notifications.error(localize("error.createFailed"));
            }
        });
    };
    dialog = new Dialog({ title: localize("configureEtchedRune"), content: '<div class="olegs-qol-etch-root"></div>', buttons: { cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel") } }, render: (html) => { const root = getApplicationElement(html); render(root?.matches(".olegs-qol-etch-root") ? root : root?.querySelector(".olegs-qol-etch-root")); } });
    dialog.render(true);
}

function getSafeRunicTargetLabel(kind, ownerActor, ownerName, targetName) {
    const owner = ownerActor?.name ?? ownerName ?? localize("missingTarget");
    if (kind === "creature") {
        return getAlliance(ownerActor) === "opposition"
            ? localize("tracedBodyEnemy")
            : localize("tracedBodyNamed", { name: owner });
    }
    return getAlliance(ownerActor) === "opposition"
        ? localize("tracedTargetEnemy", { target: targetName })
        : localize("tracedTargetNamed", { target: targetName, name: owner });
}

async function getTracedItemTargetLabel(application, bearerActor, resolve = resolveUuid) {
    const targetDocument = await resolve(application.targetUuid);
    const ownerActor = targetDocument?.actor ?? bearerActor;
    const targetName = targetDocument?.name ??
        (application.targetKind === "strike"
            ? getPreparedUnarmedStrikes(bearerActor).find((strike) => strike.id === application.strikeId && strike.itemUuid === application.targetUuid)?.name
            : null) ??
        application.targetApplicationDisplayName ??
        localize("missingTarget");
    const labelOwner = getAlliance(ownerActor) ? ownerActor : { alliance: application.targetAlliance };
    return getSafeRunicTargetLabel(
        application.targetKind,
        labelOwner,
        ownerActor?.name ?? application.targetDisplayName,
        targetName
    );
}

function stringOrNull(value) {
    return typeof value === "string" && value ? value : null;
}

function getRunicDocumentData(record, document = null) {
    return {
        contentId: stringOrNull(record?.contentId),
        uuid: stringOrNull(record?.uuid),
        virtual: record?.virtual === true,
        slug: stringOrNull(document?.slug ?? document?.system?.slug),
        name: stringOrNull(document?.name) ?? stringOrNull(record?.name),
        img: stringOrNull(document?.img) ?? stringOrNull(record?.img),
    };
}

function createUnknownRunicTarget() {
    return {
        kind: "unknown",
        actorUuid: null,
        itemUuid: null,
        unarmedStrikeId: null,
        customId: null,
        label: null,
    };
}

function getNormalizedTracedLifecycle(application) {
    if (application?.lifecycle?.mode !== "combat") {
        return { mode: "manual", combatId: null, sourceCombatantId: null, ownerTurnEndsRemaining: null };
    }
    return {
        mode: "combat",
        combatId: stringOrNull(application.lifecycle.combatId),
        sourceCombatantId: stringOrNull(application.lifecycle.sourceCombatantId),
        ownerTurnEndsRemaining: Number.isInteger(application.lifecycle.ownerTurnEndsRemaining)
            ? application.lifecycle.ownerTurnEndsRemaining
            : null,
    };
}

async function normalizeRunicTarget(application, placement, resolve) {
    const target = createUnknownRunicTarget();
    if (application.targetKind === "custom") {
        if (!["etched", RUNIC_TATTOO_APPLICATION_STATE].includes(placement) || !isValidCustomTargetLabel(application.targetLabel)) {
            return { target, reason: "unsupported-target" };
        }
        target.kind = "custom";
        target.label = normalizeCustomTargetLabel(application.targetLabel);
        return { target, reason: null };
    }

    const normalizedKind = { creature: "body", item: "item", strike: "unarmed" }[application.targetKind];
    if (!normalizedKind) return { target, reason: "unsupported-target" };
    target.kind = normalizedKind;
    const bearerActorUuid = stringOrNull(application.bearerActorUuid);
    target.actorUuid = bearerActorUuid;
    if (application.targetKind === "item" || application.targetKind === "strike") {
        target.itemUuid = stringOrNull(application.targetUuid);
    }
    if (application.targetKind === "strike") target.unarmedStrikeId = stringOrNull(application.strikeId);
    const bearerActor = await resolve(bearerActorUuid);
    if (bearerActor?.documentName !== "Actor") {
        return { target, reason: "target-not-found" };
    }

    if (application.targetKind === "creature") {
        if (application.targetUuid !== bearerActor.uuid) {
            return { target, reason: "target-not-found" };
        }
        target.label = getSafeRunicTargetLabel("creature", bearerActor, application.targetDisplayName, null);
        return { target, reason: null };
    }

    if (application.targetKind === "item") {
        const item = await resolve(target.itemUuid);
        if (item?.documentName !== "Item" || item.actor?.uuid !== bearerActor.uuid) {
            return { target, reason: "item-not-found" };
        }
        target.label = getSafeRunicTargetLabel("item", bearerActor, application.targetDisplayName, item.name);
        return { target, reason: null };
    }

    if (application.targetKind === "strike") {
        const strike = getPreparedUnarmedStrikes(bearerActor).find((candidate) =>
            candidate.id === target.unarmedStrikeId && candidate.itemUuid === target.itemUuid
        );
        if (!strike) return { target, reason: "target-not-found" };
        target.label = getSafeRunicTargetLabel("strike", bearerActor, application.targetDisplayName, strike.name);
        return { target, reason: null };
    }

    return { target, reason: "unsupported-target" };
}

async function normalizeRunicApplication(sourceActor, application, placement, sourceIndex, resolve) {
    const sourceActorUuid = stringOrNull(sourceActor?.uuid);
    const entry = {
        applicationId: stringOrNull(application?.applicationId),
        placement,
        source: { actorUuid: sourceActorUuid },
        rune: getRunicDocumentData(null),
        diacritic: null,
        target: createUnknownRunicTarget(),
        lifecycle: placement === "traced" ? getNormalizedTracedLifecycle(application) : null,
        status: { available: false, reason: "invalid-application" },
        sourceIndex,
    };
    const reasons = [];
    const addReason = (reason) => { if (reason && !reasons.includes(reason)) reasons.push(reason); };

    if (!validApplication(application)) {
        addReason("invalid-application");
    } else {
        if (!sourceActorUuid || (placement === "traced" && application.sourceActorUuid !== sourceActorUuid)) {
            addReason("source-mismatch");
        }
        const normalizedTarget = await normalizeRunicTarget(application, placement, resolve);
        entry.target = normalizedTarget.target;
        addReason(normalizedTarget.reason);
    }

    const runeRecord = runeRegistry.get(application?.contentId);
    if (runeRecord?.kind !== "rune") {
        addReason("rune-not-found");
    } else {
        const runeDocument = await resolve(runeRecord.uuid);
        entry.rune = getRunicDocumentData(runeRecord, runeDocument);
        if (runeDocument?.documentName !== "Item") addReason("rune-not-found");
    }

    if (application?.diacritic !== undefined && application?.diacritic !== null) {
        if (!validAttachedDiacritic(application.diacritic)) {
            addReason("invalid-application");
        } else {
            const diacriticRecord = getDiacriticRecord(application.diacritic.contentId);
            const diacriticDocument = diacriticRecord?.kind === "diacritic" && diacriticRecord.uuid
                ? await resolve(diacriticRecord.uuid)
                : null;
            entry.diacritic = getRunicDocumentData(diacriticRecord, diacriticDocument);
        }
    }

    entry.status = reasons.length
        ? { available: false, reason: reasons[0] }
        : { available: true, reason: null };
    return entry;
}

/**
 * Read-only normalized view of all Runesmith rune applications. Raw Etched and
 * Traced flags remain their respective sources of truth.
 */
export async function buildNormalizedRunicApplications(sourceActor, { resolve = resolveUuid } = {}) {
    const applications = [
        ...readEtched(sourceActor).map((application, sourceIndex) => ({ application, placement: "etched", sourceIndex })),
        ...readTraced(sourceActor).map((application, sourceIndex) => ({ application, placement: "traced", sourceIndex })),
        ...readTattoo(sourceActor).map((application, sourceIndex) => ({ application, placement: RUNIC_TATTOO_APPLICATION_STATE, sourceIndex })),
    ];
    const normalized = [];
    for (const { application, placement, sourceIndex } of applications) {
        try {
            normalized.push(await normalizeRunicApplication(sourceActor, application, placement, sourceIndex, resolve));
        } catch (error) {
            console.error("Oleg's QoL | Failed to normalize Runesmith application.", {
                applicationId: stringOrNull(application?.applicationId),
                placement,
                error,
            });
            normalized.push({
                applicationId: stringOrNull(application?.applicationId),
                placement,
                source: { actorUuid: stringOrNull(sourceActor?.uuid) },
                rune: getRunicDocumentData(null),
                diacritic: null,
                target: createUnknownRunicTarget(),
                lifecycle: placement === "traced" ? getNormalizedTracedLifecycle(application) : null,
                status: { available: false, reason: "invalid-application" },
                sourceIndex,
            });
        }
    }
    return normalized;
}

export async function getAvailableRunicApplications(sourceActor, options = {}) {
    return (await buildNormalizedRunicApplications(sourceActor, options))
        .filter((entry) => entry.status.available);
}

function getDiacriticCompatibilityApplications(actor, { applicationState, replacingApplicationId = null } = {}) {
    return ["etched", "traced", RUNIC_TATTOO_APPLICATION_STATE, ORBITING_RUNESTONE_APPLICATION_STATE].flatMap((placement) => readApplications(actor, placement).map((application) =>
        placement === applicationState && application?.applicationId === replacingApplicationId
            ? { ...application, diacritic: null }
            : application
    ));
}

async function getEtchedBaseCandidates(actor, diacritic, replacingApplicationId = null, applicationState = "etched") {
    const applications = readApplications(actor, applicationState);
    const compatibilityApplications = getDiacriticCompatibilityApplications(actor, { applicationState, replacingApplicationId });
    const candidates = [];
    for (const application of applications) {
        if (!validApplication(application)) continue;
        const baseRune = runeRegistry.get(application.contentId);
        if (!baseRune) continue;
        const candidateApplication = application.applicationId === replacingApplicationId
            ? { ...application, diacritic: null }
            : application;
        const compatibility = getDiacriticCompatibility(diacritic, { ...baseRune, ...candidateApplication }, compatibilityApplications);
        if (!compatibility.compatible) continue;
        const bearerActor = await resolveUuid(application.bearerActorUuid);
        candidates.push({
            application,
            baseRune,
            bearer: application.targetKind === "custom" ? localize("custom") : bearerActor?.name ?? localize("missingBearer"),
            targetKind: application.targetKind,
            sourceActor: actor,
        });
    }
    return candidates;
}

function diacriticChoiceContent(diacritic, candidates, titleKey) {
    const kindLabel = (kind) => ({ creature: localize("body"), item: localize("item"), strike: localize("unarmedAttack") }[kind] ?? localize("target"));
    const unavailable = isRunesmithDiacriticOnCooldown(candidates[0]?.sourceActor, diacritic.contentId);
    const unavailableMessage = localize(getRunesmithDiacriticCooldownUnavailableKey(diacritic.contentId) ?? "sunCooldownUnavailable");
    const rows = candidates.map((candidate) => `<label class="olegs-qol-etch__choice"><input type="radio" name="base-application" value="${escapeHtml(candidate.application.applicationId)}"><img src="${escapeHtml(candidate.baseRune.img)}" alt=""><span><strong>${escapeHtml(candidate.baseRune.name.split(",", 1)[0])}</strong><small>${escapeHtml(localize("bearer"))}: ${escapeHtml(candidate.bearer)} · ${escapeHtml(kindLabel(candidate.targetKind))}</small></span></label>`).join("");
    const displayedRows = unavailable
        ? rows.replaceAll('class="olegs-qol-etch__choice"', 'class="olegs-qol-etch__choice is-disabled olegs-qol-etch__choice--unavailable"').replaceAll('<input type="radio"', '<input type="radio" disabled').replaceAll("<strong>", `<strong><i class="fa-solid fa-lock" aria-hidden="true"></i> ${escapeHtml(unavailableMessage)}: `)
        : rows;
    return `<div class="olegs-qol-etch"><p><strong>${escapeHtml(diacritic.name)}</strong></p><h3>${escapeHtml(localize(titleKey))}</h3><div class="olegs-qol-etch__choices">${displayedRows}</div></div>`;
}

function diacriticSelectorChoices(actor, candidates) {
    return candidates.map((record) => {
        const unavailable = isRunesmithDiacriticOnCooldown(actor, record.contentId);
        const unavailableMessage = localize(getRunesmithDiacriticCooldownUnavailableKey(record.contentId) ?? "sunCooldownUnavailable");
        return `<label class="olegs-qol-etch__choice ${unavailable ? "is-disabled olegs-qol-etch__choice--unavailable" : ""}"><input type="radio" name="diacritic" value="${escapeHtml(record.contentId)}" ${unavailable ? "disabled" : ""}><img src="${escapeHtml(record.img)}" alt=""><span><strong>${unavailable ? '<i class="fa-solid fa-lock" aria-hidden="true"></i> ' : ""}${escapeHtml(record.name)}</strong>${unavailable ? `<small>${escapeHtml(unavailableMessage)}</small>` : ""}</span></label>`;
    }).join("");
}

async function updateAttachedDiacritic({ actor, baseApplicationId, diacriticContentId, replacing = false, onChanged, onBeforeUpdate, applicationState = "etched" }) {
    const operationKey = `${actor?.uuid}:${applicationState}:${baseApplicationId}`;
    if (changingDiacritics.has(operationKey)) return false;
    changingDiacritics.add(operationKey);
    try {
        if (!isRunesmith(actor) || !canUpdate(actor) || (applicationState === "etched" && isRunesmithInActiveCombat(actor))) return false;
        const diacritic = getDiacriticRecord(diacriticContentId);
        if (!diacritic || diacritic.kind !== "diacritic" || !isDiacriticContentId(diacriticContentId) ||
            (diacriticContentId !== BY_YOUR_NAME_DIACRITIC_CONTENT_ID && !getKnownRunesmithContentIds(actor).has(diacriticContentId)) ||
            (diacriticContentId === BY_YOUR_NAME_DIACRITIC_CONTENT_ID && !hasByYourName(actor)) ||
            diacritic.level > (getRunesmithCharacterLevel(actor) ?? 0)) {
            ui.notifications.error(localize("error.createFailed"));
            return false;
        }
        if (isRunesmithDiacriticOnCooldown(actor, diacriticContentId)) {
            ui.notifications.warn(localize(getRunesmithDiacriticCooldownUnavailableKey(diacriticContentId) ?? "sunCooldownUnavailable"));
            return false;
        }
        const current = readApplications(actor, applicationState);
        const index = current.findIndex((application) => application?.applicationId === baseApplicationId);
        const application = current[index];
        if (!validApplication(application)) { ui.notifications.error(localize("error.createFailed")); return false; }
        if (applicationState === RUNIC_TATTOO_APPLICATION_STATE && application.dormant === true) return false;
        const baseRune = runeRegistry.get(application.contentId);
        if (!baseRune) { ui.notifications.warn(localize("missingRuneData")); return false; }
        if (replacing ? !validAttachedDiacritic(application.diacritic) : validAttachedDiacritic(application.diacritic)) {
            ui.notifications.warn(localize("incompatibleDiacritic"));
            return false;
        }
        const compatibilityApplications = getDiacriticCompatibilityApplications(actor, {
            applicationState,
            replacingApplicationId: replacing ? baseApplicationId : null,
        });
        const compatibility = getDiacriticCompatibility(diacritic, { ...baseRune, ...application, diacritic: null }, compatibilityApplications);
        if (!compatibility.compatible) { ui.notifications.warn(localize("incompatibleDiacritic")); return false; }
        if (applicationState === "etched" && !replacing && getEtchedRunesUsedSlots(current) >= (getEtchedRunesMaximum(actor) ?? 0)) {
            ui.notifications.warn(localize("maximumEtchedRunesReached"));
            return false;
        }
        const next = current.map((entry, entryIndex) => entryIndex === index
            ? { ...entry, diacritic: { applicationId: foundry.utils.randomID(), contentId: diacriticContentId } }
            : entry);
        const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
        flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), [applicationState]: next };
        const operationId = foundry.utils.randomID();
        await onBeforeUpdate?.(actor, operationId);
        await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: applicationState, olegsQolOperationId: operationId });
        if (applicationState === "traced" && !await synchronizeTracedRunePlaceholderEffect({ sourceActor: actor, applicationId: baseApplicationId })) {
            await restoreTracedApplications(actor, current);
            ui.notifications.error(localize("traceEffectFailed"));
            return false;
        }
        await onChanged?.(actor);
        return true;
    } catch (error) {
        console.error(`Oleg's QoL | Failed to update ${applicationState} rune diacritic.`, error);
        ui.notifications.error(localize("error.createFailed"));
        return false;
    } finally {
        changingDiacritics.delete(operationKey);
    }
}

async function openDiacriticEtch({ actor, diacritic, onChanged, onBeforeUpdate }) {
    if (isRunesmithDiacriticOnCooldown(actor, diacritic?.contentId)) {
        ui.notifications.warn(localize(getRunesmithDiacriticCooldownUnavailableKey(diacritic?.contentId) ?? "sunCooldownUnavailable"));
        return;
    }
    if (!validateDiacriticCompatibility(runeRegistry.getAll())) { ui.notifications.error(localize("error.createFailed")); return; }
    const candidates = await getEtchedBaseCandidates(actor, diacritic);
    if (!candidates.length) { ui.notifications.warn(localize("noCompatibleEtchedRunes")); return; }
    const applicationId = await choose(localize("attachDiacritic"), diacriticChoiceContent(diacritic, candidates, "chooseEtchedRune"), localize("attachDiacritic"), (root) => root.querySelector('input[name="base-application"]:checked')?.value ?? null);
    if (!applicationId) return;
    await updateAttachedDiacritic({ actor, baseApplicationId: applicationId, diacriticContentId: diacritic.contentId, onChanged, onBeforeUpdate });
}

async function chooseTracedRunesmithDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate, replacing = false }) {
    if (!isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
    const application = readTraced(actor).find((entry) => entry?.applicationId === baseApplicationId);
    if (!validApplication(application) || (replacing ? !validAttachedDiacritic(application.diacritic) : validAttachedDiacritic(application.diacritic))) { ui.notifications.error(localize("error.createFailed")); return; }
    if (!validateDiacriticCompatibility(runeRegistry.getAll())) { ui.notifications.error(localize("error.createFailed")); return; }
    const known = getKnownRunesmithContentIds(actor);
    const level = getRunesmithCharacterLevel(actor) ?? 0;
    const currentId = replacing ? application.diacritic.contentId : null;
    const candidates = (await Promise.all(getAvailableDiacriticRecords(actor)
        .filter((record) => record.contentId !== currentId)
        .map(async (record) => ({ record, candidates: await getEtchedBaseCandidates(actor, record, replacing ? baseApplicationId : null, "traced") }))))
        .filter((entry) => entry.candidates.some((candidate) => candidate.application.applicationId === baseApplicationId))
        .map((entry) => entry.record);
    if (!candidates.length) { ui.notifications.warn(localize("noCompatibleKnownDiacritics")); return; }
    const actionKey = replacing ? "replaceDiacritic" : "attachDiacritic";
    const content = `<div class="olegs-qol-etch"><h3>${escapeHtml(localize(actionKey))}</h3><div class="olegs-qol-etch__choices">${diacriticSelectorChoices(actor, candidates)}</div></div>`;
    const contentId = await choose(localize(actionKey), content, localize(actionKey), (root) => root.querySelector('input[name="diacritic"]:checked')?.value ?? null);
    if (!contentId) return;
    await updateAttachedDiacritic({ actor, baseApplicationId, diacriticContentId: contentId, replacing, onChanged, onBeforeUpdate, applicationState: "traced" });
}

export async function attachTracedRunesmithDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseTracedRunesmithDiacritic({ ...options, replacing: false });
}

export async function replaceTracedRunesmithDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseTracedRunesmithDiacritic({ ...options, replacing: true });
}

export async function removeTracedRunesmithDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate }) {
    if (!isRunesmithChangesEnabled()) return false;
    const operationKey = `${actor?.uuid}:traced:${baseApplicationId}`;
    if (changingDiacritics.has(operationKey)) return;
    changingDiacritics.add(operationKey);
    try {
        if (!isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
        const current = readTraced(actor);
        const index = current.findIndex((entry) => entry?.applicationId === baseApplicationId);
        if (index < 0 || !validAttachedDiacritic(current[index]?.diacritic)) { ui.notifications.error(localize("error.removeTracedFailed")); return; }
        const next = current.map((entry, entryIndex) => entryIndex === index ? (() => { const copy = { ...entry }; delete copy.diacritic; return copy; })() : entry);
        const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
        flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), traced: next };
        const operationId = foundry.utils.randomID();
        await onBeforeUpdate?.(actor, operationId);
        await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: "traced", olegsQolOperationId: operationId });
        if (!await synchronizeTracedRunePlaceholderEffect({ sourceActor: actor, applicationId: baseApplicationId })) {
            await restoreTracedApplications(actor, current);
            ui.notifications.error(localize("traceEffectFailed"));
            return;
        }
        await onChanged?.(actor);
    } catch (error) {
        console.error("Oleg's QoL | Failed to remove traced rune diacritic.", error);
        ui.notifications.error(localize("error.removeTracedFailed"));
    } finally { changingDiacritics.delete(operationKey); }
}

async function chooseEtchedRunesmithDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate, replacing = false, applicationState = "etched" }) {
    if (!isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
    const application = readApplications(actor, applicationState).find((entry) => entry?.applicationId === baseApplicationId);
    if (!validApplication(application) || application?.dormant === true || (replacing ? !validAttachedDiacritic(application.diacritic) : validAttachedDiacritic(application.diacritic))) {
        ui.notifications.error(localize("error.createFailed"));
        return;
    }
    if (!validateDiacriticCompatibility(runeRegistry.getAll())) { ui.notifications.error(localize("error.createFailed")); return; }
    const known = getKnownRunesmithContentIds(actor);
    const level = getRunesmithCharacterLevel(actor) ?? 0;
    const currentId = replacing ? application.diacritic.contentId : null;
    const candidates = (await Promise.all(getAvailableDiacriticRecords(actor)
        .filter((record) => record.contentId !== currentId)
        .map(async (record) => ({ record, candidates: await getEtchedBaseCandidates(actor, record, replacing ? baseApplicationId : null, applicationState) }))))
        .filter((entry) => entry.candidates.some((candidate) => candidate.application.applicationId === baseApplicationId))
        .map((entry) => entry.record);
    if (!candidates.length) { ui.notifications.warn(localize("noCompatibleKnownDiacritics")); return; }
    const actionKey = replacing ? "replaceDiacritic" : "attachDiacritic";
    const content = `<div class="olegs-qol-etch"><h3>${escapeHtml(localize(actionKey))}</h3><div class="olegs-qol-etch__choices">${diacriticSelectorChoices(actor, candidates)}</div></div>`;
    const contentId = await choose(localize(actionKey), content, localize(actionKey), (root) => root.querySelector('input[name="diacritic"]:checked')?.value ?? null);
    if (!contentId) return;
    await updateAttachedDiacritic({ actor, baseApplicationId, diacriticContentId: contentId, replacing, onChanged, onBeforeUpdate, applicationState });
}

export async function attachEtchedRunesmithDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseEtchedRunesmithDiacritic({ ...options, replacing: false });
}

export async function replaceEtchedRunesmithDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseEtchedRunesmithDiacritic({ ...options, replacing: true });
}

export async function attachRunicTattooDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseEtchedRunesmithDiacritic({ ...options, replacing: false, applicationState: RUNIC_TATTOO_APPLICATION_STATE });
}

export async function replaceRunicTattooDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseEtchedRunesmithDiacritic({ ...options, replacing: true, applicationState: RUNIC_TATTOO_APPLICATION_STATE });
}

export async function attachOrbitingRunestoneDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseEtchedRunesmithDiacritic({ ...options, replacing: false, applicationState: ORBITING_RUNESTONE_APPLICATION_STATE });
}

export async function replaceOrbitingRunestoneDiacritic(options) {
    if (!isRunesmithChangesEnabled()) return false;
    return chooseEtchedRunesmithDiacritic({ ...options, replacing: true, applicationState: ORBITING_RUNESTONE_APPLICATION_STATE });
}

export async function removeEtchedRunesmithDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate }) {
    if (!isRunesmithChangesEnabled()) return false;
    const operationKey = `${actor?.uuid}:${baseApplicationId}`;
    if (changingDiacritics.has(operationKey)) return;
    changingDiacritics.add(operationKey);
    try {
        if (!isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
        const current = readEtched(actor);
        const index = current.findIndex((entry) => entry?.applicationId === baseApplicationId);
        if (index < 0 || !current[index]?.diacritic || typeof current[index].diacritic !== "object") { ui.notifications.error(localize("error.removeFailed")); return; }
        const next = current.map((entry, entryIndex) => entryIndex === index ? (() => { const copy = { ...entry }; delete copy.diacritic; return copy; })() : entry);
        const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
        flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), etched: next };
        const operationId = foundry.utils.randomID();
        await onBeforeUpdate?.(actor, operationId);
        await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithEtchedUpdate: true, olegsQolOperationId: operationId });
        await onChanged?.(actor);
    } catch (error) {
        console.error("Oleg's QoL | Failed to remove etched rune diacritic.", error);
        ui.notifications.error(localize("error.removeFailed"));
    } finally {
        changingDiacritics.delete(operationKey);
    }
}

export async function removeRunicTattooDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate, applicationState = RUNIC_TATTOO_APPLICATION_STATE }) {
    if (!isRunesmithChangesEnabled()) return false;
    const operationKey = `${actor?.uuid}:${applicationState}:${baseApplicationId}`;
    if (changingDiacritics.has(operationKey)) return false;
    changingDiacritics.add(operationKey);
    try {
        if (!isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return false; }
        const current = readApplications(actor, applicationState);
        const index = current.findIndex((entry) => entry?.applicationId === baseApplicationId);
        if (index < 0 || (applicationState === RUNIC_TATTOO_APPLICATION_STATE && current[index]?.dormant === true) || !validAttachedDiacritic(current[index]?.diacritic)) { ui.notifications.error(localize("error.removeFailed")); return false; }
        const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
        flags.applications = { ...(flags.applications ?? {}), [applicationState]: current.map((entry, entryIndex) => {
            if (entryIndex !== index) return entry;
            const copy = { ...entry };
            delete copy.diacritic;
            return copy;
        }) };
        const operationId = foundry.utils.randomID();
        await onBeforeUpdate?.(actor, operationId);
        await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: applicationState, olegsQolOperationId: operationId });
        await onChanged?.(actor);
        return true;
    } catch (error) {
        console.error("Oleg's QoL | Failed to remove Runic Tattoo diacritic.", error);
        ui.notifications.error(localize("error.removeFailed"));
        return false;
    } finally { changingDiacritics.delete(operationKey); }
}

export async function removeOrbitingRunestoneDiacritic(options) {
    return removeRunicTattooDiacritic({ ...options, applicationState: ORBITING_RUNESTONE_APPLICATION_STATE });
}

async function getEtchedLikeRunesmithEntries(actor, applicationState, { resolve = resolveUuid, known = getKnownRunesmithContentIds(actor) } = {}) {
    const entries = [];
    const applications = readApplications(actor, applicationState);
    if (!applications.length) return entries;
    const missingTarget = localize("missingTarget");
    const missingBearer = localize("missingBearer");
    for (const application of applications.slice().sort((left, right) => (left?.sequence ?? 0) - (right?.sequence ?? 0))) {
        if (!validApplication(application)) { warnOnce("Invalid", application?.applicationId ?? "unknown", { actorUuid: actor?.uuid, application }); entries.push({ applicationId: application?.applicationId ?? foundry.utils.randomID(), unknown: true, name: localize("unknownEtchedRune"), bearer: missingBearer, target: missingTarget }); continue; }
        const record = runeRegistry.get(application.contentId);
        const isCustomTarget = application.targetKind === "custom";
        const bearerToken = isCustomTarget ? null : await resolve(application.bearerTokenUuid);
        const bearerActor = isCustomTarget ? null : await resolve(application.bearerActorUuid);
        const bearer = isCustomTarget ? localize("custom") : bearerToken?.name ?? bearerActor?.name ?? missingBearer;
        if (!isCustomTarget && !bearerToken && !bearerActor) {
            warnOnce("Missing bearer", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId });
        }
        let target;
        if (isCustomTarget) target = application.targetLabel;
        else if (application.targetKind === "creature") target = localize("body");
        else if (application.targetKind === "strike") {
            target = getPreparedUnarmedStrikes(bearerActor).find((strike) =>
                strike.id === application.strikeId && strike.itemUuid === application.targetUuid
            )?.name ?? missingTarget;
        } else {
            target = (await resolve(application.targetUuid))?.name ?? missingTarget;
        }
        if (!isCustomTarget && target === missingTarget) {
            warnOnce("Missing target", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId });
        }
        const attached = validAttachedDiacritic(application.diacritic) ? getDiacriticRecord(application.diacritic.contentId) : null;
        if (application.diacritic && !attached) {
            warnOnce("Missing diacritic", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId, diacritic: application.diacritic });
        }
        entries.push({
            ...application,
            record,
            baseRune: record,
            baseApplicationId: application.applicationId,
            diacritic: application.diacritic && typeof application.diacritic === "object"
                ? { ...application.diacritic, contentId: typeof application.diacritic.contentId === "string" ? application.diacritic.contentId : "", record: attached ?? { name: localize("missingRuneData"), img: "" }, sendCardAria: localize("sendRuneToChatName", { name: attached?.name ?? localize("missingRuneData") }) }
                : null,
            canReplaceDiacritic: Boolean(attached),
            isNeshReaction: application.diacritic?.contentId === NESH_DIACRITIC_CONTENT_ID,
            img: getRunesmithApplicationIcon(record, application.diacritic),
            compositeName: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : record?.name ?? localize("unknownEtchedRune"),
            name: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : record?.name ?? localize("unknownEtchedRune"),
            sendCardAria: attached || application.diacritic
                ? localize("sendCompositeRuneToChat", { name: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : localize("missingRuneData") })
                : localize("sendRuneToChatName", { name: record?.name ?? localize("unknownEtchedRune") }),
            traitsText: record?.traits?.join(", ") ?? "",
            bearer,
            target,
            unknown: !record,
            canConfigure: Boolean(record && PASSIVE_CONFIGURATION_IDS.has(application.contentId)),
            requiresConfiguration: Boolean(record && PASSIVE_CONFIGURATION_IDS.has(application.contentId) && !isPassiveConfigurationComplete(application.contentId, application.options, bearerActor)),
            noLongerKnown: record && !known.has(application.contentId),
            descriptionId: `olegs-qol-${applicationState}-description-${application.applicationId}`,
        });
    }
    return entries;
}

export async function getEtchedRunesmithEntries(actor, options) {
    return getEtchedLikeRunesmithEntries(actor, "etched", options);
}

export async function getRunicTattooEntries(actor, options) {
    return getEtchedLikeRunesmithEntries(actor, RUNIC_TATTOO_APPLICATION_STATE, options);
}

export async function getTracedRunesmithEntries(actor, { resolve = resolveUuid } = {}) {
    const entries = [];
    for (const application of readTraced(actor).slice().sort((left, right) => (left?.sequence ?? 0) - (right?.sequence ?? 0))) {
        if (!validApplication(application)) {
            warnOnce("Invalid", application?.applicationId ?? "unknown", { actorUuid: actor?.uuid, application });
            entries.push({ applicationId: application?.applicationId ?? foundry.utils.randomID(), unknown: true, name: localize("unknownTracedRune"), target: localize("missingTarget"), descriptionId: `olegs-qol-traced-description-${application?.applicationId ?? foundry.utils.randomID()}` });
            continue;
        }
        const record = runeRegistry.get(application.contentId);
        const bearerActor = application.targetKind === "custom" ? null : await resolve(application.bearerActorUuid);
        const bearerToken = application.targetKind === "custom" ? null : await resolve(application.bearerTokenUuid);
        let target = localize("missingTarget");
        if (application.targetKind === "custom") target = application.targetLabel;
        else if (application.targetKind === "creature") {
            const alliance = getAlliance(bearerActor) ?? application.targetAlliance;
            target = alliance === "opposition"
                ? localize("tracedBodyEnemy")
                : localize("tracedBodyNamed", { name: bearerToken?.name ?? bearerActor?.name ?? application.targetDisplayName ?? localize("missingTarget") });
        }
        else target = await getTracedItemTargetLabel(application, bearerActor, resolve);
        const attached = validAttachedDiacritic(application.diacritic) ? getDiacriticRecord(application.diacritic.contentId) : null;
        if (application.diacritic && !attached) warnOnce("Missing diacritic", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId, diacritic: application.diacritic });
        entries.push({
            ...application,
            record,
            baseRune: record,
            baseApplicationId: application.applicationId,
            diacritic: application.diacritic && typeof application.diacritic === "object"
                ? { ...application.diacritic, contentId: typeof application.diacritic.contentId === "string" ? application.diacritic.contentId : "", record: attached ?? { name: localize("missingRuneData"), img: "" }, sendCardAria: localize("sendRuneToChatName", { name: attached?.name ?? localize("missingRuneData") }) }
                : null,
            img: getRunesmithApplicationIcon(record, application.diacritic, "traced"),
            compositeName: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : record?.name ?? localize("unknownTracedRune"),
            name: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : record?.name ?? localize("unknownTracedRune"),
            sendCardAria: attached || application.diacritic
                ? localize("sendCompositeRuneToChat", { name: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : localize("missingRuneData") })
                : localize("sendRuneToChatName", { name: record?.name ?? localize("unknownTracedRune") }),
            target,
            unknown: !record,
            canAttachDiacritic: Boolean(record && !validAttachedDiacritic(application.diacritic)),
            isNeshReaction: application.diacritic?.contentId === NESH_DIACRITIC_CONTENT_ID,
            descriptionId: `olegs-qol-traced-description-${application.applicationId}`,
        });
    }
    return entries;
}

export async function removeTracedRunesmithApplication({ actor, applicationId, onChanged, onBeforeUpdate }) {
    if (!isRunesmithChangesEnabled()) return false;
    if (removingApplications.has(applicationId)) return;
    if (actor?.type !== "character" || !isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
    const latest = readTraced(actor);
    const application = latest.find((entry) => entry?.applicationId === applicationId);
    if (!application) { ui.notifications.error(localize("error.removeTracedFailed")); return; }
    removingApplications.add(applicationId);
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), traced: latest.filter((entry) => entry?.applicationId !== applicationId) };
    try {
        const operationId = foundry.utils.randomID();
        await onBeforeUpdate?.(actor, operationId);
        await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: "traced", olegsQolOperationId: operationId });
        if (isXinsalaApplication(application)) await cleanupXinsalaApplication({ sourceActor: actor, application });
        else if (!await removeTracedRunePlaceholderEffect({
            sourceActorUuid: actor.uuid,
            targetActorUuid: application.bearerActorUuid,
            applicationId,
        })) {
            await restoreTracedApplications(actor, latest);
            ui.notifications.error(localize("traceEffectFailed"));
            return;
        }
        await onChanged?.(actor);
    } catch (error) {
        console.error("Oleg's QoL | Failed to remove traced rune.", error);
        ui.notifications.error(localize("error.removeTracedFailed"));
    } finally { removingApplications.delete(applicationId); }
}

export async function removeEtchedRunesmithApplication({ actor, applicationId, onChanged, onBeforeUpdate, updateOptions = {}, applicationState = "etched" }) {
    if (!isRunesmithChangesEnabled()) return false;
    if (removingApplications.has(applicationId)) return false;
    if (actor?.type !== "character" || !isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return false; }
    const application = readApplications(actor, applicationState).find((entry) => entry?.applicationId === applicationId);
    if (!application) { console.warn("Oleg's QoL | Etched rune removal target is missing.", { actorUuid: actor?.uuid, applicationId }); ui.notifications.error(localize("error.removeFailed")); return false; }
    removingApplications.add(applicationId);
    const latest = readApplications(actor, applicationState);
    if (!latest.some((candidate) => candidate?.applicationId === applicationId)) { removingApplications.delete(applicationId); ui.notifications.error(localize("error.removeFailed")); return false; }
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), [applicationState]: latest.filter((candidate) => candidate?.applicationId !== applicationId) };
    try { const operationId = foundry.utils.randomID(); await onBeforeUpdate?.(actor, operationId); await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: applicationState, olegsQolOperationId: operationId, ...updateOptions }); if (isXinsalaApplication(application)) await cleanupXinsalaApplication({ sourceActor: actor, application }); await onChanged?.(actor); return true; }
    catch (error) { console.error("Oleg's QoL | Failed to remove etched rune.", error); ui.notifications.error(localize("error.removeFailed")); return false; }
    finally { removingApplications.delete(applicationId); }
}

export async function removeRunicTattooApplication(options) {
    return removeEtchedRunesmithApplication({ ...options, applicationState: RUNIC_TATTOO_APPLICATION_STATE });
}
