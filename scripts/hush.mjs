import { executeAuthorityAsGM } from "./authority/socketlib-authority.mjs";
import { teleportWithDepartureAfterimage } from "./afterimage.mjs";
import { runWarpPathDirectTeleport, startWarpPathSelection, validateHushDestination } from "./warp-path.mjs";
import { getPartTheVeilEffects } from "./veil-dancer-part-the-veil.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.veilDancer.hush";
const VEIL_DANCER_DEDICATION_FEAT_SLUG = "veil-dancer-dedication";
const HUSH_FEAT_SLUG = "hush";
const HUSH_RANGE = 60;
const HUSH_IMMUNITY_FLAG = "hushImmunity";
const HUSH_CARD_FLAG = "hush";
const HUSH_IMMUNITY_MARKER = "olegs-qol-hush-immunity";
const HUSH_ICON = `modules/${MODULE_ID}/assets/hush.webp`;
const SILENCE_UUID = "Compendium.pf2e.spell-effects.Item.mmJNE57hC7G3SPae";
const NATIVE_USE_BOUND = "olegsQolHushUseBound";
const PF2E_TWO_ACTIONS_ICON = "systems/pf2e/icons/actions/TwoActions.webp";
const CARD_BOUND = "olegsQolHushSaveBound";

const pendingActivations = new Map();
const strikeTrackers = new Map();
const pendingSaveResolutions = new Set();

function localize(key, data = {}) {
    const normalizedKey = String(key ?? "").replace(/^\./, "");
    return game.i18n?.format?.(`${I18N_PREFIX}.${normalizedKey}`, data) ?? normalizedKey;
}

function slug(item) {
    return item?.slug ?? item?.system?.slug ?? null;
}

function hasVeilDancerDedication(actor) {
    return actor?.itemTypes?.feat?.some((item) => slug(item) === VEIL_DANCER_DEDICATION_FEAT_SLUG) === true;
}

function isCreatureActor(actor) {
    return actor?.documentName === "Actor" && actor.isOfType?.("creature") === true;
}

function getSourceToken(actor) {
    return canvas?.tokens?.placeables?.find((token) => token?.actor?.uuid === actor?.uuid && token.visible !== false) ?? null;
}

function normalizedNumber(...values) {
    return values
        .filter((value) => value !== null && value !== undefined && value !== "")
        .map(Number).find((value) => Number.isFinite(value) && value >= 0) ?? null;
}

function strikeReach(strike, actor) {
    const trait = [...(strike?.item?.system?.traits?.value ?? [])].find((entry) => /^reach-\d+$/.test(String(entry)));
    return normalizedNumber(
        strike?.reach, strike?.item?.reach, strike?.item?.system?.reach,
        trait ? Number(String(trait).slice(6)) : null,
        actor?.system?.attributes?.reach?.value, actor?.system?.attributes?.reach?.base,
    );
}

function strikeRangeIncrement(strike) {
    return normalizedNumber(
        strike?.rangeIncrement, strike?.item?.rangeIncrement,
        strike?.item?.system?.range?.increment, strike?.item?.system?.range,
    );
}

function hushStrikes(actor) {
    return Array.from(actor?.system?.actions ?? []).flatMap((strike) => {
        const item = strike?.item ?? null;
        const variants = Array.from(strike?.variants ?? []).map((variant, index) => ({ variant, index }))
            .filter(({ variant }) => variant?.roll instanceof Function).slice(0, 3);
        if (strike?.type !== "strike" || strike.ready === false || strike.canAttack === false || !item || !variants.length) return [];
        const isRanged = item.isRanged === true;
        const rangeIncrement = isRanged ? strikeRangeIncrement(strike) : null;
        const reach = isRanged ? null : strikeReach(strike, actor);
        if (isRanged ? rangeIncrement === null || rangeIncrement <= 0 : reach === null) return [];
        return [{
            itemId: item.id,
            slug: String(strike.slug ?? item.slug ?? ""),
            label: strike.label ?? item.name ?? strike.slug,
            isRanged,
            rangeIncrement,
            reach,
            variants,
            strike,
        }];
    });
}

