import { runeRegistry } from "./rune-registry.mjs";
import { getKnownRunesmithContentIds, getRunesmithCharacterLevel } from "./repertoire-app.mjs";
import { getEtchTargetProfile, validateEtchTargetProfiles } from "./etch-target-profiles.mjs";
import {
    getCompositeRuneName,
    getDiacriticCompatibility,
    getEtchedRunesUsedSlots,
    isDiacriticContentId,
    validAttachedDiacritic,
    validateDiacriticCompatibility,
} from "./diacritic-compatibility.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.Runesmith";
const RUNESMITH_CLASS_SLUG = "runesmith";
const warned = new Set();
const removingApplications = new Set();
const changingDiacritics = new Set();
const CUSTOM_TARGET_MAX_LENGTH = 160;
const PASSIVE_CONFIGURATION_IDS = new Set(["runesmith.rune.sertum", "runesmith.rune.tilus"]);
// The current normalized usage metadata preserves target categories but omits
// these three printed damage restrictions. Keep the missing machine-readable
// constraints here, keyed by immutable content IDs rather than display text.

function localize(key, replacements = {}) {
    return game.i18n.format(`${I18N_PREFIX}.${key}`, replacements);
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
    })[character]);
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
    const profile = getEtchTargetProfile(record?.contentId);
    return Boolean(isRunesmith(actor) && canUpdate(actor) && !isRunesmithInActiveCombat(actor) &&
        ["rune", "diacritic"].includes(record?.kind) && record.level <= (getRunesmithCharacterLevel(actor) ?? 0) &&
        getKnownRunesmithContentIds(actor).has(record.contentId) &&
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

function readApplications(actor, state) {
    return state === "traced" ? readTraced(actor) : readEtched(actor);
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

function isPassiveConfigurationComplete(contentId, options) {
    const configuration = getPassiveConfiguration(contentId, options);
    if (!configuration) return true;
    return contentId !== "runesmith.rune.tilus" || Boolean(configuration.languageSlug);
}

function normalizePassiveConfiguration(contentId, options, sourceActor, bearerActor = null) {
    const configuration = getPassiveConfiguration(contentId, options, bearerActor);
    if (!configuration || !isPassiveConfigurationComplete(contentId, options)) return null;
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
        if (getAlliance(actor) === "opposition") {
            targets.push({ kind: "creature", uuid: actor.uuid, strikeId: null, name: localize("body"), img: actor.img, reason: localize("target") });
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
            confirm: { label: confirmLabel, callback: (html) => finish(read(html?.[0] ?? html)) },
            cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel"), callback: () => finish(null) },
        }, default: "confirm", close: () => finish(null) }).render(true);
    });
}

async function resolveUuid(uuid) {
    if (!uuid) return null;
    try { return await fromUuid(uuid); } catch { return null; }
}

async function validateNewApplication(sourceActor, contentId, bearerActorUuid, bearerTokenUuid, targetKind, targetUuid, strikeId, targetLabel = null, configurationOptions = {}, applicationState = "etched") {
    if (!isRunesmith(sourceActor) || !canUpdate(sourceActor)) return { error: "noPermission" };
    if (applicationState === "etched" && isRunesmithInActiveCombat(sourceActor)) return { error: "combatUnavailable" };
    const record = runeRegistry.get(contentId);
    const maximum = applicationState === "etched" ? getEtchedRunesMaximum(sourceActor) : null;
    if (!record || record.kind !== "rune" || record.level > (getRunesmithCharacterLevel(sourceActor) ?? 0) || !getKnownRunesmithContentIds(sourceActor).has(contentId) || (applicationState === "etched" && maximum === null)) return { error: "createFailed" };
    if (targetKind === "custom") {
        const label = normalizeCustomTargetLabel(targetLabel);
        if (!isValidCustomTargetLabel(label) || bearerActorUuid !== null || bearerTokenUuid !== null || targetUuid !== null || strikeId !== null) return { error: "customTargetRequired" };
        const normalizedOptions = normalizePassiveConfiguration(contentId, configurationOptions, sourceActor);
        if (applicationState === "etched" && PASSIVE_CONFIGURATION_IDS.has(contentId) && !normalizedOptions) return { error: "configurationRequired" };
        return { record, maximum, bearer: null, target: { kind: "custom", label }, bearerTokenUuid: null, options: normalizedOptions ?? {} };
    }
    const bearer = await resolveUuid(bearerActorUuid);
    if (!bearer?.uuid) return { error: "createFailed" };
    let bearerToken = null;
    if (bearerTokenUuid) {
        bearerToken = await resolveUuid(bearerTokenUuid);
        if (bearerToken?.actor?.uuid !== bearer.uuid) return { error: "createFailed" };
    }
    const profile = getEtchTargetProfile(contentId);
    if (!profile || !validateEtchTargetProfiles(runeRegistry.getAll())) { console.warn("Oleg's QoL | Invalid etched rune target profile.", { contentId, usage: record.usage }); return { error: "createFailed" }; }
    const permitted = bearerCandidates(sourceActor, profile).some((candidate) => candidate.actor.uuid === bearer.uuid);
    if (!permitted) return { error: "createFailed" };
    if (profile.oppositionTargetOnly && (targetKind !== "creature" || !bearerToken?.uuid || !isCurrentUserTarget(bearerToken.uuid, bearer.uuid) || getAlliance(bearer) !== "opposition")) return { error: "oppositionTargetRequired" };
    if (targetKind === "creature" && profile.forbidAlliedCreatureTarget && isAlliedCreatureTarget(sourceActor, bearer, bearerToken)) return { error: "alliedCreatureForbidden" };
    const targetOptions = getApplicationTargets(bearer, profile, sourceActor, bearerToken).targets;
    const target = targetOptions.find((option) => option.kind === targetKind && option.uuid === targetUuid && option.strikeId === strikeId);
    if (!target) return { error: "createFailed" };
    const normalizedOptions = normalizePassiveConfiguration(contentId, configurationOptions, sourceActor, bearer);
    if (applicationState === "etched" && PASSIVE_CONFIGURATION_IDS.has(contentId) && !normalizedOptions) return { error: "configurationRequired" };
    return { record, maximum, bearer, target, bearerTokenUuid: bearerTokenUuid ?? null, options: normalizedOptions ?? {} };
}

