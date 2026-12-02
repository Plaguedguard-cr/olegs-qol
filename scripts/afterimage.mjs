import { executeAuthorityAsGM } from "./authority/socketlib-authority.mjs";
import { isPF2eSpellCastMessage } from "./compat/pf2e-spell-cast.mjs";
import { moveTokenToTeleportDestination, runWarpPathDirectTeleport, validateDirectTeleportDestination } from "./warp-path.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL";
export const AFTERIMAGE_FEAT_SLUG = "afterimage";
export const AFTERIMAGE_FLAG = "afterimage";
export const AFTERIMAGE_EFFECT_SLUG = "olegs-qol-afterimage";
const AUTO_OPTION = "olegs-qol:afterimage:auto-create";
const AUTO_DOMAIN = "all";
const ALPHA = 0.7;
const AFTERIMAGE_NATIVE_USE_BOUND = "olegsQolAfterimageNativeUseBound";
const VFX_PREFIX = "olegs-qol-afterimage";
const AFTERIMAGE_EFFECT_ICON = `modules/${MODULE_ID}/assets/afterimage.webp`;
const PF2E_FREE_ACTION_ICON = "systems/pf2e/icons/actions/FreeAction.webp";
const pendingToggleMigrations = new Set();
const automaticActivations = new Set();
const statusCleanupByToken = new Map();
const statusRechecksByOwner = new Map();
const afterimagesByOwner = new Map();
const afterimageOwners = new Map();
const pendingTokenRemovals = new Set();
const presentationRevisions = new Map();

function localize(key, data = {}) {
    return game.i18n?.format?.(`${I18N_PREFIX}.veilDancer.afterimage.${key}`, data) ?? key;
}

function slug(item) {
    return item?.slug ?? item?.system?.slug ?? null;
}

export function getAfterimageFeat(actor) {
    return actor?.itemTypes?.feat?.find((item) => item?.type === "feat" && slug(item) === AFTERIMAGE_FEAT_SLUG) ?? null;
}

function toggleRule(feat) {
    return feat?.system?.rules?.find((rule) =>
        rule?.key === "RollOption" && rule.domain === AUTO_DOMAIN && rule.option === AUTO_OPTION
    ) ?? null;
}

/** Persisted PF2e toggle. Its label is localized by PF2e's native toggle template. */
export function ensureAfterimageNativeToggle(actor) {
    const feat = getAfterimageFeat(actor);
    const existing = toggleRule(feat);
    if (!feat || pendingToggleMigrations.has(feat.uuid)) return false;
    if (existing?.label === "OLEGSQOL.veilDancer.afterimage.autoCreate") return false;
    pendingToggleMigrations.add(feat.uuid);
    const rules = foundry.utils.deepClone(feat.system?.rules ?? []);
    if (existing) {
        const index = rules.findIndex((rule) => rule?.key === "RollOption" && rule.domain === AUTO_DOMAIN && rule.option === AUTO_OPTION);
        rules[index].label = "OLEGSQOL.veilDancer.afterimage.autoCreate";
    } else rules.push({
        key: "RollOption", domain: AUTO_DOMAIN, option: AUTO_OPTION,
        label: "OLEGSQOL.veilDancer.afterimage.autoCreate", placement: "actions",
        toggleable: true, value: true,
    });
    void feat.update({ "system.rules": rules })
        .catch((error) => console.error("Oleg's QoL | Unable to add the Afterimage toggle.", error))
        .finally(() => pendingToggleMigrations.delete(feat.uuid));
    return true;
}

/** Adds only the ephemeral marker PF2e needs to render its native USE button. */
export function ensureAfterimageNativeUse(actor) {
    const feat = getAfterimageFeat(actor);
    if (!feat || feat.system?.selfEffect) return false;
    feat.system.selfEffect = { uuid: feat.uuid, name: feat.name };
    return true;
}
export function isAfterimageAutoCreateEnabled(actor) {
    // The one-time migration is asynchronous. RAW's default is enabled until
    // PF2e has saved the native RuleElement to this owned feat.
    const feat = getAfterimageFeat(actor);
    return Boolean(feat && toggleRule(feat)?.value !== false);
}

export function getAfterimageData(token) {
    return (token?.document ?? token)?.flags?.[MODULE_ID]?.[AFTERIMAGE_FLAG] ?? null;
}

