import { runeRegistry } from "./rune-registry.mjs";
import { getKnownRunesmithContentIds, getRunesmithCharacterLevel } from "./repertoire-app.mjs";
import { getEtchTargetProfile, validateEtchTargetProfiles } from "./etch-target-profiles.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.Runesmith";
const RUNESMITH_CLASS_SLUG = "runesmith";
const warned = new Set();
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
        record?.kind === "rune" && record.level <= (getRunesmithCharacterLevel(actor) ?? 0) &&
        getKnownRunesmithContentIds(actor).has(record.contentId) &&
        profile?.targetKinds?.some((kind) => kind !== "unoccupied-square"));
}

function readEtched(actor) {
    const etched = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.etched;
    return Array.isArray(etched) ? etched : [];
}

function validApplication(application) {
    return application && typeof application === "object" && !Array.isArray(application) &&
        typeof application.applicationId === "string" && typeof application.contentId === "string" &&
        Number.isInteger(application.sequence) && typeof application.bearerActorUuid === "string" &&
        ["creature", "item", "strike"].includes(application.targetKind) &&
        (application.targetUuid === null || typeof application.targetUuid === "string") &&
        (application.strikeId === null || typeof application.strikeId === "string");
}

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

function matchesDamageRequirement(profile, source) {
    const required = profile.damageTypesAny;
    if (!required) return true;
    const types = getPossibleDamageTypes(source);
    return required.some((type) => types.has(type));
}

function isPhysicalItem(item) {
    return item?.isOfType?.("physical") ??
        ["armor", "shield", "weapon", "equipment", "consumable", "treasure", "backpack", "book"].includes(item?.type);
}

function getPreparedUnarmedStrikes(actor) {
    const actions = Array.isArray(actor?.system?.actions) ? actor.system.actions : [];
    return actions.flatMap((strike, index) => {
        if (strike?.type && strike.type !== "strike") return [];
        if (strike?.ready === false) return [];
        const item = strike.item;
        const traits = item?.traits ?? item?.system?.traits?.value ?? strike.traits ?? [];
        const unarmed = strike.category === "unarmed" || item?.category === "unarmed" || item?.system?.category === "unarmed" ||
            Array.from(traits).some((trait) => (typeof trait === "string" ? trait : trait?.slug) === "unarmed");
        if (!unarmed) return [];
        const identifier = item?.uuid ?? item?.id ?? strike.slug;
        if (typeof identifier !== "string" || !identifier) {
            console.warn("Oleg's QoL | Prepared unarmed strike has no stable identifier.", { actorUuid: actor?.uuid, index, strike });
            return [];
        }
        return [{ id: identifier, name: strike.label ?? item?.name ?? strike.name ?? strike.slug, img: item?.img ?? strike.img ?? actor.img, itemUuid: item?.uuid ?? null, traits, strike }];
    });
}