function nextSequence(applications) {
    return applications.reduce((maximum, application) => Math.max(maximum, Number.isInteger(application?.sequence) ? application.sequence : 0), 0) + 1;
}

async function saveApplication(actor, details, replaceId = null, onBeforeUpdate, applicationState = "etched") {
    const validation = await validateNewApplication(actor, details.contentId, details.bearerActorUuid, details.bearerTokenUuid, details.targetKind, details.targetUuid, details.strikeId, details.targetLabel, details.options, applicationState);
    if (validation.error) { ui.notifications.error(localize(["alliedCreatureForbidden", "customTargetRequired", "oppositionTargetRequired", "configurationRequired"].includes(validation.error) ? validation.error : `error.${validation.error}`)); return false; }
    const current = readApplications(actor, applicationState);
    const usedSlots = getEtchedRunesUsedSlots(current);
    if (applicationState === "etched" && usedSlots > validation.maximum) { ui.notifications.warn(localize("maximumEtchedRunesReached")); return false; }
    if (replaceId) {
        const oldest = current.filter(validApplication).sort((left, right) => left.sequence - right.sequence)[0];
        if (usedSlots !== validation.maximum || oldest?.applicationId !== replaceId) {
            ui.notifications.error(localize("error.createFailed"));
            return false;
        }
    } else if (applicationState === "etched" && usedSlots >= validation.maximum) { ui.notifications.warn(localize("maximumEtchedRunesReached")); return false; }
    const applications = current.filter((application) => application?.applicationId !== replaceId);
    applications.push({ applicationId: foundry.utils.randomID(), contentId: details.contentId, sequence: nextSequence(current), bearerActorUuid: validation.bearer?.uuid ?? null, bearerTokenUuid: validation.bearerTokenUuid, targetKind: details.targetKind, targetUuid: details.targetKind === "custom" ? null : details.targetUuid, strikeId: details.targetKind === "custom" ? null : details.strikeId, ...(details.targetKind === "custom" ? { targetLabel: validation.target.label } : {}), options: validation.options });
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), [applicationState]: applications };
    try { const operationId = foundry.utils.randomID(); await onBeforeUpdate?.(actor, operationId); await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: applicationState, olegsQolOperationId: operationId }); return true; }
    catch (error) { console.error(`Oleg's QoL | Failed to save ${applicationState} rune.`, error); ui.notifications.error(localize("error.createFailed")); return false; }
}