export function isAfterimageToken(token) {
    const document = token?.document ?? token;
    const data = getAfterimageData(document);
    return document?.documentName === "Token" && typeof data?.id === "string" &&
        typeof data?.ownerActorUuid === "string";
}

function forgetAfterimageToken(token) {
    const owner = afterimageOwners.get(token.uuid);
    if (!owner) return;
    const copies = afterimagesByOwner.get(owner);
    copies.delete(token.uuid);
    if (!copies.size) afterimagesByOwner.delete(owner);
    afterimageOwners.delete(token.uuid);
}

export function indexAfterimageToken(token) {
    forgetAfterimageToken(token);
    if (!isAfterimageToken(token)) return;
    const owner = getAfterimageData(token).ownerActorUuid;
    if (!afterimagesByOwner.has(owner)) afterimagesByOwner.set(owner, new Map());
    afterimagesByOwner.get(owner).set(token.uuid, token);
    afterimageOwners.set(token.uuid, owner);
}

export function registerAfterimageIndexHooks() {
    Hooks.on("updateToken", (token, changes) => {
        if (Object.hasOwn(changes, "flags")) indexAfterimageToken(token);
    });
    Hooks.on("createScene", (scene) => { for (const token of scene.tokens) indexAfterimageToken(token); });
    Hooks.on("updateScene", (scene, changes) => {
        if (!Object.hasOwn(changes, "tokens")) return;
        for (const copies of afterimagesByOwner.values()) {
            for (const token of copies.values()) if (token.parent?.id === scene.id) forgetAfterimageToken(token);
        }
        for (const token of scene.tokens) indexAfterimageToken(token);
    });
    Hooks.on("deleteScene", (scene) => { for (const token of scene.tokens) forgetAfterimageToken(token); });
}

function vfxName(token) {
    return `${VFX_PREFIX}-${token?.parent?.id ?? "scene"}-${token?.id ?? "token"}`;
}

function presentationKey(token) {
    return token?.uuid ?? vfxName(token);
}

function nextPresentationRevision(token) {
    const key = presentationKey(token);
    const revision = (presentationRevisions.get(key) ?? 0) + 1;
    presentationRevisions.set(key, revision);
    return revision;
}

/** Sequencer may finish registering a persistent effect after the Token delete
 * request has resolved. Sweep by the stable name only after the Token is gone. */
function queueAfterimagePresentationSweep(token, revision) {
    const key = presentationKey(token);
    for (const delay of [0, 250, 1500]) {
        setTimeout(() => {
            if (presentationRevisions.get(key) !== revision || afterimageStillExists(token)) return;
            void endAfterimagePresentation(token);
        }, delay);
    }
}
function afterimageStillExists(token) {
    const existing = token?.parent?.tokens?.get?.(token.id) ?? null;
    return isAfterimageToken(existing);
}

async function endAfterimagePresentation(token) {
    const manager = globalThis.Sequencer?.EffectManager;
    if (!manager?.endEffects) return;
    const name = vfxName(token);
    const source = token?.uuid;
    try {
        await manager.endEffects({ name });
        // A fallback for legacy/uncompleted sequences. Do not pass `source`
        // to EffectManager: after a Token has been deleted Sequencer tries to
        // resolve that UUID and emits an error notification. Filtering the
        // already-known effects is safe both before and after token deletion.
        const effects = source && manager.getEffects ? manager.getEffects() : [];
        const ids = effects
            .filter((effect) => effect?.data?.source === source && effect?.data?.name?.startsWith?.(`${VFX_PREFIX}-`))
            .map((effect) => effect.id);
        if (ids.length) await manager.endEffects({ effects: ids });
    } catch (error) {
        console.warn("Oleg's QoL | Afterimage VFX cleanup failed.", error);
    }
}

export async function clearAfterimagePresentation(token) {
    const revision = nextPresentationRevision(token);
    await endAfterimagePresentation(token);
    queueAfterimagePresentationSweep(token, revision);
}

