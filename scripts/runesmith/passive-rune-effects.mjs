import { runeRegistry } from "./rune-registry.mjs";
import { getRunesmithCharacterLevel } from "./repertoire-app.mjs";

const MODULE_ID = "olegs-qol";
const FLAG_KEY = "passiveRuneEffect";
const SUPPORTED_CONTENT_IDS = new Set([
    "runesmith.rune.ledria",
    "runesmith.rune.rehgog",
    "runesmith.rune.holtrik",
]);

function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readApplications(sourceActor) {
    const applications = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.etched;
    return Array.isArray(applications) ? applications : [];
}

function getPassiveFlags(effect) {
    return effect?.flags?.[MODULE_ID]?.[FLAG_KEY] ?? null;
}

function isPassiveEffect(effect) {
    const flags = getPassiveFlags(effect);
    return effect?.type === "effect" && isObject(flags) && typeof flags.applicationId === "string";
}

function isSupportedApplication(application) {
    return isObject(application) && typeof application.applicationId === "string" &&
        SUPPORTED_CONTENT_IDS.has(application.contentId);
}

function getRunesmithLevel(actor) {
    return getRunesmithCharacterLevel(actor) ?? 1;
}

function lediraBonus(sourceActor) {
    const level = getRunesmithLevel(sourceActor);
    return level >= 17 ? 3 : level >= 9 ? 2 : 1;
}

async function resolveUuid(uuid) {
    if (typeof uuid !== "string" || !uuid) return null;
    try {
        return await fromUuid(uuid);
    } catch {
        return null;
    }
}

async function resolveCarrier(application) {
    if (!isSupportedApplication(application) || application.targetKind === "custom") return null;

    if (application.targetKind === "creature") {
        const actor = await resolveUuid(application.targetUuid);
        return actor?.documentName === "Actor" ? { actor, item: null } : null;
    }

    if (application.targetKind !== "item") return null;
    const item = await resolveUuid(application.targetUuid);
    const actor = item?.actor ?? null;
    if (item?.documentName !== "Item" || actor?.documentName !== "Actor") return null;

    if (application.contentId === "runesmith.rune.holtrik" && item.type !== "shield") return null;
    return { actor, item };
}

function effectNameKey(contentId) {
    return {
        "runesmith.rune.ledria": "Runesmith.passiveEffects.ledriaName",
        "runesmith.rune.rehgog": "Runesmith.passiveEffects.rehgogName",
        "runesmith.rune.holtrik": "Runesmith.passiveEffects.holtrikName",
    }[contentId] ?? null;
}

function buildRules(application, sourceActor) {
    switch (application.contentId) {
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
        default:
            return [];
    }
}

function buildDescription(application, sourceActor, carrier, localize) {
    switch (application.contentId) {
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
        default:
            return "";
    }
}

function buildEffectSource({ sourceActor, application, carrier, record, localize }) {
    const nameKey = effectNameKey(application.contentId);
    const flags = {
        applicationId: application.applicationId,
        contentId: application.contentId,
        sourceActorUuid: sourceActor.uuid,
        ...(carrier.item ? { itemId: carrier.item.id } : {}),
    };
    return {
        name: localize(nameKey),
        type: "effect",
        img: record.img,
        system: {
            description: {
                value: buildDescription(application, sourceActor, carrier, localize),
                gm: "",
            },
            rules: buildRules(application, sourceActor),
            slug: `effect-${application.contentId.replaceAll(".", "-")}`,
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: { [MODULE_ID]: { [FLAG_KEY]: flags } },
    };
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

function getAllPassiveEffects() {
    return [...(game.actors ?? [])].flatMap((actor) =>
        [...(actor.items ?? [])].filter(isPassiveEffect).map((effect) => ({ actor, effect }))
    );
}

function planOperation(operations, type, actor, effect = null, source = null) {
    operations.push({ type, actor, effect, source });
}

async function buildSynchronizationPlan(sourceActor, applicationId, localize) {
    const knownApplicationIds = new Set(readApplications(sourceActor)
        .filter((application) => typeof application?.applicationId === "string")
        .map((application) => application.applicationId));
    const applications = readApplications(sourceActor).filter((application) =>
        isSupportedApplication(application) && (!applicationId || application.applicationId === applicationId)
    );
    const desired = new Map();
    for (const application of applications) {
        const carrier = await resolveCarrier(application);
        const record = runeRegistry.get(application.contentId);
        if (!carrier || !record) continue;
        desired.set(application.applicationId, {
            actor: carrier.actor,
            source: buildEffectSource({ sourceActor, application, carrier, record, localize }),
        });
    }

    const current = getAllPassiveEffects().filter(({ effect }) => {
        const flags = getPassiveFlags(effect);
        const belongsToSource = flags.sourceActorUuid === sourceActor.uuid ||
            (!flags.sourceActorUuid && knownApplicationIds.has(flags.applicationId));
        return belongsToSource && (!applicationId || flags.applicationId === applicationId);
    });
    const operations = [];
    const seen = new Set();
    for (const { actor, effect } of current) {
        const applicationKey = getPassiveFlags(effect).applicationId;
        const target = desired.get(applicationKey);
        if (!target || target.actor.uuid !== actor.uuid || seen.has(applicationKey)) {
            planOperation(operations, "delete", actor, effect);
            continue;
        }
        seen.add(applicationKey);
        if (!effectMatches(effect, target.source)) planOperation(operations, "update", actor, effect, target.source);
    }
    for (const [applicationKey, target] of desired) {
        if (!seen.has(applicationKey)) planOperation(operations, "create", target.actor, null, target.source);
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
        else if (operation.type === "update") group.updates.push({ _id: operation.effect.id, ...operation.source });
        else group.deletes.push(operation.effect.id);
    }
    for (const [actor, group] of grouped) {
        if (group.deletes.length) await actor.deleteEmbeddedDocuments("Item", group.deletes);
        if (group.updates.length) await actor.updateEmbeddedDocuments("Item", group.updates);
        if (group.creates.length) await actor.createEmbeddedDocuments("Item", group.creates);
    }
}

export async function synchronizePassiveRuneEffects({ sourceActor, applicationId = null, localize, user = game.user, force = false } = {}) {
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

export async function reconcilePassiveRuneEffects({ localize } = {}) {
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
