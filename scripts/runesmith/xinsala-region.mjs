const MODULE_ID = "olegs-qol";
const CONTENT_ID = "runesmith.rune.xinsala";
const REGION_FLAG = "xinsalaRegion";
const PASSIVE_FLAG = "xinsalaPassive";
const INVOCATION_FLAG = "xinsalaInvocation";
const synchronizationLocks = new Map();

function localize(key, data = {}) { return game.i18n.format(`OLEGSQOL.Runesmith.${key}`, data); }
function isObject(value) { return Boolean(value) && typeof value === "object" && !Array.isArray(value); }
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>\"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" })[character]);
}
function applications(actor) {
    const value = actor?.flags?.[MODULE_ID]?.runesmith?.applications;
    return ["etched", "traced"].flatMap((placement) => (Array.isArray(value?.[placement]) ? value[placement] : [])
        .filter((application) => application?.contentId === CONTENT_ID)
        .map((application) => ({ application, placement })));
}

export function isXinsalaApplication(application) { return application?.contentId === CONTENT_ID; }
export function getXinsalaRegionUuid(application) {
    const uuid = application?.options?.xinsala?.regionUuid;
    return typeof uuid === "string" && uuid ? uuid : null;
}
export function getXinsalaRegionFlags(region) { return region?.flags?.[MODULE_ID]?.[REGION_FLAG] ?? null; }

async function resolveRegion(application, { sourceActorUuid = null, placement = null } = {}) {
    const uuid = getXinsalaRegionUuid(application);
    if (uuid) {
        try {
            const region = await fromUuid(uuid);
            if (region?.documentName === "Region") return region;
        } catch { /* Fall back to the stable Region application flags below. */ }
    }
    // Applications created before the Region UUID was retained have no direct
    // link. The Region's immutable source/application flags are the safe
    // recovery path; all fields must agree before it is reused.
    for (const scene of game.scenes ?? []) {
        for (const region of scene.regions ?? []) {
            const flags = getXinsalaRegionFlags(region);
            if (flags?.contentId !== CONTENT_ID || flags?.applicationId !== application?.applicationId ||
                (sourceActorUuid && flags.sourceActorUuid !== sourceActorUuid) ||
                (placement && flags.placement !== placement)) continue;
            return region;
        }
    }
    return null;
}

function tokenInside(region, token) {
    const point = token?.object?.center ?? token?.center;
    if (!point) return false;
    const elevation = Number(token.elevation ?? token.document?.elevation ?? 0);
    const object = region.object ?? canvas.regions?.get?.(region.id) ?? null;
    for (const candidate of [object, region]) {
        if (typeof candidate?.testPoint !== "function") continue;
        // Region placeables and Region documents can use different coordinate
        // spaces. A negative result from one is not authoritative if the other
        // public surface can still establish that the token is inside.
        try { if (candidate.testPoint(point, elevation)) return true; }
        catch { /* Try the next public Region surface. */ }
    }
    return false;
}

function isRecipient(sourceActor, actor) {
    return actor?.uuid === sourceActor?.uuid || Boolean(sourceActor?.isAllyOf?.(actor));
}

export function getXinsalaRecipients(region, sourceActor) {
    const recipients = new Map();
    for (const token of region?.parent?.tokens ?? []) {
        const actor = token?.actor;
        if (actor?.documentName !== "Actor" || !isRecipient(sourceActor, actor) || !tokenInside(region, token)) continue;
        recipients.set(actor.uuid, actor);
    }
    return [...recipients.values()];
}

function effectMatches(effect, flag, expected) {
    const value = effect?.flags?.[MODULE_ID]?.[flag];
    return effect?.type === "effect" && value?.sourceActorUuid === expected.sourceActorUuid &&
        value?.applicationId === expected.applicationId && value?.contentId === CONTENT_ID;
}

async function deleteEmbeddedItemsSafely(actor, ids) {
    const current = [...new Set(ids)].filter((id) => actor?.items?.has(id));
    if (!current.length) return;
    try { await actor.deleteEmbeddedDocuments("Item", current); }
    catch (error) {
        // Region hooks, application updates, and PF2e GrantItem cascading can
        // all reach the same Xinsala cleanup. A document already removed by
        // one of those paths is the successful final state, not an error.
        if (current.some((id) => actor?.items?.has(id))) throw error;
    }
}