async function clearOrphanedAfterimagePresentations() {
    const manager = globalThis.Sequencer?.EffectManager;
    if (!manager?.getEffects || !manager?.endEffects) return;
    try {
        const ids = manager.getEffects()
            .filter((effect) => effect?.data?.name?.startsWith?.(`${VFX_PREFIX}-`))
            .filter((effect) => !isAfterimageToken(globalThis.fromUuidSync?.(effect.data.source)))
            .map((effect) => effect.id);
        if (ids.length) await manager.endEffects({ effects: ids });
    } catch (error) {
        console.warn("Oleg's QoL | Afterimage orphaned VFX cleanup failed.", error);
    }
}

async function createAfterimagePresentation(token) {
    const revision = nextPresentationRevision(token);
    try {
        await endAfterimagePresentation(token);
        if (game.settings.get(MODULE_ID, "enableVfx") === false || typeof globalThis.Sequence !== "function" || !afterimageStillExists(token)) return;
        const object = token?.object;
        if (!object) return;
        await new globalThis.Sequence()
            .effect()
            .copySprite(object)
            .attachTo(object, { bindAlpha: false, bindVisibility: false })
            .belowTokens()
            .scaleToObject(1, { considerTokenScale: true })
            .filter("Blur", { blurX: 3, blurY: 3, quality: 2 })
            .filter("ColorMatrix", { saturate: -0.6, hue: 190, brightness: 0.9, contrast: 0.9 })
            .opacity(0.7)
            .name(vfxName(token))
            .persist()
            .play();
        // Destroy/Destroy All can invalidate this presentation while its
        // asynchronous Sequence is still starting. Never leave that late
        // persistent layer behind after its Token is gone or refreshed.
        if (!afterimageStillExists(token) || presentationRevisions.get(presentationKey(token)) !== revision) {
            await endAfterimagePresentation(token);
        }
    } catch (error) {
        // The ghost layer is presentation only: it never rolls back mechanics.
        console.warn("Oleg's QoL | Afterimage ghost presentation failed.", error);
    }
}
function snapshot(sourceToken) {
    const token = sourceToken?.document ?? sourceToken;
    return {
        x: Number(token?.x), y: Number(token?.y), elevation: Number(token?.elevation ?? 0),
        width: Number(token?.width ?? 1), height: Number(token?.height ?? 1),
        texture: foundry.utils.deepClone(token?.texture ?? {}), rotation: Number(token?.rotation ?? 0),
        direction: Number(token?.direction ?? 0), displayBars: token?.displayBars, displayName: token?.displayName,
    };
}

function atSamePosition(first, second) {
    return Number(first?.x) === Number(second?.x) && Number(first?.y) === Number(second?.y) &&
        Number(first?.elevation ?? 0) === Number(second?.elevation ?? 0);
}

function ownedAfterimages(scene, actorUuid) {
    return [...(scene?.tokens ?? [])].filter((token) =>
        isAfterimageToken(token) && getAfterimageData(token)?.ownerActorUuid === actorUuid
    );
}

function lifecycleSource({ ownerActorUuid, afterimageId, img, baseHpMax }) {
    return {
        name: localize("effectName"), type: "effect", img: AFTERIMAGE_EFFECT_ICON,
        system: {
            description: { value: `<p>${foundry.utils.escapeHTML(localize("effectDescription"))}</p>`, gm: "" },
            rules: [{ key: "FlatModifier", selector: "hp", type: "untyped", value: 1 - Math.max(1, Number(baseHpMax) || 1), label: "OLEGSQOL.veilDancer.afterimage.effectName" }], slug: AFTERIMAGE_EFFECT_SLUG, level: { value: 1 }, traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "minutes", expiry: null, sustained: false },
            start: { value: game.time.worldTime, initiative: null, turn: null },
            tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null, context: null,
        },
        flags: { [MODULE_ID]: { [AFTERIMAGE_FLAG]: { ownerActorUuid, afterimageId, lifecycle: true } } },
    };
}

function lifecycleEffects(actor, afterimageId) {
    return [...(actor?.itemTypes?.effect ?? [])].filter((effect) =>
        effect?.system?.slug === AFTERIMAGE_EFFECT_SLUG &&
        effect?.flags?.[MODULE_ID]?.[AFTERIMAGE_FLAG]?.afterimageId === afterimageId
    );
}

/** Build the complete initial Token ActorDelta. Tombstones prevent the
 * unlinked Actor from ever rendering inherited Effects or Conditions before
 * its lifecycle Effect is ready. */