function getApplicationTargets(actor, profile) {
    const targets = [];
    if (profile.targetKinds.includes("creature")) {
        targets.push({ kind: "creature", uuid: actor.uuid, strikeId: null, name: localize("body"), img: actor.img, reason: profile.willing ? localize("willingCreatureReminder") : "" });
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
        if (matches && matchesDamageRequirement(profile, item)) targets.push({ kind: "item", uuid: item.uuid, strikeId: null, name: item.name, img: item.img, reason: localize("item") });
    }
    if (profile.targetKinds.includes("unarmed")) {
        for (const strike of getPreparedUnarmedStrikes(actor)) {
            if (matchesDamageRequirement(profile, strike.strike)) targets.push({ kind: "strike", uuid: strike.itemUuid, strikeId: strike.id, name: strike.name, img: strike.img, reason: localize("unarmedAttack") });
        }
    }
    if (targets.length) return { targets, unavailable: null };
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

function bearerCandidates(sourceActor) {
    const candidates = new Map();
    const add = (actor, token, source) => {
        if (!actor?.uuid || candidates.has(actor.uuid)) return;
        candidates.set(actor.uuid, { actor, token, source });
    };
    add(sourceActor, null, "self");
    for (const party of sourceActor.parties ?? []) {
        if (!party?.isOfType?.("party")) continue;
        for (const member of party.members ?? []) add(member, null, "party");
    }
    for (const target of game.user?.targets ?? []) {
        const actor = target?.actor;
        if (!actor || !isAlly(sourceActor, actor)) continue;
        const existing = candidates.get(actor.uuid);
        if (existing) existing.token = target.document ?? target;
        else add(actor, target.document ?? target, "target");
    }
    return [...candidates.values()];
}

function getDialog() {
    return foundry.appv1?.api?.Dialog ?? globalThis.Dialog ?? null;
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

async function validateNewApplication(sourceActor, contentId, bearerActorUuid, bearerTokenUuid, targetKind, targetUuid, strikeId) {
    if (!isRunesmith(sourceActor) || !canUpdate(sourceActor)) return { error: "noPermission" };
    if (isRunesmithInActiveCombat(sourceActor)) return { error: "combatUnavailable" };
    const record = runeRegistry.get(contentId);
    const maximum = getEtchedRunesMaximum(sourceActor);
    if (!record || record.kind !== "rune" || record.level > (getRunesmithCharacterLevel(sourceActor) ?? 0) || !getKnownRunesmithContentIds(sourceActor).has(contentId) || maximum === null) return { error: "createFailed" };
    const bearer = await resolveUuid(bearerActorUuid);
    if (!bearer?.uuid) return { error: "createFailed" };
    if (bearerTokenUuid) {
        const bearerToken = await resolveUuid(bearerTokenUuid);
        if (bearerToken?.actor?.uuid !== bearer.uuid) return { error: "createFailed" };
    }
    const permitted = bearerCandidates(sourceActor).some((candidate) => candidate.actor.uuid === bearer.uuid);
    if (!permitted) return { error: "createFailed" };
    const profile = getEtchTargetProfile(contentId);
    if (!profile || !validateEtchTargetProfiles(runeRegistry.getAll())) { console.warn("Oleg's QoL | Invalid etched rune target profile.", { contentId, usage: record.usage }); return { error: "createFailed" }; }
    const options = getApplicationTargets(bearer, profile).targets;
    const target = options.find((option) => option.kind === targetKind && option.uuid === targetUuid && option.strikeId === strikeId);
    if (!target) return { error: "createFailed" };
    return { record, maximum, bearer, target, bearerTokenUuid: bearerTokenUuid ?? null };
}

function nextSequence(applications) {
    return applications.reduce((maximum, application) => Math.max(maximum, Number.isInteger(application?.sequence) ? application.sequence : 0), 0) + 1;
}

async function saveApplication(actor, details, replaceId = null, onBeforeUpdate) {
    const validation = await validateNewApplication(actor, details.contentId, details.bearerActorUuid, details.bearerTokenUuid, details.targetKind, details.targetUuid, details.strikeId);
    if (validation.error) { ui.notifications.error(localize(`error.${validation.error}`)); return false; }
    const current = readEtched(actor);
    if (current.length > validation.maximum) { ui.notifications.warn(localize("maximumEtchedRunesReached")); return false; }
    if (replaceId) {
        const oldest = current.filter(validApplication).sort((left, right) => left.sequence - right.sequence)[0];
        if (current.length !== validation.maximum || oldest?.applicationId !== replaceId) {
            ui.notifications.error(localize("error.createFailed"));
            return false;
        }
    } else if (current.length >= validation.maximum) { ui.notifications.warn(localize("maximumEtchedRunesReached")); return false; }
    const applications = current.filter((application) => application?.applicationId !== replaceId);
    applications.push({ applicationId: foundry.utils.randomID(), contentId: details.contentId, sequence: nextSequence(current), bearerActorUuid: validation.bearer.uuid, bearerTokenUuid: validation.bearerTokenUuid, targetKind: details.targetKind, targetUuid: details.targetUuid, strikeId: details.strikeId, options: {} });
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), etched: applications };
    try { const operationId = foundry.utils.randomID(); await onBeforeUpdate?.(actor, operationId); await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithEtchedUpdate: true, olegsQolOperationId: operationId }); return true; }
    catch (error) { console.error("Oleg's QoL | Failed to save etched rune.", error); ui.notifications.error(localize("error.createFailed")); return false; }
}