function passiveSource({ sourceActor, application }) {
    return {
        name: localize("xinsalaPassiveEffectName"), type: "effect", img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: { value: localize("xinsalaPassiveEffectDescription"), gm: "" },
            rules: [
                { key: "FlatModifier", selector: "ac", slug: "xinsala-magic-ac", type: "status", value: 1, predicate: ["origin:trait:magical"] },
                { key: "FlatModifier", selector: "saving-throw", slug: "xinsala-magic-save", type: "status", value: 1, predicate: ["origin:trait:magical"] },
                { key: "Resistance", type: "all", value: 10, predicate: ["origin:trait:magical"] },
            ], slug: null, level: { value: 17 }, traits: { value: ["magical", "rune"], otherTags: [] },
            duration: { value: -1, unit: "unlimited", expiry: null, sustained: false }, tokenIcon: { show: true },
            unidentified: false, fromSpell: false, badge: null, context: { origin: { actor: sourceActor.uuid } },
        },
        flags: { [MODULE_ID]: { [PASSIVE_FLAG]: { sourceActorUuid: sourceActor.uuid, applicationId: application.applicationId, contentId: CONTENT_ID } } },
    };
}

async function deleteEffects({ sourceActorUuid, applicationId, flag = PASSIVE_FLAG }) {
    for (const actor of game.actors ?? []) {
        const ids = [...(actor.items ?? [])].filter((effect) => effectMatches(effect, flag, { sourceActorUuid, applicationId })).map((effect) => effect.id);
        await deleteEmbeddedItemsSafely(actor, ids);
    }
}

async function synchronizeXinsalaApplicationNow({ sourceActor, application, placement = null }) {
    if (!isXinsalaApplication(application) || sourceActor?.documentName !== "Actor") return { ok: false, code: "invalid-xinsala" };
    const region = await resolveRegion(application, { sourceActorUuid: sourceActor.uuid, placement });
    const expected = new Set(region ? getXinsalaRecipients(region, sourceActor).map((actor) => actor.uuid) : []);
    for (const actor of game.actors ?? []) {
        const effects = [...(actor.items ?? [])].filter((effect) => effectMatches(effect, PASSIVE_FLAG, { sourceActorUuid: sourceActor.uuid, applicationId: application.applicationId }));
        if (!expected.has(actor.uuid)) {
            if (effects.length) await deleteEffects({ sourceActorUuid: sourceActor.uuid, applicationId: application.applicationId });
        } else if (!effects.length) await actor.createEmbeddedDocuments("Item", [passiveSource({ sourceActor, application })]);
        else if (effects.length > 1) await deleteEmbeddedItemsSafely(actor, effects.slice(1).map((effect) => effect.id));
    }
    return { ok: true };
}

export async function synchronizeXinsalaApplication({ sourceActor, application, placement = null }) {
    if (!isXinsalaApplication(application) || sourceActor?.documentName !== "Actor") return { ok: false, code: "invalid-xinsala" };
    const key = `${sourceActor.uuid}:${application.applicationId}`;
    const pending = synchronizationLocks.get(key);
    if (pending) return pending;
    const operation = synchronizeXinsalaApplicationNow({ sourceActor, application, placement });
    synchronizationLocks.set(key, operation);
    try { return await operation; }
    finally { if (synchronizationLocks.get(key) === operation) synchronizationLocks.delete(key); }
}

export async function synchronizeAllXinsalaRegions() {
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return { ok: false, code: "not-active-gm" };
    const expected = new Set();
    for (const sourceActor of game.actors ?? []) {
        for (const { application, placement } of applications(sourceActor)) {
            expected.add(`${sourceActor.uuid}:${application.applicationId}`);
            await synchronizeXinsalaApplication({ sourceActor, application, placement });
        }
    }
    for (const actor of game.actors ?? []) {
        const stale = [...(actor.items ?? [])].filter((effect) => {
            const flag = effect?.flags?.[MODULE_ID]?.[PASSIVE_FLAG];
            return effect.type === "effect" && flag?.contentId === CONTENT_ID && !expected.has(`${flag.sourceActorUuid}:${flag.applicationId}`);
        }).map((effect) => effect.id);
        await deleteEmbeddedItemsSafely(actor, stale);
    }
    return { ok: true };
}