function initialAfterimageDelta({ sourceActor, ownerActorUuid, afterimageId, img, baseHpMax }) {
    const tombstones = [...(sourceActor?.items ?? [])]
        .filter((item) => item?.type === "effect" || item?.type === "condition")
        .map((item) => ({ _id: item.id, _tombstone: true }));
    return {
        system: { attributes: { hp: { max: 1, value: 1, temp: 0 } } },
        items: [
            ...tombstones,
            lifecycleSource({ ownerActorUuid, afterimageId, img, baseHpMax }),
        ],
    };
}
async function refreshLifecycle(token, ownerActorUuid, afterimageId, img, baseHpMax) {
    const actor = token?.actor;
    if (!actor) return false;
    const source = lifecycleSource({ ownerActorUuid, afterimageId, img, baseHpMax });
    const [existing] = lifecycleEffects(actor, afterimageId);
    if (existing) {
        await existing.update({ name: source.name, img: source.img, system: source.system, flags: source.flags });
        return true;
    }
    const [effect] = await actor.createEmbeddedDocuments("Item", [source]);
    return Boolean(effect);
}

/** An unlinked Token inherits base Actor items. Keep conditions and Effects
 * out of the ActorDelta, except the single lifecycle Effect owned by the copy. */
async function removeInheritedStatusItems(token) {
    if (!token?.actor) return false;
    const key = token.uuid;
    const previous = statusCleanupByToken.get(key) ?? Promise.resolve();
    const cleanup = previous.catch(() => {}).then(async () => {
        const actor = token.actor;
        if (!actor || !token.parent?.tokens.has(token.id)) return false;
        const { effect = [], condition = [] } = actor.itemTypes ?? {};
        const ids = [
            ...effect.filter((item) => item.system.slug !== AFTERIMAGE_EFFECT_SLUG),
            ...condition,
        ].map((item) => item.id);
        if (ids.length) {
            try { await actor.deleteEmbeddedDocuments("Item", ids); }
            catch (error) {
                if (ids.some((id) => token.actor?.items.has(id))) throw error;
            }
        }
        return true;
    });
    statusCleanupByToken.set(key, cleanup);
    try {
        return await cleanup;
    } finally {
        if (statusCleanupByToken.get(key) === cleanup) statusCleanupByToken.delete(key);
    }
}

/** New Conditions/Effects on the base Actor also appear on unlinked Tokens.
 * Remove them from every Afterimage ActorDelta as soon as the base item exists. */
export async function handleAfterimageOriginalStatusCreated(item) {
    if (!(["effect", "condition"].includes(item?.type)) || !game.user?.isGM || game.users?.activeGM !== game.user) return;
    const actor = item.actor;
    if (!actor || actor.isToken) return;
    if (!afterimagesByOwner.has(actor.uuid)) return;
    const removeStatuses = () => Promise.all([...(afterimagesByOwner.get(actor.uuid)?.values() ?? [])].map(removeInheritedStatusItems))
        .catch((error) => console.warn("Oleg's QoL | Afterimage status cleanup failed.", error));
    await removeStatuses();
    // Recheck after the last creation in the burst, once PF2e has propagated
    // the new statuses into the unlinked ActorDelta.
    clearTimeout(statusRechecksByOwner.get(actor.uuid));
    statusRechecksByOwner.set(actor.uuid, setTimeout(() => {
        statusRechecksByOwner.delete(actor.uuid);
        void removeStatuses();
    }, 100));
}

/** Reconcile already-existing copies after an update/reload: remove inherited
 * status documents and migrate their base opacity without touching source Actors. */
export async function reconcileAfterimages() {
    guardAfterimageEffectRegistration();
    const copies = [...(game.scenes ?? [])].flatMap((scene) =>
        [...(scene.tokens ?? [])].filter(isAfterimageToken)
    );
    for (const token of copies) handleAfterimageTokenCreated(token);
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    await Promise.all(copies.map(async (token) => {
        await removeInheritedStatusItems(token);
        if (Number(token.alpha) !== ALPHA) await token.update({ alpha: ALPHA });
    }));
    await clearOrphanedAfterimagePresentations();
}
function beneathSourceSort(sourceToken) {
    const sort = Number((sourceToken?.document ?? sourceToken)?.sort);
    return Number.isFinite(sort) ? sort - 1 : 0;
}
async function setOneHp(token) {
    const actor = token?.actor;
    if (!actor) return false;
    // actorLink:false puts this update in the Token's ActorDelta. The actual
    // Character Actor remains untouched and no world Actor is created.
    await actor.update({ "system.attributes.hp.max": 1, "system.attributes.hp.value": 1, "system.attributes.hp.temp": 0 });
    return true;
}