export async function openEtchRunesmithRune({ actor, contentId, onChanged, onBeforeUpdate }) {
    const record = runeRegistry.get(contentId);
    if (!isRunesmith(actor) || !canUpdate(actor) || !record || record.kind !== "rune" || record.level > (getRunesmithCharacterLevel(actor) ?? 0) || !getKnownRunesmithContentIds(actor).has(contentId)) { ui.notifications.error(localize("error.createFailed")); return; }
    if (isRunesmithInActiveCombat(actor)) { ui.notifications.warn(localize("combatUnavailable")); return; }
    const profile = getEtchTargetProfile(contentId);
    if (!profile || !validateEtchTargetProfiles(runeRegistry.getAll())) { console.warn("Oleg's QoL | Invalid etched rune target profile.", { contentId, usage: record.usage }); ui.notifications.error(localize("error.createFailed")); return; }
    const candidates = bearerCandidates(actor).map((candidate, index) => ({ ...candidate, ...getApplicationTargets(candidate.actor, profile), index }));
    const Dialog = getDialog();
    if (!Dialog) { ui.notifications.error(game.i18n.localize("OLEGSQOL.common.dialogUnavailable")); return; }
    let selectedBearer = null;
    let selectedTarget = null;
    let dialog;
    const render = async (root) => {
        const current = readEtched(actor);
        const maximum = getEtchedRunesMaximum(actor) ?? 0;
        const bearer = candidates[selectedBearer];
        const target = bearer?.targets?.[selectedTarget];
        const oldest = current.filter(validApplication).sort((left, right) => left.sequence - right.sequence)[0];
        const rows = candidates.map((candidate) => `<label class="olegs-qol-etch__choice ${candidate.targets.length ? "" : "is-disabled"}"><input type="radio" name="bearer" value="${candidate.index}" ${candidate.targets.length ? "" : "disabled"} ${selectedBearer === candidate.index ? "checked" : ""}><img src="${escapeHtml(candidate.actor.img)}" alt=""><span><strong>${escapeHtml(candidate.actor.name)}</strong><small>${escapeHtml(localize(candidate.source))} — ${escapeHtml(candidate.targets.length ? `${candidate.targets.length} ${localize("validTargets")}` : candidate.unavailable ?? localize("noValidApplicationTargets"))}</small></span></label>`).join("");
        const targets = bearer?.targets?.map((entry, index) => `<label class="olegs-qol-etch__choice"><input type="radio" name="target" value="${index}" ${selectedTarget === index ? "checked" : ""}><img src="${escapeHtml(entry.img)}" alt=""><span><strong>${escapeHtml(entry.name)}</strong><small>${escapeHtml(entry.reason)}</small></span></label>`).join("") ?? "";
        root.innerHTML = `<div class="olegs-qol-etch"><p><strong>${escapeHtml(record.name)}</strong></p><div class="olegs-qol-etch__columns"><section><h3>${escapeHtml(localize("chooseBearer"))}</h3><div class="olegs-qol-etch__choices">${rows}</div></section><section><h3>${escapeHtml(localize("chooseApplicationTarget"))}</h3><div class="olegs-qol-etch__choices">${targets || `<p>${escapeHtml(localize("noValidApplicationTargets"))}</p>`}</div></section></div><p>${escapeHtml(localize("bearer"))}: ${escapeHtml(bearer?.actor.name ?? "—")}<br>${escapeHtml(localize("target"))}: ${escapeHtml(target?.name ?? "—")}<br>${escapeHtml(localize("etchedRunesCount", { current: current.length, maximum }))}</p>${current.length === maximum && oldest ? `<p class="olegs-qol-etch__warning">${escapeHtml(localize("oldestRuneWillFade"))}</p>` : ""}<p><small>${escapeHtml(localize("etchingTimeReminder"))}</small></p><button type="button" data-olegs-qol-etch-save ${!target || current.length > maximum ? "disabled" : ""}>${escapeHtml(current.length === maximum ? localize("replaceOldestAndEtch") : localize("etch"))}</button></div>`;
        root.querySelectorAll('input[name="bearer"]').forEach((input) => input.addEventListener("change", () => { selectedBearer = Number(input.value); selectedTarget = null; void render(root); }));
        root.querySelectorAll('input[name="target"]').forEach((input) => input.addEventListener("change", () => { selectedTarget = Number(input.value); void render(root); }));
        root.querySelector("[data-olegs-qol-etch-save]")?.addEventListener("click", async () => {
            const detail = { contentId, bearerActorUuid: bearer.actor.uuid, bearerTokenUuid: bearer.token?.uuid ?? null, targetKind: target.kind, targetUuid: target.uuid, strikeId: target.strikeId };
            if (await saveApplication(actor, detail, current.length === maximum ? oldest?.applicationId : null, onBeforeUpdate)) { await onChanged?.(actor); await dialog.close(); }
            else { selectedTarget = null; await render(root); }
        });
    };
    dialog = new Dialog({ title: localize("confirmEtching"), content: '<div class="olegs-qol-etch-root"></div>', buttons: { cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel") } }, render: (html) => { void render(html?.[0]?.querySelector(".olegs-qol-etch-root") ?? html.querySelector(".olegs-qol-etch-root")); } });
    dialog.render(true);
}

async function displayName(uuid, fallback) {
    const document = await resolveUuid(uuid);
    return document?.name ?? fallback;
}

export async function getEtchedRunesmithEntries(actor) {
    const known = getKnownRunesmithContentIds(actor);
    const entries = [];
    for (const application of readEtched(actor).slice().sort((left, right) => (left?.sequence ?? 0) - (right?.sequence ?? 0))) {
        if (!validApplication(application)) { warnOnce("Invalid", application?.applicationId ?? "unknown", { actorUuid: actor?.uuid, application }); entries.push({ applicationId: application?.applicationId ?? foundry.utils.randomID(), unknown: true, name: localize("unknownEtchedRune"), bearer: localize("missingBearer"), target: localize("missingTarget") }); continue; }
        const record = runeRegistry.get(application.contentId);
        const bearerToken = await resolveUuid(application.bearerTokenUuid);
        const bearerActor = await resolveUuid(application.bearerActorUuid);
        const bearer = bearerToken?.name ?? bearerActor?.name ?? localize("missingBearer");
        if (!bearerToken && !bearerActor) {
            warnOnce("Missing bearer", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId });
        }
        let target = localize("missingTarget");
        if (application.targetKind === "creature") target = localize("body");
        else if (application.targetKind === "strike") {
            target = getPreparedUnarmedStrikes(bearerActor).find((strike) =>
                strike.id === application.strikeId
            )?.name ?? localize("missingTarget");
        } else {
            target = await displayName(application.targetUuid, localize("missingTarget"));
        }
        if (target === localize("missingTarget")) {
            warnOnce("Missing target", application.applicationId, { actorUuid: actor?.uuid, applicationId: application.applicationId });
        }
        entries.push({ ...application, record, img: record?.img, name: record?.name ?? localize("unknownEtchedRune"), traitsText: record?.traits?.join(", ") ?? "", bearer, target, unknown: !record, noLongerKnown: record && !known.has(application.contentId), descriptionId: `olegs-qol-etched-description-${application.applicationId}` });
    }
    return entries;
}

export async function removeEtchedRunesmithApplication({ actor, applicationId, onChanged, onBeforeUpdate }) {
    if (!canUpdate(actor)) { ui.notifications.error(localize("error.noPermission")); return; }
    const application = readEtched(actor).find((entry) => entry?.applicationId === applicationId);
    if (!application) return;
    const entries = await getEtchedRunesmithEntries(actor);
    const entry = entries.find((candidate) => candidate.applicationId === applicationId);
    const confirmed = await choose(localize("removeEtchedRune"), `<div class="olegs-qol-etch"><p>${escapeHtml(entry?.name ?? localize("unknownEtchedRune"))}</p><p>${escapeHtml(localize("bearer"))}: ${escapeHtml(entry?.bearer ?? localize("missingBearer"))}<br>${escapeHtml(localize("target"))}: ${escapeHtml(entry?.target ?? localize("missingTarget"))}</p></div>`, localize("remove"), () => true);
    if (!confirmed || !canUpdate(actor)) return;
    const latest = readEtched(actor);
    if (!latest.some((candidate) => candidate?.applicationId === applicationId)) return;
    const flags = foundry.utils.deepClone(actor.flags?.[MODULE_ID]?.runesmith ?? {});
    flags.applications = { ...(flags.applications && typeof flags.applications === "object" ? flags.applications : {}), etched: latest.filter((candidate) => candidate?.applicationId !== applicationId) };
    try { const operationId = foundry.utils.randomID(); await onBeforeUpdate?.(actor, operationId); await actor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithEtchedUpdate: true, olegsQolOperationId: operationId }); await onChanged?.(actor); }
    catch (error) { console.error("Oleg's QoL | Failed to remove etched rune.", error); ui.notifications.error(localize("error.removeFailed")); }
}