function mapOptions(strike) {
    return strike.variants.map(({ variant, index }) => `<option value="${index}">${foundry.utils.escapeHTML(variant.label ?? `MAP ${index}`)}</option>`).join("");
}

async function chooseStrike(actor) {
    const strikes = hushStrikes(actor);
    if (!strikes.length) {
        ui.notifications.warn(localize("noStrike"));
        return null;
    }
    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (!DialogV2) {
        ui.notifications.error(localize("dialogUnavailable"));
        return null;
    }
    const options = strikes.map((strike, index) => `<option value="${index}">${foundry.utils.escapeHTML(strike.label)}</option>`).join("");
    const content = `<div class="olegs-qol-hush-selector"><p>${foundry.utils.escapeHTML(localize("selectStrike"))}</p><div class="form-group"><label>${foundry.utils.escapeHTML(localize("strike"))}</label><select name="hush-strike">${options}</select></div><div class="form-group"><label>${foundry.utils.escapeHTML(localize("map"))}</label><select name="hush-map">${mapOptions(strikes[0])}</select></div></div>`;
    return new Promise(async (resolve) => {
        let settled = false;
        let dialog = null;
        const finish = async (choice) => {
            if (settled) return;
            settled = true;
            await dialog?.close();
            resolve(choice);
        };
        dialog = new DialogV2({
            window: { title: localize("title"), resizable: false },
            position: { width: 460, height: "auto" },
            content,
            buttons: [
                { action: "choose", label: localize("confirm"), icon: "fa-solid fa-check", callback: () => {
                    const root = dialog.element?.querySelector?.(".olegs-qol-hush-selector");
                    const strike = strikes[Number(root?.querySelector("[name='hush-strike']")?.value)] ?? null;
                    const variant = strike?.variants.find(({ index }) => index === Number(root?.querySelector("[name='hush-map']")?.value)) ?? null;
                    void finish(strike && variant ? { ...strike, map: variant } : null);
                } },
                { action: "cancel", label: localize("cancel"), icon: "fa-solid fa-xmark", callback: () => void finish(null) },
            ],
            close: () => { if (!settled) { settled = true; resolve(null); } },
        });
        await dialog.render({ force: true });
        const root = dialog.element?.querySelector?.(".olegs-qol-hush-selector");
        const strikeSelect = root?.querySelector("[name='hush-strike']");
        const mapSelect = root?.querySelector("[name='hush-map']");
        if (!(strikeSelect instanceof HTMLSelectElement) || !(mapSelect instanceof HTMLSelectElement)) return finish(null);
        strikeSelect.addEventListener("change", () => {
            const strike = strikes[Number(strikeSelect.value)] ?? strikes[0];
            mapSelect.innerHTML = mapOptions(strike);
        });
    });
}

function selectedTarget() {
    const targets = [...(game.user?.targets ?? [])];
    if (targets.length !== 1) return { target: null, code: "targetOne" };
    const target = targets[0];
    return isCreatureActor(target?.actor ?? target?.document?.actor) ? { target, code: null } : { target: null, code: "invalidTarget" };
}

function immunityEffects(targetActor, sourceActorUuid) {
    return [...(targetActor?.itemTypes?.effect ?? [])].filter((effect) => {
        const data = effect.flags?.[MODULE_ID]?.[HUSH_IMMUNITY_FLAG];
        return data?.marker === HUSH_IMMUNITY_MARKER && data?.sourceActorUuid === sourceActorUuid;
    });
}

function hasActiveHushImmunity(targetActor, sourceActorUuid) {
    return immunityEffects(targetActor, sourceActorUuid).some((effect) => !effect.isExpired);
}