export async function createAfterimageFromTokenAuthority({ sourceActor, sourceToken, scene, language, origin }) {
    if (sourceActor?.documentName !== "Actor" || sourceToken?.documentName !== "Token" || scene?.documentName !== "Scene" ||
        sourceToken.actor?.uuid !== sourceActor.uuid || sourceToken.parent?.uuid !== scene.uuid) return { ok: false, code: "afterimage-source-invalid" };
    const state = origin ?? snapshot(sourceToken);
    if (![state.x, state.y, state.width, state.height].every(Number.isFinite)) return { ok: false, code: "afterimage-source-invalid" };
    const existing = ownedAfterimages(scene, sourceActor.uuid).find((token) => atSamePosition(token, state)) ?? null;
    try {
        if (existing) {
            await existing.update({ ...state, sort: beneathSourceSort(sourceToken), alpha: ALPHA });
            await removeInheritedStatusItems(existing);
            await setOneHp(existing);
            await refreshLifecycle(existing, sourceActor.uuid, getAfterimageData(existing).id, sourceToken.texture?.src ?? sourceActor.img, sourceActor.system.attributes.hp.max);
            void createAfterimagePresentation(existing);
            return { ok: true, tokenUuid: existing.uuid, refreshed: true, id: getAfterimageData(existing).id };
        }
        const id = foundry.utils.randomID();
        const delta = initialAfterimageDelta({
            sourceActor,
            ownerActorUuid: sourceActor.uuid,
            afterimageId: id,
            img: sourceToken.texture?.src ?? sourceActor.img,
            baseHpMax: sourceActor.system.attributes.hp.max,
        });
        const [created] = await scene.createEmbeddedDocuments("Token", [{
            name: localize("tokenName"), actorId: sourceActor.id, actorLink: false,
            ...state, sort: beneathSourceSort(sourceToken), alpha: ALPHA, hidden: false, disposition: sourceToken.disposition,
            sight: { enabled: false },
            delta,
            flags: { [MODULE_ID]: { [AFTERIMAGE_FLAG]: { id, ownerActorUuid: sourceActor.uuid } } },
        }]);
        if (!created) return { ok: false, code: "afterimage-create-failed" };
        void createAfterimagePresentation(created);
        return { ok: true, tokenUuid: created.uuid, refreshed: false, id };
    } catch (error) {
        console.error("Oleg's QoL | Afterimage creation failed.", { sourceActorUuid: sourceActor.uuid, language, error });
        return { ok: false, code: "afterimage-create-failed" };
    }
}

export async function teleportWithDepartureAfterimage({ sourceActor, sourceToken, scene, destination, language, options, leavesAfterimage = true }) {
    const origin = snapshot(sourceToken);
    if (!await moveTokenToTeleportDestination(sourceToken, destination, options)) return false;
    if (leavesAfterimage && isAfterimageAutoCreateEnabled(sourceActor)) {
        const result = await createAfterimageFromTokenAuthority({ sourceActor, sourceToken, scene, language, origin });
        if (!result.ok) console.warn("Oleg's QoL | Teleport Afterimage creation failed.", result);
    }
    return true;
}

async function resolveOwnedSource({ sourceActorUuid, sourceTokenUuid, sceneUuid, requestingUserId }) {
    const [sourceActor, sourceToken, scene] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(sourceTokenUuid), fromUuid(sceneUuid)]);
    const requester = game.users?.get(requestingUserId) ?? null;
    if (sourceActor?.documentName !== "Actor" || sourceToken?.documentName !== "Token" || scene?.documentName !== "Scene" || !requester ||
        !sourceActor.testUserPermission?.(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) || sourceToken.actor?.uuid !== sourceActor.uuid || sourceToken.parent?.uuid !== scene.uuid) return null;
    return { sourceActor, sourceToken, scene };
}