async function openRunesmithRuneApplication({ actor, contentId, onChanged, onBeforeUpdate, applicationState = "etched" }) {
    const tracing = applicationState === "traced";
    const record = runeRegistry.get(contentId);
    if (!isRunesmith(actor) || !canUpdate(actor) || !record || !["rune", "diacritic"].includes(record.kind) || record.level > (getRunesmithCharacterLevel(actor) ?? 0) || !getKnownRunesmithContentIds(actor).has(contentId)) { ui.notifications.error(localize("error.createFailed")); return; }
    if (!tracing && isRunesmithInActiveCombat(actor)) { ui.notifications.warn(localize("combatUnavailable")); return; }
    if (record.kind === "diacritic") {
        if (tracing) { ui.notifications.error(localize("error.createFailed")); return; }
        await openDiacriticEtch({ actor, diacritic: record, onChanged, onBeforeUpdate });
        return;
    }
    const profile = getEtchTargetProfile(contentId);
    if (!profile || !validateEtchTargetProfiles(runeRegistry.getAll())) { console.warn("Oleg's QoL | Invalid etched rune target profile.", { contentId, usage: record.usage }); ui.notifications.error(localize("error.createFailed")); return; }
    const candidates = bearerCandidates(actor, profile).map((candidate, index) => ({ ...candidate, ...getApplicationTargets(candidate.actor, profile, actor, candidate.token), index }));
    const Dialog = getDialog();
    if (!Dialog) { ui.notifications.error(game.i18n.localize("OLEGSQOL.common.dialogUnavailable")); return; }
    let selectedBearer = null;
    let selectedTarget = null;
    let customSelected = false;
    let customLabel = "";
    let passiveOptions = {};
    let dialog;
    const render = async (root) => {
        const current = readApplications(actor, applicationState);
        const usedSlots = getEtchedRunesUsedSlots(current);
        const maximum = tracing ? null : getEtchedRunesMaximum(actor) ?? 0;
        const bearer = candidates[selectedBearer];
        const standardTarget = bearer?.targets?.[selectedTarget];
        const target = customSelected ? { kind: "custom", name: customLabel || localize("custom") } : standardTarget;
        const configurationVisible = !tracing && PASSIVE_CONFIGURATION_IDS.has(contentId) && Boolean(bearer || customSelected);
        const configuration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null);
        const configurationComplete = tracing || !PASSIVE_CONFIGURATION_IDS.has(contentId) || isPassiveConfigurationComplete(contentId, passiveOptions);
        const oldest = current.filter(validApplication).sort((left, right) => left.sequence - right.sequence)[0];
        const rows = candidates.map((candidate) => `<label class="olegs-qol-etch__choice ${candidate.targets.length ? "" : "is-disabled"}"><input type="radio" name="bearer" value="${candidate.index}" ${candidate.targets.length ? "" : "disabled"} ${selectedBearer === candidate.index ? "checked" : ""}><img src="${escapeHtml(candidate.actor.img)}" alt=""><span><strong>${escapeHtml(candidate.actor.name)}</strong><small>${escapeHtml(localize(candidate.source))} — ${escapeHtml(candidate.targets.length ? `${candidate.targets.length} ${localize("validTargets")}` : candidate.unavailable ?? localize("noValidApplicationTargets"))}</small></span></label>`).join("");
        const standardTargets = bearer?.targets?.map((entry, index) => `<label class="olegs-qol-etch__choice"><input type="radio" name="target" value="${index}" ${!customSelected && selectedTarget === index ? "checked" : ""}><img src="${escapeHtml(entry.img)}" alt=""><span><strong>${escapeHtml(entry.name)}</strong><small>${escapeHtml(entry.reason)}</small></span></label>`).join("") ?? "";
        const customTarget = `<section class="olegs-qol-etch__custom"><label class="olegs-qol-etch__choice olegs-qol-etch__choice--custom"><input type="radio" name="target" value="custom" ${customSelected ? "checked" : ""}><span class="olegs-qol-etch__choice-text"><strong>${escapeHtml(localize("custom"))}</strong><small>${escapeHtml(localize("customTargetHint"))}</small></span></label>${customSelected ? `<label class="olegs-qol-etch__custom-label"><span>${escapeHtml(localize("customTargetLabel"))}</span><input type="text" data-olegs-qol-custom-target maxlength="${CUSTOM_TARGET_MAX_LENGTH}" value="${escapeHtml(customLabel)}" placeholder="${escapeHtml(localize("customTargetPlaceholder"))}"></label>` : ""}</section>`;
        const summary = `<p>${escapeHtml(localize("bearer"))}: ${escapeHtml(bearer?.actor.name ?? "—")}<br>${escapeHtml(localize("target"))}: ${escapeHtml(target?.name ?? "—")}${tracing ? "" : `<br>${escapeHtml(localize("etchedRunesCount", { current: usedSlots, maximum }))}`}</p>`;
        const etchDetails = !tracing && usedSlots === maximum && oldest ? `<p class="olegs-qol-etch__warning">${escapeHtml(localize("oldestRuneWillFade"))}</p>` : "";
        const etchReminder = tracing ? "" : `<p><small>${escapeHtml(localize("etchingTimeReminder"))}</small></p>`;
        const submitDisabled = !target || !configurationComplete || (!tracing && usedSlots > maximum);
        const submitLabel = tracing ? localize("trace") : usedSlots === maximum ? localize("replaceOldestAndEtch") : localize("etch");
        root.innerHTML = `<div class="olegs-qol-etch"><p><strong>${escapeHtml(record.name)}</strong></p><div class="olegs-qol-etch__columns"><section><h3>${escapeHtml(localize("chooseBearer"))}</h3><div class="olegs-qol-etch__choices">${rows}</div></section><section><h3>${escapeHtml(localize("chooseApplicationTarget"))}</h3><div class="olegs-qol-etch__choices">${standardTargets || `<p>${escapeHtml(localize("noValidApplicationTargets"))}</p>`}</div></section></div>${customTarget}${configurationVisible ? passiveConfigurationHtml(contentId, actor, bearer?.actor ?? null, passiveOptions) : ""}${summary}${etchDetails}${etchReminder}<button type="button" class="olegs-qol-etch__submit" data-olegs-qol-etch-save ${submitDisabled ? "disabled" : ""}>${escapeHtml(submitLabel)}</button></div>`;
        if (customSelected && !isValidCustomTargetLabel(customLabel)) root.querySelector("[data-olegs-qol-etch-save]").disabled = true;
        root.querySelectorAll('input[name="bearer"]').forEach((input) => input.addEventListener("change", () => { selectedBearer = Number(input.value); selectedTarget = null; customSelected = false; if (PASSIVE_CONFIGURATION_IDS.has(contentId)) passiveOptions = { passive: { ...(configuration ?? {}), loreTargets: normalizeLoreTargets(configuration?.loreTargets, candidates[selectedBearer]?.actor ?? null) } }; void render(root); }));
        root.querySelectorAll('input[name="target"]').forEach((input) => input.addEventListener("change", () => { if (input.value === "custom") { customSelected = true; selectedTarget = null; } else { customSelected = false; selectedTarget = Number(input.value); } void render(root); }));
        const refreshSubmitState = () => {
            const save = root.querySelector("[data-olegs-qol-etch-save]");
            if (save) save.disabled = !target || !isValidCustomTargetLabel(customSelected ? customLabel : "valid") || !configurationComplete || (!tracing && usedSlots > maximum);
        };
        root.querySelector("[data-olegs-qol-custom-target]")?.addEventListener("input", (event) => { customLabel = event.currentTarget.value; refreshSubmitState(); });
        root.querySelector("[data-olegs-qol-tilus-language]")?.addEventListener("change", (event) => { const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; passiveOptions = { passive: { ...currentConfiguration, languageSlug: event.currentTarget.value, loreTargets: normalizeLoreTargets(currentConfiguration.loreTargets, bearer?.actor ?? null) } }; refreshSubmitState(); });
        root.querySelectorAll("[data-olegs-qol-passive-lore]").forEach((input) => input.addEventListener("change", () => { const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; const selected = new Set([...root.querySelectorAll("[data-olegs-qol-passive-lore]:checked")].map((entry) => entry.value)); const existing = getLoreStatistics(bearer?.actor).filter((entry) => selected.has(entry.itemId)).map((entry) => ({ type: "existing", itemId: entry.itemId, slug: entry.slug })); passiveOptions = { passive: { ...currentConfiguration, loreTargets: normalizeLoreTargets([...existing, ...currentConfiguration.loreTargets.filter((target) => target.type === "named")], bearer?.actor ?? null) } }; refreshSubmitState(); }));
        root.querySelector("[data-olegs-qol-add-passive-lore]")?.addEventListener("click", () => { const input = root.querySelector("[data-olegs-qol-passive-lore-name]"); const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; const addition = addManualLoreTarget(currentConfiguration.loreTargets, input?.value, bearer?.actor ?? null); if (!addition.accepted) return; passiveOptions = { passive: { ...currentConfiguration, loreTargets: addition.loreTargets } }; if (input) input.value = ""; if (addition.added) void render(root); else input?.focus(); });
        root.querySelectorAll("[data-olegs-qol-remove-passive-lore]").forEach((button) => button.addEventListener("click", () => { const currentConfiguration = getPassiveConfiguration(contentId, passiveOptions, bearer?.actor ?? null) ?? {}; const named = currentConfiguration.loreTargets.filter((target) => target.type === "named"); const index = Number(button.dataset.olegsQolRemovePassiveLore); const removed = named[index]; passiveOptions = { passive: { ...currentConfiguration, loreTargets: currentConfiguration.loreTargets.filter((target) => target !== removed) } }; void render(root); }));
        root.querySelector("[data-olegs-qol-etch-save]")?.addEventListener("click", async () => {
            const detail = customSelected
                ? { contentId, bearerActorUuid: null, bearerTokenUuid: null, targetKind: "custom", targetUuid: null, strikeId: null, targetLabel: customLabel, options: passiveOptions }
                : { contentId, bearerActorUuid: bearer.actor.uuid, bearerTokenUuid: bearer.token?.uuid ?? null, targetKind: target.kind, targetUuid: target.uuid, strikeId: target.strikeId, options: passiveOptions };
            if (await saveApplication(actor, detail, !tracing && usedSlots === maximum ? oldest?.applicationId : null, onBeforeUpdate, applicationState)) { await onChanged?.(actor); await dialog.close(); }
            else { selectedTarget = null; await render(root); }
        });
        fitRunesmithApplicationDialog(dialog, root);
    };
    dialog = new Dialog({ title: localize(tracing ? "confirmTrace" : "confirmEtching"), content: '<div class="olegs-qol-etch-root"></div>', buttons: { cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel") } }, render: (html) => { void render(html?.[0]?.querySelector(".olegs-qol-etch-root") ?? html.querySelector(".olegs-qol-etch-root")); } });
    dialog.render(true);
}

export async function openEtchRunesmithRune(options) {
    return openRunesmithRuneApplication({ ...options, applicationState: "etched" });
}

export async function openTraceRunesmithRune(options) {
    return openRunesmithRuneApplication({ ...options, applicationState: "traced" });
}

export async function configureEtchedRunesmithApplication({ actor, applicationId, onChanged, onBeforeUpdate }) {
    if (!isRunesmith(actor) || !canUpdate(actor) || isRunesmithInActiveCombat(actor)) {
        ui.notifications.error(localize(isRunesmithInActiveCombat(actor) ? "combatUnavailable" : "error.noPermission"));
        return;
    }
    const application = readEtched(actor).find((entry) => entry?.applicationId === applicationId);
    if (!validApplication(application) || !PASSIVE_CONFIGURATION_IDS.has(application.contentId)) {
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
        const complete = isPassiveConfigurationComplete(application.contentId, passiveOptions);
        root.innerHTML = `<div class="olegs-qol-etch"><p><strong>${escapeHtml(record.name)}</strong></p>${passiveConfigurationHtml(application.contentId, actor, bearer, passiveOptions)}<button type="button" class="olegs-qol-etch__submit" data-olegs-qol-etch-configure ${complete ? "" : "disabled"}>${escapeHtml(localize("configure"))}</button></div>`;
        const refreshSubmitState = () => {
            const save = root.querySelector("[data-olegs-qol-etch-configure]");
            if (save) save.disabled = !isPassiveConfigurationComplete(application.contentId, passiveOptions);
        };
        root.querySelector("[data-olegs-qol-tilus-language]")?.addEventListener("change", (event) => {
            const current = getPassiveConfiguration(application.contentId, passiveOptions, bearer) ?? {};
            passiveOptions = { passive: { ...current, languageSlug: event.currentTarget.value, loreTargets: normalizeLoreTargets(current.loreTargets, bearer) } };
            refreshSubmitState();
        });
        root.querySelectorAll("[data-olegs-qol-passive-lore]").forEach((input) => input.addEventListener("change", () => {
            const current = getPassiveConfiguration(application.contentId, passiveOptions, bearer) ?? {};
            const selected = new Set([...root.querySelectorAll("[data-olegs-qol-passive-lore]:checked")].map((entry) => entry.value));
            const existing = getLoreStatistics(bearer).filter((entry) => selected.has(entry.itemId)).map((entry) => ({ type: "existing", itemId: entry.itemId, slug: entry.slug }));
            passiveOptions = { passive: { ...current, loreTargets: normalizeLoreTargets([...existing, ...current.loreTargets.filter((target) => target.type === "named")], bearer) } };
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
            const current = readEtched(actor);
            const index = current.findIndex((entry) => entry?.applicationId === applicationId);
            if (index < 0) {
                ui.notifications.error(localize("error.createFailed"));
                return;
            }
            const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
            flags.applications = {
                ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}),
                etched: current.map((entry, entryIndex) => entryIndex === index ? { ...entry, options: normalizedOptions } : entry),
            };
            try {
                const operationId = foundry.utils.randomID();
                await onBeforeUpdate?.(actor, operationId);
                await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithEtchedUpdate: true, olegsQolOperationId: operationId });
                await onChanged?.(actor);
                await dialog.close();
            } catch (error) {
                console.error("Oleg's QoL | Failed to configure etched rune.", error);
                ui.notifications.error(localize("error.createFailed"));
            }
        });
    };
    dialog = new Dialog({ title: localize("configureEtchedRune"), content: '<div class="olegs-qol-etch-root"></div>', buttons: { cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel") } }, render: (html) => render(html?.[0]?.querySelector(".olegs-qol-etch-root") ?? html.querySelector(".olegs-qol-etch-root")) });
    dialog.render(true);
}

async function displayName(uuid, fallback) {
    const document = await resolveUuid(uuid);
    return document?.name ?? fallback;
}

async function getEtchedBaseCandidates(actor, diacritic, replacingApplicationId = null, applicationState = "etched") {
    const applications = readApplications(actor, applicationState);
    const candidates = [];
    for (const application of applications) {
        if (!validApplication(application)) continue;
        const baseRune = runeRegistry.get(application.contentId);
        if (!baseRune) continue;
        const candidateApplication = application.applicationId === replacingApplicationId
            ? { ...application, diacritic: null }
            : application;
        const compatibilityApplications = application.applicationId === replacingApplicationId
            ? applications.map((entry) => entry?.applicationId === replacingApplicationId ? candidateApplication : entry)
            : applications;
        const compatibility = getDiacriticCompatibility(diacritic, { ...baseRune, ...candidateApplication }, compatibilityApplications);
        if (!compatibility.compatible) continue;
        const bearerActor = await resolveUuid(application.bearerActorUuid);
        candidates.push({
            application,
            baseRune,
            bearer: application.targetKind === "custom" ? localize("custom") : bearerActor?.name ?? localize("missingBearer"),
            targetKind: application.targetKind,
        });
    }
    return candidates;
}

function diacriticChoiceContent(diacritic, candidates, titleKey) {
    const kindLabel = (kind) => ({ creature: localize("body"), item: localize("item"), strike: localize("unarmedAttack") }[kind] ?? localize("target"));
    const rows = candidates.map((candidate) => `<label class="olegs-qol-etch__choice"><input type="radio" name="base-application" value="${escapeHtml(candidate.application.applicationId)}"><img src="${escapeHtml(candidate.baseRune.img)}" alt=""><span><strong>${escapeHtml(candidate.baseRune.name.split(",", 1)[0])}</strong><small>${escapeHtml(localize("bearer"))}: ${escapeHtml(candidate.bearer)} · ${escapeHtml(kindLabel(candidate.targetKind))}</small></span></label>`).join("");
    return `<div class="olegs-qol-etch"><p><strong>${escapeHtml(diacritic.name)}</strong></p><h3>${escapeHtml(localize(titleKey))}</h3><div class="olegs-qol-etch__choices">${rows}</div></div>`;
}

async function updateAttachedDiacritic({ actor, baseApplicationId, diacriticContentId, replacing = false, onChanged, onBeforeUpdate, applicationState = "etched" }) {
    const operationKey = `${actor?.uuid}:${applicationState}:${baseApplicationId}`;
    if (changingDiacritics.has(operationKey)) return false;
    changingDiacritics.add(operationKey);
    try {
        if (!isRunesmith(actor) || !canUpdate(actor) || (applicationState === "etched" && isRunesmithInActiveCombat(actor))) return false;
        const diacritic = runeRegistry.get(diacriticContentId);
        if (!diacritic || diacritic.kind !== "diacritic" || !isDiacriticContentId(diacriticContentId) ||
            !getKnownRunesmithContentIds(actor).has(diacriticContentId) || diacritic.level > (getRunesmithCharacterLevel(actor) ?? 0)) {
            ui.notifications.error(localize("error.createFailed"));
            return false;
        }
        const current = readApplications(actor, applicationState);
        const index = current.findIndex((application) => application?.applicationId === baseApplicationId);
        const application = current[index];
        if (!validApplication(application)) { ui.notifications.error(localize("error.createFailed")); return false; }
        const baseRune = runeRegistry.get(application.contentId);
        if (!baseRune) { ui.notifications.warn(localize("missingRuneData")); return false; }
        if (replacing ? !validAttachedDiacritic(application.diacritic) : validAttachedDiacritic(application.diacritic)) {
            ui.notifications.warn(localize("incompatibleDiacritic"));
            return false;
        }
        const compatibilityApplications = replacing
            ? current.map((entry, entryIndex) => entryIndex === index ? { ...entry, diacritic: null } : entry)
            : current;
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
    const candidates = (await Promise.all(runeRegistry.getByKind("diacritic")
        .filter((record) => record.contentId !== currentId && known.has(record.contentId) && record.level <= level)
        .map(async (record) => ({ record, candidates: await getEtchedBaseCandidates(actor, record, replacing ? baseApplicationId : null, "traced") }))))
        .filter((entry) => entry.candidates.some((candidate) => candidate.application.applicationId === baseApplicationId))
        .map((entry) => entry.record);
    if (!candidates.length) { ui.notifications.warn(localize("noCompatibleKnownDiacritics")); return; }
    const actionKey = replacing ? "replaceDiacritic" : "attachDiacritic";
    const content = `<div class="olegs-qol-etch"><h3>${escapeHtml(localize(actionKey))}</h3><div class="olegs-qol-etch__choices">${candidates.map((record) => `<label class="olegs-qol-etch__choice"><input type="radio" name="diacritic" value="${escapeHtml(record.contentId)}"><img src="${escapeHtml(record.img)}" alt=""><span><strong>${escapeHtml(record.name)}</strong></span></label>`).join("")}</div></div>`;
    const contentId = await choose(localize(actionKey), content, localize(actionKey), (root) => root.querySelector('input[name="diacritic"]:checked')?.value ?? null);
    if (!contentId) return;
    await updateAttachedDiacritic({ actor, baseApplicationId, diacriticContentId: contentId, replacing, onChanged, onBeforeUpdate, applicationState: "traced" });
}

export async function attachTracedRunesmithDiacritic(options) {
    return chooseTracedRunesmithDiacritic({ ...options, replacing: false });
}

export async function replaceTracedRunesmithDiacritic(options) {
    return chooseTracedRunesmithDiacritic({ ...options, replacing: true });
}

export async function removeTracedRunesmithDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate }) {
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
        await onChanged?.(actor);
    } catch (error) {
        console.error("Oleg's QoL | Failed to remove traced rune diacritic.", error);
        ui.notifications.error(localize("error.removeTracedFailed"));
    } finally { changingDiacritics.delete(operationKey); }
}

export async function replaceEtchedRunesmithDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate }) {
    if (!isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
    const application = readEtched(actor).find((entry) => entry?.applicationId === baseApplicationId);
    if (!validApplication(application) || !validAttachedDiacritic(application.diacritic)) { ui.notifications.error(localize("error.createFailed")); return; }
    const currentId = application.diacritic.contentId;
    const known = getKnownRunesmithContentIds(actor);
    const level = getRunesmithCharacterLevel(actor) ?? 0;
    const candidates = (await Promise.all(runeRegistry.getByKind("diacritic").filter((record) => record.contentId !== currentId && known.has(record.contentId) && record.level <= level).map(async (record) => ({ record, candidates: await getEtchedBaseCandidates(actor, record, baseApplicationId) })))).filter((entry) => entry.candidates.some((candidate) => candidate.application.applicationId === baseApplicationId)).map((entry) => entry.record);
    if (!candidates.length) { ui.notifications.warn(localize("noCompatibleKnownDiacritics")); return; }
    const content = `<div class="olegs-qol-etch"><h3>${escapeHtml(localize("replaceDiacritic"))}</h3><div class="olegs-qol-etch__choices">${candidates.map((record) => `<label class="olegs-qol-etch__choice"><input type="radio" name="diacritic" value="${escapeHtml(record.contentId)}"><img src="${escapeHtml(record.img)}" alt=""><span><strong>${escapeHtml(record.name)}</strong></span></label>`).join("")}</div></div>`;
    const contentId = await choose(localize("replaceDiacritic"), content, localize("replaceDiacritic"), (root) => root.querySelector('input[name="diacritic"]:checked')?.value ?? null);
    if (!contentId) return;
    await updateAttachedDiacritic({ actor, baseApplicationId, diacriticContentId: contentId, replacing: true, onChanged, onBeforeUpdate });
}

export async function removeEtchedRunesmithDiacritic({ actor, baseApplicationId, onChanged, onBeforeUpdate }) {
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

export async function getEtchedRunesmithEntries(actor) {
    const known = getKnownRunesmithContentIds(actor);
    const entries = [];
    for (const application of readEtched(actor).slice().sort((left, right) => (left?.sequence ?? 0) - (right?.sequence ?? 0))) {
        if (!validApplication(application)) { warnOnce("Invalid", application?.applicationId ?? "unknown", { actorUuid: actor?.uuid, application }); entries.push({ applicationId: application?.applicationId ?? foundry.utils.randomID(), unknown: true, name: localize("unknownEtchedRune"), bearer: localize("missingBearer"), target: localize("missingTarget") }); continue; }
        const record = runeRegistry.get(application.contentId);
        const isCustomTarget = application.targetKind === "custom";
        const bearerToken = isCustomTarget ? null : await resolveUuid(application.bearerTokenUuid);
        const bearerActor = isCustomTarget ? null : await resolveUuid(application.bearerActorUuid);
        const bearer = isCustomTarget ? localize("custom") : bearerToken?.name ?? bearerActor?.name ?? localize("missingBearer");
        if (!isCustomTarget && !bearerToken && !bearerActor) {
            warnOnce("Missing bearer", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId });
        }
        let target = localize("missingTarget");
        if (isCustomTarget) target = application.targetLabel;
        else if (application.targetKind === "creature") target = localize("body");
        else if (application.targetKind === "strike") {
            target = getPreparedUnarmedStrikes(bearerActor).find((strike) =>
                strike.id === application.strikeId && strike.itemUuid === application.targetUuid
            )?.name ?? localize("missingTarget");
        } else {
            target = await displayName(application.targetUuid, localize("missingTarget"));
        }
        if (!isCustomTarget && target === localize("missingTarget")) {
            warnOnce("Missing target", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId });
        }
        const attached = validAttachedDiacritic(application.diacritic) ? runeRegistry.get(application.diacritic.contentId) : null;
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
            img: attached ? `modules/${MODULE_ID}/assets/icons/runesmith-rune-diacritic.png` : record?.img,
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
            requiresConfiguration: Boolean(record && PASSIVE_CONFIGURATION_IDS.has(application.contentId) && !isPassiveConfigurationComplete(application.contentId, application.options)),
            noLongerKnown: record && !known.has(application.contentId),
            descriptionId: `olegs-qol-etched-description-${application.applicationId}`,
        });
    }
    return entries;
}