function getCombatSnapshot(sourceActor) {
    const combat = game.combat?.started && game.combat.active !== false ? game.combat : null;
    const combatant = [...(combat?.combatants ?? [])].find((entry) => entry?.actor?.uuid === sourceActor.uuid) ?? null;
    return combat ? {
        combatId: combat.id,
        round: Number(combat.round),
        turn: Number(combat.turn),
        combatantId: combatant?.id ?? null,
    } : null;
}

function profileFromChoice(choice) {
    return {
        itemId: choice.itemId,
        slug: choice.slug,
        mapVariant: choice.map.index,
        isRanged: choice.isRanged,
        reach: choice.reach,
        rangeIncrement: choice.rangeIncrement,
    };
}

function sameProfile(profile, candidate) {
    return profile?.itemId === candidate?.itemId && profile?.slug === candidate?.slug &&
        profile?.mapVariant === candidate?.map?.index && profile?.isRanged === candidate?.isRanged &&
        Number(profile?.reach) === Number(candidate?.reach) && Number(profile?.rangeIncrement) === Number(candidate?.rangeIncrement);
}

async function teleportHushAuthority({ sourceActorUuid, sourceTokenUuid, targetTokenUuid, sceneUuid, actionItemId, activationId, profile, destination, requestingUserId, language }) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user ||
        ![sourceActorUuid, sourceTokenUuid, targetTokenUuid, sceneUuid, actionItemId, activationId, requestingUserId].every((value) => typeof value === "string" && value) ||
        !destination || !Number.isFinite(destination.x) || !Number.isFinite(destination.y) || !profile) return { ok: false, code: "hush-unavailable" };
    const [sourceActor, sourceToken, targetToken, scene] = await Promise.all([
        fromUuid(sourceActorUuid), fromUuid(sourceTokenUuid), fromUuid(targetTokenUuid), fromUuid(sceneUuid),
    ]);
    const requester = game.users?.get(requestingUserId) ?? null;
    const action = sourceActor?.items?.get(actionItemId) ?? null;
    const choice = hushStrikes(sourceActor).find((entry) => sameProfile(profile, { ...entry, map: entry.variants.find(({ index }) => index === profile.mapVariant) })) ?? null;
    if (!isCreatureActor(sourceActor) || sourceToken?.documentName !== "Token" || targetToken?.documentName !== "Token" ||
        scene?.documentName !== "Scene" || !requester || !sourceActor.testUserPermission?.(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) ||
        !hasVeilDancerDedication(sourceActor) || !getPartTheVeilEffects(sourceActor).length || slug(action) !== HUSH_FEAT_SLUG || sourceToken.actor?.uuid !== sourceActorUuid || sourceToken.parent?.uuid !== sceneUuid ||
        targetToken.parent?.uuid !== sceneUuid || !isCreatureActor(targetToken.actor) || canvas?.scene?.uuid !== sceneUuid ||
        hasActiveHushImmunity(targetToken.actor, sourceActorUuid) || !choice) return { ok: false, code: "hush-unavailable" };
    const validation = validateHushDestination({ sourceToken: sourceToken.object, targetToken: targetToken.object, position: destination, range: HUSH_RANGE, strike: profile });
    if (!validation.ok) return { ok: false, code: "hush-destination-invalid" };
    const moved = await teleportWithDepartureAfterimage({
        sourceActor, sourceToken, scene, language, destination: { x: destination.x, y: destination.y },
        options: { olegsQolHush: activationId },
    });
    return moved ? { ok: true } : { ok: false, code: "hush-unavailable" };
}

function findAttackItemId(message) {
    const context = message?.flags?.pf2e?.context ?? {};
    const identifierItemId = String(context?.identifier ?? "").split(".", 1)[0] || null;
    return identifierItemId ?? context?.item?.id ?? context?.origin?.item?.id ?? message?._attack?.item?.id ?? message?.item?.id ?? null;
}

function hushDamageMarker(activationId) {
    return `olegs-qol:hush:${activationId}`;
}

function hushStrikeMarker(activationId) {
    return `olegs-qol:hush-strike:${activationId}`;
}