export async function createAfterimageAuthority(payload) {
    const resolved = await resolveOwnedSource(payload);
    return resolved ? createAfterimageFromTokenAuthority({ ...resolved, language: payload.language }) : { ok: false, code: "afterimage-source-invalid" };
}

async function resolveOwnAfterimage(payload) {
    const resolved = await resolveOwnedSource(payload);
    const afterimage = await fromUuid(payload.afterimageTokenUuid).catch(() => null);
    if (!resolved || afterimage?.documentName !== "Token" || afterimage.parent?.uuid !== payload.sceneUuid || !isAfterimageToken(afterimage) ||
        getAfterimageData(afterimage)?.ownerActorUuid !== payload.sourceActorUuid) return null;
    return { ...resolved, afterimage };
}

export async function destroyAfterimageAuthority(payload) {
    const resolved = await resolveOwnAfterimage(payload);
    if (!resolved) return { ok: false, code: "afterimage-target-invalid" };
    return { ok: await removeAfterimageToken(resolved.afterimage) };
}

export async function destroyAllAfterimagesAuthority(payload) {
    const resolved = await resolveOwnedSource(payload);
    if (!resolved) return { ok: false, code: "afterimage-source-invalid" };
    const tokens = ownedAfterimages(resolved.scene, resolved.sourceActor.uuid);
    const removed = await Promise.all(tokens.map((token) => removeAfterimageToken(token)));
    return { ok: true, count: removed.filter(Boolean).length };
}

export async function useAfterimageAuthority(payload) {
    const resolved = await resolveOwnAfterimage(payload);
    if (!resolved) return { ok: false, code: "afterimage-target-invalid" };
    const validation = validateDirectTeleportDestination({ sourceToken: resolved.sourceToken.object, position: resolved.afterimage });
    if (!validation.ok) return { ok: false, code: "afterimage-destination-occupied" };
    const { sourceActor, sourceToken, scene, afterimage } = resolved;
    const origin = snapshot(sourceToken);
    const destination = { x: afterimage.x, y: afterimage.y, elevation: afterimage.elevation };
    const removed = await removeAfterimageToken(afterimage, () =>
        moveTokenToTeleportDestination(sourceToken, destination, { olegsQolAfterimage: true })
    );
    if (!removed) return { ok: false, code: "afterimage-teleport-failed" };
    if (isAfterimageAutoCreateEnabled(sourceActor)) {
        await createAfterimageFromTokenAuthority({ sourceActor, sourceToken, scene, origin, language: payload.language });
    }
    return { ok: true };
}

export async function cleanupAfterimagesAfterCombatAuthority({ sceneUuid, requestingUserId }) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user || requestingUserId !== game.user.id) {
        return { ok: false, code: "not-active-gm" };
    }
    const scene = await fromUuid(sceneUuid).catch(() => null);
    if (scene?.documentName !== "Scene") return { ok: false, code: "afterimage-scene-invalid" };
    const tokens = [...scene.tokens].filter(isAfterimageToken);
    const removed = await Promise.all(tokens.map((token) => removeAfterimageToken(token)));
    return { ok: true, count: removed.filter(Boolean).length };
}

function isTransientAfterimageEffect(effect) {
    const actor = effect.actor;
    return !actor?.uuid && isAfterimageToken(actor?.parent);
}

function guardAfterimageEffectRegistration() {
    const tracker = game.pf2e?.effectTracker;
    const register = tracker?.register;
    if (typeof register !== "function") return;
    // PF2e prepares temporary Token actors before persistence and during removal.
    // Their Effects cannot expire through ActorDelta because the actor has no UUID.
    tracker.register = function registerAfterimageEffect(effect) {
        if (!isTransientAfterimageEffect(effect)) return register.call(this, effect);
    };
    for (const effect of tracker.effects ?? []) if (isTransientAfterimageEffect(effect)) tracker.unregister(effect);
}

function unregisterAfterimageEffects(token) {
    const tracker = game.pf2e?.effectTracker;
    for (const effect of tracker?.effects ?? []) {
        const parent = effect.actor?.token;
        if (parent?.id === token.id && parent.parent === token.parent) tracker.unregister(effect);
    }
}

export function handleAfterimageTokenCreated(token) {
    indexAfterimageToken(token);
    if (!isAfterimageToken(token)) return;
    const [effect] = lifecycleEffects(token.actor, getAfterimageData(token).id);
    if (!effect?.actor?.uuid) return;
    game.pf2e?.effectTracker?.register(effect);
}