export async function getTracedRunesmithEntries(actor) {
    const entries = [];
    for (const application of readTraced(actor).slice().sort((left, right) => (left?.sequence ?? 0) - (right?.sequence ?? 0))) {
        if (!validApplication(application)) {
            warnOnce("Invalid", application?.applicationId ?? "unknown", { actorUuid: actor?.uuid, application });
            entries.push({ applicationId: application?.applicationId ?? foundry.utils.randomID(), unknown: true, name: localize("unknownTracedRune"), target: localize("missingTarget"), descriptionId: `olegs-qol-traced-description-${application?.applicationId ?? foundry.utils.randomID()}` });
            continue;
        }
        const record = runeRegistry.get(application.contentId);
        const bearerActor = application.targetKind === "custom" ? null : await resolveUuid(application.bearerActorUuid);
        let target = localize("missingTarget");
        if (application.targetKind === "custom") target = application.targetLabel;
        else if (application.targetKind === "creature") target = localize("body");
        else if (application.targetKind === "strike") {
            target = getPreparedUnarmedStrikes(bearerActor).find((strike) => strike.id === application.strikeId && strike.itemUuid === application.targetUuid)?.name ?? localize("missingTarget");
        } else target = await displayName(application.targetUuid, localize("missingTarget"));
        const attached = validAttachedDiacritic(application.diacritic) ? runeRegistry.get(application.diacritic.contentId) : null;
        if (application.diacritic && !attached) warnOnce("Missing diacritic", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId, diacritic: application.diacritic });
        entries.push({
            ...application,
            record,
            baseRune: record,
            baseApplicationId: application.applicationId,
            diacritic: application.diacritic && typeof application.diacritic === "object"
                ? { ...application.diacritic, contentId: typeof application.diacritic.contentId === "string" ? application.diacritic.contentId : "", record: attached ?? { name: localize("missingRuneData"), img: "" }, sendCardAria: localize("sendRuneToChatName", { name: attached?.name ?? localize("missingRuneData") }) }
                : null,
            img: attached ? `modules/${MODULE_ID}/assets/icons/runesmith-rune-diacritic-traced.png` : `modules/${MODULE_ID}/assets/icons/runesmith-rune-traced.png`,
            compositeName: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : record?.name ?? localize("unknownTracedRune"),
            name: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : record?.name ?? localize("unknownTracedRune"),
            sendCardAria: attached || application.diacritic
                ? localize("sendCompositeRuneToChat", { name: attached ? getCompositeRuneName(record, attached) ?? localize("missingRuneData") : localize("missingRuneData") })
                : localize("sendRuneToChatName", { name: record?.name ?? localize("unknownTracedRune") }),
            target,
            unknown: !record,
            canAttachDiacritic: Boolean(record && !validAttachedDiacritic(application.diacritic)),
            descriptionId: `olegs-qol-traced-description-${application.applicationId}`,
        });
    }
    return entries;
}