function hasHushDamageMarker(message, activationId) {
    return Array.isArray(message?.flags?.pf2e?.context?.options) &&
        message.flags.pf2e.context.options.includes(hushDamageMarker(activationId));
}

function trackerStillCurrent(tracker) {
    if (!tracker?.combat) return true;
    const combat = game.combats?.get(tracker.combat.combatId) ?? null;
    return Boolean(combat?.started && combat.active !== false && Number(combat.round) === tracker.combat.round && Number(combat.turn) === tracker.combat.turn);
}

function purgeExpiredTrackers() {
    for (const [attackMessageId, tracker] of strikeTrackers) {
        if (!trackerStillCurrent(tracker)) strikeTrackers.delete(attackMessageId);
    }
}

function findPendingHushActivation(message) {
    const context = message?.flags?.pf2e?.context;
    if (context?.type !== "attack-roll" || context.action !== "strike" || !Array.isArray(context.options)) return null;
    const itemId = findAttackItemId(message);
    return [...pendingActivations.values()].find((activation) =>
        activation.sourceActorUuid === context.origin?.actor && activation.profile.itemId === itemId &&
        context.options.includes(hushStrikeMarker(activation.activationId)) && trackerStillCurrent(activation)
    ) ?? null;
}

/**
 * Read-only compatibility view for the Strike selected by an unresolved Hush.
 * The actual chat lifecycle remains owned by handleHushChatMessage.
 */
export function isPendingHushStrikeMessage(message) {
    const context = message?.flags?.pf2e?.context ?? null;
    return ["success", "criticalSuccess"].includes(context?.outcome) && Boolean(findPendingHushActivation(message));
}

function getBestDc(actor) {
    const values = [Number(actor?.system?.attributes?.classDC?.value)];
    const candidates = [
        ...(actor?.spellcasting?.contents ?? []),
        ...Object.values(actor?.spellcasting ?? {}),
        ...(actor?.itemTypes?.spellcastingEntry ?? []),
    ];
    for (const entry of candidates) values.push(Number(entry?.statistic?.dc?.value), Number(entry?.dc?.value));
    return Math.max(...values.filter((value) => Number.isFinite(value) && value > 0), 0) || null;
}

async function createSaveCard(tracker) {
    const [sourceActor, targetToken] = await Promise.all([fromUuid(tracker.sourceActorUuid), fromUuid(tracker.targetTokenUuid)]);
    const targetActor = targetToken?.actor ?? null;
    const dc = getBestDc(sourceActor);
    if (!dc || !isCreatureActor(targetActor)) {
        ui.notifications.warn(localize("dcUnavailable"));
        return null;
    }
    const flags = {
        activationId: tracker.activationId,
        sourceActorUuid: sourceActor.uuid,
        targetActorUuid: targetActor.uuid,
        targetTokenUuid: targetToken.uuid,
        attackMessageId: tracker.attackMessageId,
        dc,
        resolved: false,
    };
    const content = `<article class="olegs-qol-hush-card"><h2 class="olegs-qol-hush-card__title">${foundry.utils.escapeHTML(localize("title"))}</h2><div class="olegs-qol-hush-card__divider"></div><div class="olegs-qol-hush-card__outcomes"><section class="olegs-qol-hush-card__outcome olegs-qol-hush-card__outcome--success"><h3>${foundry.utils.escapeHTML(localize("success"))}</h3><p>${foundry.utils.escapeHTML(localize("successDescription"))}</p></section><section class="olegs-qol-hush-card__outcome olegs-qol-hush-card__outcome--failure"><h3>${foundry.utils.escapeHTML(localize("failure"))}</h3><p>${foundry.utils.escapeHTML(localize("failureDescription"))}</p></section><section class="olegs-qol-hush-card__outcome olegs-qol-hush-card__outcome--critical-failure"><h3>${foundry.utils.escapeHTML(localize("criticalFailure"))}</h3><p>${foundry.utils.escapeHTML(localize("criticalFailureDescription"))}</p></section></div><div class="olegs-qol-hush-card__divider"></div><div class="olegs-qol-esvadir-actions"><button type="button" class="blue olegs-qol-esvadir-action" data-olegs-qol-hush-save="true">${foundry.utils.escapeHTML(localize("fortitudeSave", { dc }))}</button></div></article>`;
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content, flags: { [MODULE_ID]: { [HUSH_CARD_FLAG]: flags } } });
}