async function removeAfterimageToken(token, beforeRemove) {
    const scene = token.parent;
    const key = token.uuid;
    if (!scene?.tokens.has(token.id) || pendingTokenRemovals.has(key)) return false;
    pendingTokenRemovals.add(key);
    try {
        if (beforeRemove && !await beforeRemove()) return false;
        await clearAfterimagePresentation(token);
        if (!scene.tokens.has(token.id)) return false;
        unregisterAfterimageEffects(token);
        await scene.deleteEmbeddedDocuments("Token", [token.id]);
        return true;
    } finally {
        pendingTokenRemovals.delete(key);
    }
}

export async function handleAfterimageLifecycleEffectDeleted(effect) {
    const data = effect?.flags?.[MODULE_ID]?.[AFTERIMAGE_FLAG];
    const token = effect?.actor?.token;
    if (!data?.lifecycle || !isAfterimageToken(token) || !game.user?.isGM || game.users?.activeGM !== game.user) return;
    await removeAfterimageToken(token);
}

export async function handleAfterimageTokenDeleted(token) {
    forgetAfterimageToken(token);
    if (!isAfterimageToken(token)) return;
    unregisterAfterimageEffects(token);
    await clearAfterimagePresentation(token);
}

/** Returns true only for an actual positive damage packet on the synthetic copy. */
export async function destroyAfterimageOnPositiveDamage({ actor, token, params } = {}) {
    const document = token?.document ?? token ?? actor?.token ?? null;
    const damage = Number(params?.damage?.total ?? params?.damage?._total ?? params?.damage);
    if (!isAfterimageToken(document) || !Number.isFinite(damage) || damage <= 0 || !game.user?.isGM || game.users?.activeGM !== game.user) return false;
    await removeAfterimageToken(document);
    return true;
}

function teleportationItem(message) {
    const context = message?.flags?.pf2e?.context ?? {};
    const item = message?.item ?? (context.item ? globalThis.fromUuidSync?.(context.item) : null);
    if (item?.type === "spell" && !isPF2eSpellCastMessage(message)) return null;
    return item?.system?.traits?.value?.includes?.("teleportation") ? item : null;
}

export function handleAfterimageTeleportMessage(message) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user || !teleportationItem(message)) return;
    const actor = message?.actor;
    const tokenId = message?.speaker?.token ?? message?.flags?.pf2e?.context?.tokenId;
    const token = tokenId ? canvas?.scene?.tokens?.get(tokenId) : null;
    if (!actor || !token || !isAfterimageAutoCreateEnabled(actor)) return;
    const key = `${actor.uuid}:${token.uuid}:${message.uuid}`;
    if (automaticActivations.has(key)) return;
    automaticActivations.add(key);
    setTimeout(() => automaticActivations.delete(key), 10_000);
    void createAfterimageFromTokenAuthority({ sourceActor: actor, sourceToken: token, scene: token.parent, language: game.i18n.lang });
}

function selectedOwnAfterimage(actor) {
    const targets = [...(game.user?.targets ?? [])];
    return targets.length === 1 && isAfterimageToken(targets[0]) && getAfterimageData(targets[0])?.ownerActorUuid === actor?.uuid ? targets[0].document : null;
}

function activeToken(actor) {
    return [...(canvas?.tokens?.controlled ?? [])].find((token) => token.actor?.uuid === actor?.uuid) ??
        [...(canvas?.tokens?.placeables ?? [])].find((token) => token.actor?.uuid === actor?.uuid && token.document?.hidden !== true) ?? null;
}

function addControl(buttonGroup, label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "use-action";
    button.dataset.olegsQolAfterimageAction = action;
    const icon = document.createElement("span");
    icon.className = "olegs-qol-afterimage-control-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = ({ create: "👤", destroy: "✖", "destroy-all": "🗑" })[action] ?? "";
    const text = document.createElement("span");
    text.textContent = label;
    button.append(icon, text);
    buttonGroup.append(button);
    return button;
}

function getActionBase(actor) {
    const token = activeToken(actor);
    if (!token) {
        ui.notifications.warn(localize("tokenMissing"));
        return null;
    }
    return {
        sourceActorUuid: actor.uuid,
        sourceTokenUuid: token.document.uuid,
        sceneUuid: canvas.scene.uuid,
        token,
    };
}