export async function removeTracedRunesmithApplication({ actor, applicationId, onChanged, onBeforeUpdate }) {
    if (removingApplications.has(applicationId)) return;
    if (actor?.type !== "character" || !isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
    const latest = readTraced(actor);
    if (!latest.some((entry) => entry?.applicationId === applicationId)) { ui.notifications.error(localize("error.removeTracedFailed")); return; }
    removingApplications.add(applicationId);
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), traced: latest.filter((entry) => entry?.applicationId !== applicationId) };
    try {
        const operationId = foundry.utils.randomID();
        await onBeforeUpdate?.(actor, operationId);
        await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithApplicationUpdate: "traced", olegsQolOperationId: operationId });
        await onChanged?.(actor);
    } catch (error) {
        console.error("Oleg's QoL | Failed to remove traced rune.", error);
        ui.notifications.error(localize("error.removeTracedFailed"));
    } finally { removingApplications.delete(applicationId); }
}

export async function removeEtchedRunesmithApplication({ actor, applicationId, onChanged, onBeforeUpdate }) {
    if (removingApplications.has(applicationId)) return;
    if (actor?.type !== "character" || !isRunesmith(actor) || !canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
    const application = readEtched(actor).find((entry) => entry?.applicationId === applicationId);
    if (!application) { console.warn("Oleg's QoL | Etched rune removal target is missing.", { actorUuid: actor?.uuid, applicationId }); ui.notifications.error(localize("error.removeFailed")); return; }
    removingApplications.add(applicationId);
    const latest = readEtched(actor);
    if (!latest.some((candidate) => candidate?.applicationId === applicationId)) { removingApplications.delete(applicationId); ui.notifications.error(localize("error.removeFailed")); return; }
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), etched: latest.filter((candidate) => candidate?.applicationId !== applicationId) };
    try { const operationId = foundry.utils.randomID(); await onBeforeUpdate?.(actor, operationId); await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithEtchedUpdate: true, olegsQolOperationId: operationId }); await onChanged?.(actor); }
    catch (error) { console.error("Oleg's QoL | Failed to remove etched rune.", error); ui.notifications.error(localize("error.removeFailed")); }
    finally { removingApplications.delete(applicationId); }
}