async function postForceDamage({ sourceActor, formula }) {
    const enriched = await foundry.applications.ux.TextEditor.implementation.enrichHTML(`@Damage[${formula}[force]|baseFormula:${formula}[force]|immutable:true]`, {
        relativeTo: sourceActor, rollData: sourceActor.getRollData?.() ?? {},
    });
    const holder = document.createElement("div");
    holder.innerHTML = enriched;
    const link = holder.querySelector("a[data-damage-roll]");
    if (!(link instanceof HTMLElement)) throw new Error("PF2e force damage roll is unavailable.");
    await foundry.applications.ux.TextEditor.implementation._onClickInlineRoll({ target: link, ctrlKey: false, metaKey: false, shiftKey: Boolean(game.user?.settings?.showDamageDialogs) });
}

function hushImmunitySource({ sourceActor, activationId }) {
    return {
        name: localize("immunityName"), type: "effect", img: HUSH_ICON,
        system: {
            description: { value: localize("immunityDescription"), gm: "" }, rules: [],
            slug: HUSH_IMMUNITY_MARKER, level: { value: 1 }, traits: { value: [], otherTags: [] },
            duration: { value: 24, unit: "hours", expiry: null, sustained: false }, tokenIcon: { show: true },
            unidentified: false, fromSpell: false, badge: null,
            context: { origin: { actor: sourceActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [HUSH_IMMUNITY_FLAG]: { marker: HUSH_IMMUNITY_MARKER, sourceActorUuid: sourceActor.uuid, activationId } } },
    };
}

async function refreshImmunity({ sourceActor, targetActor, activationId }) {
    const source = hushImmunitySource({ sourceActor, activationId });
    const [existing] = immunityEffects(targetActor, sourceActor.uuid);
    if (existing) {
        await existing.update({
            name: source.name, img: source.img, system: source.system, flags: source.flags,
            "system.start.value": game.time.worldTime,
        });
        return existing;
    }
    const [created] = await targetActor.createEmbeddedDocuments("Item", [source]);
    return created ?? null;
}

async function applySilence({ sourceActor, targetActor, activationId, duration }) {
    const template = await fromUuid(SILENCE_UUID);
    if (template?.documentName !== "Item" || template.type !== "effect") throw new Error("PF2e Silence effect is unavailable.");
    const source = template.toObject();
    delete source._id;
    source.system.duration = { ...(source.system?.duration ?? {}), value: duration.value, unit: duration.unit, expiry: null, sustained: false };
    source.flags = { ...(source.flags ?? {}), [MODULE_ID]: { ...(source.flags?.[MODULE_ID] ?? {}), hushSilence: { activationId, sourceActorUuid: sourceActor.uuid } } };
    const [created] = await targetActor.createEmbeddedDocuments("Item", [source]);
    return created ?? null;
}

async function resolveHushSaveAuthority({ sourceActorUuid, cardMessageId, activationId, requestingUserId }) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user || ![sourceActorUuid, cardMessageId, activationId, requestingUserId].every((value) => typeof value === "string" && value)) return { ok: false, code: "hush-save-unavailable" };
    if (pendingSaveResolutions.has(cardMessageId)) return { ok: true, alreadyResolved: true };
    pendingSaveResolutions.add(cardMessageId);
    try {
        const card = game.messages?.get(cardMessageId) ?? null;
        const data = card?.flags?.[MODULE_ID]?.[HUSH_CARD_FLAG] ?? null;
        const [sourceActor, targetToken] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(data?.targetTokenUuid ?? "")]);
        const targetActor = targetToken?.actor ?? null;
        const requester = game.users?.get(requestingUserId) ?? null;
        const statistic = targetActor?.saves?.fortitude ?? targetActor?.getStatistic?.("fortitude") ?? null;
        if (!data || data.activationId !== activationId || data.sourceActorUuid !== sourceActorUuid || data.resolved || data.resolving ||
            !requester || !sourceActor?.testUserPermission?.(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) ||
            !isCreatureActor(targetActor) || targetActor.uuid !== data.targetActorUuid || !statistic?.roll || !Number.isFinite(Number(data.dc))) {
            return { ok: false, code: "hush-save-unavailable" };
        }
        await card.update({ [`flags.${MODULE_ID}.${HUSH_CARD_FLAG}.resolving`]: true });
        let callbackOutcome = null;
        const roll = await statistic.roll({
            dc: { value: Number(data.dc), label: localize("fortitudeDc", { dc: data.dc }) }, origin: sourceActor,
            extraRollOptions: [`olegs-qol:hush:${activationId}`], skipDialog: true,
            callback: (_roll, outcome) => { callbackOutcome = String(outcome ?? ""); },
        });
        const degree = { 0: "criticalFailure", 1: "failure", 2: "success", 3: "criticalSuccess" }[Number(roll?.options?.degreeOfSuccess)];
        const outcome = ({ criticalsuccess: "criticalSuccess", success: "success", failure: "failure", criticalfailure: "criticalFailure" }[callbackOutcome.toLocaleLowerCase()] ?? degree);
        if (!outcome) {
            await card.update({ [`flags.${MODULE_ID}.${HUSH_CARD_FLAG}.resolving`]: false });
            return { ok: false, code: "hush-save-failed" };
        }
        await card.update({
            [`flags.${MODULE_ID}.${HUSH_CARD_FLAG}.resolved`]: true,
            [`flags.${MODULE_ID}.${HUSH_CARD_FLAG}.resolving`]: false,
            [`flags.${MODULE_ID}.${HUSH_CARD_FLAG}.outcome`]: outcome,
        });
        try { await refreshImmunity({ sourceActor, targetActor, activationId }); } catch (error) { console.error("Oleg's QoL | Hush immunity failed.", error); }
        if (outcome === "failure" || outcome === "criticalFailure") {
            const critical = outcome === "criticalFailure";
            try { await postForceDamage({ sourceActor, formula: critical ? "15d6" : "10d6" }); } catch (error) { console.error("Oleg's QoL | Hush force damage failed.", error); }
            try { await applySilence({ sourceActor, targetActor, activationId, duration: critical ? { value: 1, unit: "minutes" } : { value: 1, unit: "rounds" } }); } catch (error) { console.error("Oleg's QoL | Hush Silence failed.", error); }
        }
        return { ok: true, outcome };
    } finally { pendingSaveResolutions.delete(cardMessageId); }
}