export async function cleanupXinsalaApplication({ sourceActor, application, placement = null, deleteRegion = true }) {
    if (!isXinsalaApplication(application) || sourceActor?.documentName !== "Actor") return { ok: true };
    const region = deleteRegion ? await resolveRegion(application, { sourceActorUuid: sourceActor.uuid, placement }) : null;
    // Remove recipient Effects before the Region. Deleting the Region emits a
    // hook that reconciles its recipients; reversing this order makes the hook
    // race this explicit cleanup for the same embedded Items.
    await deleteEffects({ sourceActorUuid: sourceActor.uuid, applicationId: application.applicationId });
    if (region?.parent?.deleteEmbeddedDocuments) await region.parent.deleteEmbeddedDocuments("Region", [region.id]);
    return { ok: true };
}

function invocationSource(sourceActor, application) {
    return {
        name: localize("xinsalaInvocationEffectName"), type: "effect", img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: { value: localize("xinsalaInvocationEffectDescription"), gm: "" },
            rules: [
                { key: "FlatModifier", selector: "all-speeds", slug: "xinsala-invocation-speed", type: "status", value: 20 },
                // Use the system condition, rather than only the Quickened
                // rule element, so the effect has a visible linked child which
                // PF2e cascades away when Xinsala Invocation is removed.
                { key: "GrantItem", uuid: "Compendium.pf2e.conditionitems.Item.nlCjDvLMf2EkV2dl", flag: "xinsalaQuickened", allowDuplicate: true, onDeleteActions: { granter: "cascade" } },
            ], slug: null, level: { value: 17 }, traits: { value: ["healing", "vitality", "magical"], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false }, tokenIcon: { show: true },
            unidentified: false, fromSpell: false, badge: null, context: { origin: { actor: sourceActor.uuid } },
        },
        flags: { [MODULE_ID]: { [INVOCATION_FLAG]: { sourceActorUuid: sourceActor.uuid, applicationId: application.applicationId, contentId: CONTENT_ID } } },
    };
}

export async function createXinsalaInvocationMessage({ sourceActor, runeUuid, placement, applicationId = null, name = null }) {
    const title = escapeHtml(name || localize("xinsalaInvocationCardTitle"));
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${title}</h2>${localize("xinsalaInvocationDescription")}</article>`,
        flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid, contentId: CONTENT_ID, placement, applicationId } } },
    });
}

async function consumeApplication(sourceActor, application, placement) {
    const flags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    const current = Array.isArray(flags.applications?.[placement]) ? flags.applications[placement] : [];
    flags.applications = { ...(isObject(flags.applications) ? flags.applications : {}), [placement]: current.filter((entry) => entry?.applicationId !== application.applicationId) };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: flags }, { olegsQolRunesmithInvocation: "xinsala", olegsQolOperationId: foundry.utils.randomID() });
}

export async function invokeXinsalaAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user || contentId !== CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-xinsala-invocation" };
    const sourceActor = await fromUuid(sourceActorUuid);
    const application = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement]?.find((entry) => entry?.applicationId === applicationId && entry?.contentId === CONTENT_ID) ?? null;
    if (sourceActor?.documentName !== "Actor" || !application) return { ok: false, code: "xinsala-application-unavailable" };
    const region = await resolveRegion(application, { sourceActorUuid, placement });
    const flags = getXinsalaRegionFlags(region);
    if (!region || flags?.sourceActorUuid !== sourceActor.uuid || flags?.applicationId !== applicationId || flags?.placement !== placement || flags?.contentId !== CONTENT_ID) return { ok: false, code: "xinsala-region-unavailable" };
    const recipients = getXinsalaRecipients(region, sourceActor);
    const created = [];
    try {
        for (const actor of recipients) {
            const [effect] = await actor.createEmbeddedDocuments("Item", [invocationSource(sourceActor, application)]);
            if (effect) created.push({ actor, id: effect.id });
        }
        await createXinsalaInvocationMessage({ sourceActor, runeUuid, placement, applicationId });
        await cleanupXinsalaApplication({ sourceActor, application, placement });
        await consumeApplication(sourceActor, application, placement);
        return { ok: true, recipients: recipients.length };
    } catch (error) {
        for (const { actor, id } of created) await deleteEmbeddedItemsSafely(actor, [id]);
        console.error("Oleg's QoL | Xinsala invocation failed.", error);
        return { ok: false, code: "xinsala-invocation-failed" };
    }
}