function bindAfterimageButton(button, action) {
    if (!button || button.dataset[AFTERIMAGE_NATIVE_USE_BOUND] === "true") return;
    button.dataset[AFTERIMAGE_NATIVE_USE_BOUND] = "true";
    button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        void action();
    }, { capture: true });
}

export function bindAfterimageControls(sheet, html) {
    const root = html?.querySelector ? html : html?.[0] ?? null;
    const actor = sheet?.actor;
    const feat = getAfterimageFeat(actor);
    if (!root || !feat) return;
    const row = root.querySelector(`.action.item[data-item-id="${feat.id}"]`);
    // The source feat icon remains untouched. Only its Free Actions row gets
    // PF2e's standard Free Action glyph, like the system's native actions.
    const actionIcon = row?.closest("[data-group='actions-tabs']")
        ? row.querySelector("a.icon.item-image > img")
        : null;
    actionIcon?.setAttribute("src", PF2E_FREE_ACTION_ICON);
    const buttonGroup = row?.querySelector(".button-group");
    if (!buttonGroup) return;

    const use = [...buttonGroup.querySelectorAll("button[data-action='use-action']")]
        .find((button) => !button.dataset.olegsQolAfterimageAction);
    // Use is a Step replacement: retain the feat's Free Action identity while
    // showing PF2e's one-action glyph on this native control only.
    const useGlyph = use?.querySelector(".action-glyph");
    if (useGlyph) useGlyph.textContent = "1";
    bindAfterimageButton(use, async () => {
        const base = getActionBase(actor);
        if (!base) return;
        const afterimage = selectedOwnAfterimage(actor);
        if (!afterimage) {
            ui.notifications.warn((game.user?.targets?.size ?? 0) === 1 ? localize("ownTarget") : localize("oneTarget"));
            return;
        }
        const validation = validateDirectTeleportDestination({ sourceToken: base.token, position: afterimage });
        if (!validation.ok) return ui.notifications.warn(localize("destinationOccupied"));
        const { token, ...payload } = base;
        const result = await runWarpPathDirectTeleport({
            sourceToken: token,
            destinationToken: afterimage.object ?? afterimage,
            onTeleport: () => executeAuthorityAsGM("useAfterimage", { ...payload, afterimageTokenUuid: afterimage.uuid }, { notify: false }),
        });
        if (!result?.ok) ui.notifications.warn(localize(result?.code === "afterimage-destination-occupied" ? "destinationOccupied" : "teleportFailed"));
    });

    if (buttonGroup.querySelector("[data-olegs-qol-afterimage-action]")) return;
    const create = addControl(buttonGroup, localize("create"), "create");
    const destroy = addControl(buttonGroup, localize("destroy"), "destroy");
    const destroyAll = addControl(buttonGroup, localize("destroyAll"), "destroy-all");
    bindAfterimageButton(create, async () => {
        const base = getActionBase(actor);
        if (!base) return;
        const { token, ...payload } = base;
        await executeAuthorityAsGM("createAfterimage", payload, { notify: false });
    });
    bindAfterimageButton(destroy, async () => {
        const base = getActionBase(actor);
        if (!base) return;
        const afterimage = selectedOwnAfterimage(actor);
        if (!afterimage) return ui.notifications.warn((game.user?.targets?.size ?? 0) === 1 ? localize("ownTarget") : localize("oneTarget"));
        const { token, ...payload } = base;
        await executeAuthorityAsGM("destroyAfterimage", { ...payload, afterimageTokenUuid: afterimage.uuid }, { notify: false });
    });
    bindAfterimageButton(destroyAll, async () => {
        const base = getActionBase(actor);
        if (!base) return;
        const { token, ...payload } = base;
        const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
        if (!DialogClass) return;
        new DialogClass({
            title: localize("destroyAll"),
            content: `<p>${foundry.utils.escapeHTML(localize("destroyAllConfirm"))}</p>`,
            buttons: {
                confirm: { label: localize("confirm"), callback: () => void executeAuthorityAsGM("destroyAllAfterimages", payload, { notify: false }) },
                cancel: { label: localize("cancel") },
            },
            default: "cancel",
        }).render(true);
    });
}