async function runHushFlow({ actor, sourceToken, targetToken, feat, event }) {
    if (hasActiveHushImmunity(targetToken.actor, actor.uuid)) return ui.notifications.warn(localize("immune"));
    const choice = await chooseStrike(actor);
    if (!choice) return;
    const activationId = foundry.utils.randomID();
    const activation = {
        activationId, sourceActorUuid: actor.uuid, sourceTokenUuid: sourceToken.document.uuid,
        targetActorUuid: targetToken.actor.uuid, targetTokenUuid: targetToken.document.uuid,
        actionItemId: feat.id, profile: profileFromChoice(choice), combat: getCombatSnapshot(actor),
    };
    const begin = async ({ destination }) => {
        const teleported = await runWarpPathDirectTeleport({
            sourceToken, destination,
            onTeleport: () => executeAuthorityAsGM("teleportHush", {
                sourceActorUuid: actor.uuid, sourceTokenUuid: sourceToken.document.uuid, targetTokenUuid: targetToken.document.uuid,
                sceneUuid: canvas.scene.uuid, actionItemId: feat.id, activationId, profile: profileFromChoice(choice), destination,
            }, { notify: false }),
        });
        if (!teleported?.ok) {
            return ui.notifications.warn(localize("destinationRejected"));
        }
        for (const [id, other] of pendingActivations) if (other.sourceActorUuid === actor.uuid) pendingActivations.delete(id);
        for (const [attackMessageId, tracker] of strikeTrackers) if (tracker.sourceActorUuid === actor.uuid) strikeTrackers.delete(attackMessageId);
        pendingActivations.set(activationId, activation);
        try {
            await choice.map.variant.roll({ event, target: targetToken, options: [hushStrikeMarker(activationId)] });
        } catch (error) {
            console.error("Oleg's QoL | Hush Strike failed.", error);
            ui.notifications.error(localize("strikeFailed"));
        } finally {
            pendingActivations.delete(activationId);
        }
    };
    await startWarpPathSelection({
        sourceToken, actionItemId: feat.id, localize: (key, data) => game.i18n.format(`OLEGSQOL.${key}`, data), range: HUSH_RANGE, localizationPrefix: "veilDancer.hush",
        validateDestination: ({ position }) => validateHushDestination({ sourceToken, targetToken, position, range: HUSH_RANGE, strike: profileFromChoice(choice) }),
        onSelected: begin,
    });
}

export function ensureHushNativeUse(actor) {
    const feat = actor?.itemTypes?.feat?.find((item) => slug(item) === HUSH_FEAT_SLUG) ?? null;
    if (!feat || !hasVeilDancerDedication(actor) || feat.system?.selfEffect) return false;
    feat.system.selfEffect = { uuid: feat.uuid, name: feat.name };
    return true;
}

export function bindHushNativeUse(sheet, html) {
    const root = html instanceof HTMLElement ? html : html?.[0] ?? null;
    const actor = sheet?.actor ?? null;
    if (!(root instanceof HTMLElement) || !isCreatureActor(actor) || !hasVeilDancerDedication(actor)) return;
    for (const button of root.querySelectorAll("button[data-action='use-action']")) {
        const actionRow = button.closest("[data-item-id]");
        const feat = actor.items?.get(actionRow?.dataset.itemId) ?? null;
        const actionIcon = actionRow?.closest("[data-group='actions-tabs']") ? actionRow.querySelector("a.icon.item-image > img") : null;
        if (slug(feat) === HUSH_FEAT_SLUG) actionIcon?.setAttribute("src", PF2E_TWO_ACTIONS_ICON);
        if (slug(feat) !== HUSH_FEAT_SLUG || button.dataset[NATIVE_USE_BOUND] === "true") continue;
        button.dataset[NATIVE_USE_BOUND] = "true";
        button.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!getPartTheVeilEffects(actor).length) return ui.notifications.warn(localize("partTheVeilRequired"));
            const sourceToken = getSourceToken(actor);
            if (!sourceToken) return ui.notifications.warn(localize("tokenMissing"));
            const target = selectedTarget();
            if (!target.target) return ui.notifications.warn(localize(target.code));
            void runHushFlow({ actor, sourceToken, targetToken: target.target, feat, event });
        }, { capture: true });
    }
}

export function handleHushChatMessage(message, _options, userId) {
    purgeExpiredTrackers();
    const context = message?.flags?.pf2e?.context ?? null;
    if (!context || userId !== game.user?.id || message.author?.id !== game.user?.id) return;
    if (context.type === "attack-roll" && context.action === "strike") {
        const activation = findPendingHushActivation(message);
        if (!activation) return;
        const { activationId } = activation;
        pendingActivations.delete(activationId);
        if (!["success", "criticalSuccess"].includes(context.outcome)) return;
        const tracker = { ...activation, attackMessageId: message.id };
        strikeTrackers.set(message.id, tracker);
        void message.update({ [`flags.${MODULE_ID}.${HUSH_CARD_FLAG}.attackTracker`]: { activationId, attackMessageId: message.id, sourceActorUuid: activation.sourceActorUuid, targetTokenUuid: activation.targetTokenUuid, profile: activation.profile, combat: activation.combat } });
        return;
    }
    if (context.type !== "damage-roll") return;
    for (const [attackMessageId, tracker] of strikeTrackers) {
        if (!trackerStillCurrent(tracker)) { strikeTrackers.delete(attackMessageId); continue; }
        if (!hasHushDamageMarker(message, tracker.activationId)) continue;
        strikeTrackers.delete(attackMessageId);
        void createSaveCard(tracker).catch((error) => console.error("Oleg's QoL | Hush save card failed.", error));
        return;
    }
}

function bindTrackedStrikeDamage(message, root, tracker) {
    const context = message?.flags?.pf2e?.context ?? null;
    const attack = message?._attack ?? null;
    if (!(root instanceof HTMLElement) || context?.type !== "attack-roll" || context?.action !== "strike" || !attack || !tracker?.activationId) return;
    for (const button of root.querySelectorAll('button[data-action="strike-damage"]')) {
        if (button.dataset.olegsQolHushDamageBound === "true") continue;
        button.dataset.olegsQolHushDamageBound = "true";
        button.addEventListener("click", async (event) => {
            event.preventDefault();
            event.stopImmediatePropagation();
            const method = button.dataset.outcome === "success" ? "damage" : "critical";
            await attack[method]?.({
                event,
                altUsage: context.altUsage ?? null,
                mapIncreases: [0, 1, 2].includes(context.mapIncreases) ? context.mapIncreases : null,
                checkContext: context,
                target: message.target?.token?.object ?? null,
                // PF2e persists this option on the resulting damage context.
                options: [hushDamageMarker(tracker.activationId)],
            });
        }, { capture: true });
    }
}

export function bindHushChatActions(message, html) {
    const data = message?.flags?.[MODULE_ID]?.[HUSH_CARD_FLAG] ?? null;
    const root = html instanceof HTMLElement ? html : html?.[0] ?? null;
    const tracker = data?.attackTracker ?? null;
    if (tracker) bindTrackedStrikeDamage(message, root, tracker);
    const button = root?.querySelector?.("button[data-olegs-qol-hush-save]");
    if (!data || !(button instanceof HTMLButtonElement) || button.dataset[CARD_BOUND] === "true") return;
    if (data.resolved || data.resolving) { button.disabled = true; return; }
    button.dataset[CARD_BOUND] = "true";
    button.addEventListener("click", (event) => {
        event.preventDefault();
        button.disabled = true;
        void executeAuthorityAsGM("resolveHushSave", { sourceActorUuid: data.sourceActorUuid, cardMessageId: message.id, activationId: data.activationId }, { notify: false })
            .then((result) => { if (!result?.ok) { button.disabled = false; ui.notifications.warn(localize("saveUnavailable")); } })
            .catch(() => { button.disabled = false; ui.notifications.warn(localize("saveUnavailable")); });
    });
}

export function handleHushCombatUpdate(combat) {
    for (const [attackMessageId, tracker] of strikeTrackers) {
        if (tracker.combat?.combatId === combat?.id && !trackerStillCurrent(tracker)) strikeTrackers.delete(attackMessageId);
    }
}

export function clearHushTrackersForCombat(combat) {
    for (const [attackMessageId, tracker] of strikeTrackers) if (tracker.combat?.combatId === combat?.id) strikeTrackers.delete(attackMessageId);
}

/** Read-only view for Diagnostics. It intentionally does not purge trackers. */
export function getHushTransientDiagnostics() {
    return [
        ...[...pendingActivations.values()].filter((entry) => !trackerStillCurrent(entry)),
        ...[...strikeTrackers.values()].filter((entry) => !trackerStillCurrent(entry)),
    ].map(({ sourceActorUuid }) => ({ sourceActorUuid }));
}

export { teleportHushAuthority, resolveHushSaveAuthority };
