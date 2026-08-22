import { runeRegistry } from "./runesmith/rune-registry.mjs";
import {
    canManageRunesmithRepertoire,
    closeAllRunesmithRepertoireApplications,
    closeRunesmithRepertoireForActor,
    getKnownRunesmithContentIds,
    getRunicRepertoireMaximum,
    getRunesmithCharacterLevel,
    openRunesmithRepertoire,
    sendRunesmithCompositeRuneCardToChat,
    sendRunesmithRuneCardToChat,
} from "./runesmith/repertoire-app.mjs";
import {
    canEtchRunesmithRune,
    getAvailableRunicApplications,
    attachEtchedRunesmithDiacritic,
    attachTracedRunesmithDiacritic,
    configureEtchedRunesmithApplication,
    getEtchedRunesmithEntries,
    getTracedRunesmithEntries,
    isRunesmithInActiveCombat,
    openEtchRunesmithRune,
    openTraceRunesmithRune,
    prepareTracedRuneAuthority,
    applyTracedRuneAuthority,
    clearTracedRunesmithCombatAuthority,
    keepTracedRunesmithCombatAuthority,
    getTracedRuneCombatTurnKey,
    processTracedRunesmithCombatTurnAuthority as processTracedRunesmithCombatTurnAuthorityImpl,
    reconcileTracedRunesmithPlaceholdersAuthority as reconcileTracedRunesmithPlaceholdersAuthorityImpl,
    synchronizeTracedRunePlaceholderAuthority,
    removeTracedRunePlaceholderAuthority,
    matchesEtchDamageRequirement,
    removeEtchedRunesmithDiacritic,
    retraceRunesmithApplicationAuthority,
    removeEtchedRunesmithApplication,
    removeTracedRunesmithApplication,
    removeTracedRunesmithDiacritic,
    replaceTracedRunesmithDiacritic,
    replaceEtchedRunesmithDiacritic,
} from "./runesmith/etched-runes.mjs";
import {
    getRunesmithDiacriticCooldownEffect,
    startRunesmithDiacriticCooldown,
} from "./runesmith/diacritic-cooldowns.mjs";
import { grantRunesmithPerTraceOverride } from "./runesmith/diacritic-per-trace.mjs";
import { getEtchTargetProfile } from "./runesmith/etch-target-profiles.mjs";
import {
    applyRunesmithPreparedResistanceAdjustments,
    getAtrylResistanceReduction,
    getCamonicaPassiveDamage,
    getCruonignScaling,
    getGermantriaHealing,
    getKojastriEnergyType,
    getKojastriScaling,
    getOljinexHardnessBonus,
    getRanshuPassiveDamage,
    getThullaxResistanceReduction,
    removePassiveRuneEffects,
    reconcilePassiveRuneEffects,
    synchronizePassiveRuneEffects,
} from "./runesmith/passive-rune-effects.mjs";
import {
    getCruonignPostIwrVoidDamage,
    isCruonignIwrAdapterSupported,
} from "./runesmith/cruonign-iwr-adapter.mjs";
import {
    executeAuthorityAsGM,
    initializeSocketLibAuthority,
} from "./authority/socketlib-authority.mjs";
import {
    normalizeRunicEntryActionIntent,
    RUNIC_ENTRY_ACTIONS,
    RunicEntryActionRegistry,
} from "./runesmith/runic-entry-action-registry.mjs";
import {
    getInvocationDamagePresentation,
    getInvocationDiacriticModifier,
    isInvocationDiacriticModifier,
    isTiDamageType,
    TI_DAMAGE_TYPES,
} from "./runesmith/diacritic-invocation-modifiers.mjs";
import {
    getCompositeRuneName,
    isEnCompatibleDamageRuneContentId,
    isFobCompatibleBaseRuneContentId,
    validAttachedDiacritic,
} from "./runesmith/diacritic-compatibility.mjs";
import { mountRunicEntryController } from "./runesmith/runic-entry-controller.mjs";
import { buildRunicEntryViewModel } from "./runesmith/runic-entry-view-model.mjs";
import { openQuickDamage } from "./quick-damage/quick-damage-app.mjs";

const MODULE_ID = "olegs-qol";
const MODULE_TITLE = "Oleg's QoL";
const I18N_PREFIX = "OLEGSQOL";
// These are the locale files declared in module.json. The value is only used
// when an authoritative client has to create chat content for another user.
const SUPPORTED_FOUNDRY_LANGUAGES = Object.freeze(["ru", "en"]);
const DEFAULT_FOUNDRY_LANGUAGE = "en";
const MODULE_VERSION = "0.0.40";
const PF2E_SUPPORTED_VERSION = Object.freeze([8, 4, 0]);
const RUNESMITH_CLASS_SLUG = "runesmith";
const ASTILLU_CONTENT_ID = "runesmith.rune.astillu";
const FEIKRIS_CONTENT_ID = "runesmith.rune.feikris";
const JURROZ_CONTENT_ID = "runesmith.rune.jurroz";
const ESVADIR_CONTENT_ID = "runesmith.rune.esvadir";
const REHGOG_CONTENT_ID = "runesmith.rune.rehgog";
const MARSSYL_CONTENT_ID = "runesmith.rune.marssyl";
const RANSHU_CONTENT_ID = "runesmith.rune.ranshu";
const SERTUM_CONTENT_ID = "runesmith.rune.sertum";
const TILUS_CONTENT_ID = "runesmith.rune.tilus";
const PLUUNA_CONTENT_ID = "runesmith.rune.pluuna";
const ATRYL_CONTENT_ID = "runesmith.rune.atryl";
const ORALOQ_CONTENT_ID = "runesmith.rune.oraloq";
const BARUIEL_CONTENT_ID = "runesmith.rune.baruiel";
const THULLAX_CONTENT_ID = "runesmith.rune.thullax";
const CAMONICA_CONTENT_ID = "runesmith.rune.camonica";
const LYSKEL_CONTENT_ID = "runesmith.rune.lyskel";
const ZOHK_CONTENT_ID = "runesmith.rune.zohk";
const HOLTRIK_CONTENT_ID = "runesmith.rune.holtrik";
const OLJINEX_CONTENT_ID = "runesmith.rune.oljinex";
const CRUONIGN_CONTENT_ID = "runesmith.rune.cruonign";
const CRUONIGN_TEMP_HP_FLAG = "cruonignLeechingTempHp";
const GERMANTRIA_CONTENT_ID = "runesmith.rune.germantria";
const LEDRIA_CONTENT_ID = "runesmith.rune.ledria";
const ICHELSU_CONTENT_ID = "runesmith.rune.ichelsu";
const ULGATUS_CONTENT_ID = "runesmith.rune.ulgatus";
const YUDICI_CONTENT_ID = "runesmith.rune.yudici";
const KOJASTRI_CONTENT_ID = "runesmith.rune.kojastri";
const AV_DIACRITIC_CONTENT_ID = "runesmith.diacritic.av";
const PER_DIACRITIC_CONTENT_ID = "runesmith.diacritic.per";
const SUN_DIACRITIC_CONTENT_ID = "runesmith.diacritic.sun";
const NESH_DIACRITIC_CONTENT_ID = "runesmith.diacritic.nesh";
const ECK_DIACRITIC_CONTENT_ID = "runesmith.diacritic.eck";
const EN_DIACRITIC_CONTENT_ID = "runesmith.diacritic.en";
const FOB_DIACRITIC_CONTENT_ID = "runesmith.diacritic.fob";
const RUNE_SPECIFIC_ACTIONS_CONTENT_IDS = new Set([
    ATRYL_CONTENT_ID,
    FEIKRIS_CONTENT_ID,
    KOJASTRI_CONTENT_ID,
    RANSHU_CONTENT_ID,
    CAMONICA_CONTENT_ID,
    ORALOQ_CONTENT_ID,
    THULLAX_CONTENT_ID,
    ESVADIR_CONTENT_ID,
    LYSKEL_CONTENT_ID,
    ZOHK_CONTENT_ID,
    CRUONIGN_CONTENT_ID,
    GERMANTRIA_CONTENT_ID,
]);

function getAuthorityInvocationDiacriticModifier({ application, baseRune, applications, sourceActor, tiDamageType = null }) {
    return getInvocationDiacriticModifier({
        application,
        baseRune,
        applications,
        sourceActorUuid: sourceActor?.uuid,
        runesmithLevel: getRunesmithCharacterLevel(sourceActor),
        tiDamageType,
    });
}

function getInvocationPresentationRecord(record, application) {
    if (!record || !validAttachedDiacritic(application?.diacritic)) return record;
    const diacritic = runeRegistry.get(application.diacritic.contentId);
    const name = diacritic?.kind === "diacritic" ? getCompositeRuneName(record, diacritic) : null;
    return typeof name === "string" && name ? { ...record, name } : record;
}

function hasFobInvocationApplication(sourceActor, { contentId, applicationId, placement }) {
    if (!sourceActor?.uuid || !["etched", "traced"].includes(placement) ||
        !isFobCompatibleBaseRuneContentId(contentId) || typeof applicationId !== "string" || !applicationId) {
        return false;
    }
    const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
    const application = Array.isArray(applications)
        ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === contentId)
        : null;
    return validAttachedDiacritic(application?.diacritic) && application.diacritic.contentId === FOB_DIACRITIC_CONTENT_ID;
}

function getEnInvocationApplication(sourceActor, { contentId, applicationId, placement }) {
    if (!sourceActor?.uuid || !["etched", "traced"].includes(placement) ||
        !isEnCompatibleDamageRuneContentId(contentId) || typeof applicationId !== "string" || !applicationId) {
        return null;
    }
    const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
    const application = Array.isArray(applications)
        ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === contentId)
        : null;
    return validAttachedDiacritic(application?.diacritic) &&
        application.diacritic.contentId === EN_DIACRITIC_CONTENT_ID &&
        typeof application.bearerActorUuid === "string" && application.bearerActorUuid
        ? application
        : null;
}

function requiresInvocationDiacriticModifier(application) {
    return ["runesmith.diacritic.ur", "runesmith.diacritic.kit", "runesmith.diacritic.ti", ECK_DIACRITIC_CONTENT_ID, "runesmith.diacritic.inth", "runesmith.diacritic.sar"]
        .includes(application?.diacritic?.contentId);
}

function getDiacriticInvocationSnapshot(sourceActor, { contentId, applicationId, placement }) {
    if (!sourceActor?.uuid || !["etched", "traced"].includes(placement) ||
        typeof contentId !== "string" || typeof applicationId !== "string") return null;
    const application = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement]
        ?.find((entry) => entry?.applicationId === applicationId && entry?.contentId === contentId);
    return [AV_DIACRITIC_CONTENT_ID, PER_DIACRITIC_CONTENT_ID, SUN_DIACRITIC_CONTENT_ID, NESH_DIACRITIC_CONTENT_ID].includes(application?.diacritic?.contentId)
        ? foundry.utils.deepClone(application)
        : null;
}

function getInvocationChatMessage(sourceActor, payload, existingMessageIds) {
    return (game.messages?.contents ?? []).find((entry) =>
        !existingMessageIds.has(entry.id) &&
        entry?.flags?.[MODULE_ID]?.runesmithInvoke?.sourceActorUuid === sourceActor.uuid &&
        entry.flags[MODULE_ID].runesmithInvoke.contentId === payload.contentId &&
        entry.flags[MODULE_ID].runesmithInvoke.applicationId === payload.applicationId
    ) ?? null;
}

function withDiacriticPostInvoke(handler) {
    return async (payload) => {
        const sourceActor = typeof payload?.sourceActorUuid === "string"
            ? await fromUuid(payload.sourceActorUuid)
            : null;
        const snapshot = sourceActor?.documentName === "Actor"
            ? getDiacriticInvocationSnapshot(sourceActor, payload)
            : null;
        const existingMessageIds = snapshot ? new Set((game.messages?.contents ?? []).map((message) => message.id)) : null;
        const result = await handler(payload);
        if (!result?.ok || !snapshot || !sourceActor?.uuid) return result;

        const current = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[payload.placement] ?? [];
        if (current.some((application) => application?.applicationId === snapshot.applicationId)) return result;
        if (snapshot.diacritic?.contentId !== SUN_DIACRITIC_CONTENT_ID) {
            const diacriticContentId = snapshot.diacritic?.contentId;
            const invocationFlag = { [AV_DIACRITIC_CONTENT_ID]: "av", [PER_DIACRITIC_CONTENT_ID]: "per", [NESH_DIACRITIC_CONTENT_ID]: "nesh" }[diacriticContentId];
            const message = getInvocationChatMessage(sourceActor, payload, existingMessageIds);
            if (message && invocationFlag) await message.update({ [`flags.${MODULE_ID}.runesmithInvoke.${invocationFlag}`]: true });
            if (diacriticContentId === PER_DIACRITIC_CONTENT_ID) {
                try {
                    if (!await grantRunesmithPerTraceOverride(sourceActor, payload.contentId)) {
                        console.error("Oleg's QoL | Failed to grant Per- Trace permission.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId, contentId: payload.contentId });
                        return result;
                    }
                } catch (error) {
                    console.error("Oleg's QoL | Failed to grant Per- Trace permission.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId, contentId: payload.contentId, error });
                    return result;
                }
            }
            try {
                if (!await startRunesmithDiacriticCooldown(sourceActor, diacriticContentId)) {
                    console.error("Oleg's QoL | Failed to create Runesmith diacritic cooldown Effect.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId, contentId: diacriticContentId });
                }
            } catch (error) {
                console.error("Oleg's QoL | Failed to create Runesmith diacritic cooldown Effect.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId, contentId: diacriticContentId, error });
            }
            return result;
        }
        try {
            if (!await startRunesmithDiacriticCooldown(sourceActor, SUN_DIACRITIC_CONTENT_ID)) {
                console.error("Oleg's QoL | Failed to create Sun diacritic cooldown Effect.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId });
            }
        } catch (error) {
            console.error("Oleg's QoL | Failed to create Sun diacritic cooldown Effect.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId, error });
        }
        try {
            const retraced = await retraceRunesmithApplicationAuthority({ sourceActor, application: snapshot });
            if (!retraced?.ok) console.error("Oleg's QoL | Failed to retrace a Sun diacritic invocation.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId, code: retraced?.code ?? "traceFailed" });
        } catch (error) {
            console.error("Oleg's QoL | Failed to retrace a Sun diacritic invocation.", { sourceActorUuid: sourceActor.uuid, applicationId: snapshot.applicationId, error });
        }
        return result;
    };
}

function getPresentedInvocationDiacriticModifier(sourceActor, payload) {
    const applications = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[payload?.placement];
    const application = Array.isArray(applications)
        ? applications.find((entry) => entry?.applicationId === payload?.applicationId && entry?.contentId === payload?.contentId)
        : null;
    const baseRune = runeRegistry.get(payload?.contentId);
    if (!application || baseRune?.kind !== "rune") return null;
    const modifier = getAuthorityInvocationDiacriticModifier({ application, baseRune, applications, sourceActor });
    return [ECK_DIACRITIC_CONTENT_ID, "runesmith.diacritic.inth", "runesmith.diacritic.sar"].includes(modifier?.contentId)
        ? modifier
        : null;
}

function withSanctifiedInvocationPresentation(handler) {
    return async (payload) => {
        let sourceActor = null;
        try {
            sourceActor = typeof payload?.sourceActorUuid === "string" ? await fromUuid(payload.sourceActorUuid) : null;
        } catch {
            return handler(payload);
        }
        if (sourceActor?.documentName !== "Actor") return handler(payload);
        await runeRegistry.initialize();
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[payload?.placement];
        const application = Array.isArray(applications)
            ? applications.find((entry) => entry?.applicationId === payload?.applicationId && entry?.contentId === payload?.contentId)
            : null;
        const modifier = getPresentedInvocationDiacriticModifier(sourceActor, payload);
        const hasFob = hasFobInvocationApplication(sourceActor, payload);
        const enApplication = getEnInvocationApplication(sourceActor, payload);
        if ([ECK_DIACRITIC_CONTENT_ID, "runesmith.diacritic.inth", "runesmith.diacritic.sar"].includes(application?.diacritic?.contentId) && !modifier) {
            return { ok: false, code: "diacritic-application-unavailable" };
        }
        if (!modifier && !hasFob && !enApplication) return handler(payload);
        const existingMessageIds = new Set((game.messages?.contents ?? []).map((message) => message.id));
        const result = await handler(payload);
        if (!result?.ok) return result;
        const message = (game.messages?.contents ?? []).find((entry) =>
            !existingMessageIds.has(entry.id) &&
            entry?.flags?.[MODULE_ID]?.runesmithInvoke?.sourceActorUuid === sourceActor.uuid &&
            entry.flags[MODULE_ID].runesmithInvoke.contentId === payload.contentId &&
            entry.flags[MODULE_ID].runesmithInvoke.applicationId === payload.applicationId
        );
        if (message) {
            const changes = {};
            if (modifier) changes[`flags.${MODULE_ID}.runesmithInvoke.diacriticModifier`] = modifier;
            if (hasFob) changes[`flags.${MODULE_ID}.runesmithInvoke.fob`] = true;
            if (enApplication) {
                changes[`flags.${MODULE_ID}.runesmithInvoke.en`] = true;
                changes[`flags.${MODULE_ID}.runesmithInvoke.enBearerActorUuid`] = enApplication.bearerActorUuid;
            }
            await message.update(changes);
        }
        if (!modifier) return result;
        if (modifier.contentId === ECK_DIACRITIC_CONTENT_ID) {
            try {
                await applyEckAdjacentPersistentSpiritDamage({ sourceActor, modifier });
            } catch (error) {
                // This must remain silent to players: an Eck- target may be
                // hidden, and the base Invocation has already resolved.
                console.error("Oleg's QoL | Eck persistent spirit damage failed.", {
                    sourceActorUuid: sourceActor.uuid,
                    applicationId: modifier.applicationId,
                    error,
                });
            }
        }
        return result;
    };
}

async function getEckBearerToken(modifier) {
    const bearerActor = await fromUuid(modifier.bearerActorUuid);
    if (bearerActor?.documentName !== "Actor" || canvas.scene?.documentName !== "Scene") return null;
    if (modifier.bearerTokenUuid) {
        const tokenDocument = await fromUuid(modifier.bearerTokenUuid);
        const token = canvas.tokens?.placeables?.find((entry) => entry?.document?.uuid === tokenDocument?.uuid) ?? null;
        return token?.actor?.uuid === bearerActor.uuid && token.document?.parent?.id === canvas.scene.id
            ? token
            : null;
    }
    // Etched applications historically store the bearer Actor and only store
    // a token when the application selected one. Resolve a token only when
    // that Actor has exactly one active scene presence, so an application
    // never spills from one bearer onto another token of the same Actor.
    const activeTokens = (bearerActor.getActiveTokens?.(false, true) ?? bearerActor.getActiveTokens?.() ?? [])
        .map((entry) => entry?.object ?? entry)
        .filter((token) => token?.actor?.uuid === bearerActor.uuid && token.document?.parent?.id === canvas.scene.id);
    return activeTokens.length === 1 ? activeTokens[0] : null;
}

function getEckAdjacentEnemyTokens(sourceActor, bearerToken) {
    const scene = bearerToken?.document?.parent ?? null;
    if (sourceActor?.documentName !== "Actor" || scene?.documentName !== "Scene" || canvas.scene?.id !== scene.id ||
        typeof bearerToken.distanceTo !== "function") return [];
    const recipients = new Map();
    for (const token of canvas.tokens?.placeables ?? []) {
        const actor = token?.actor;
        if (token === bearerToken || token?.document?.parent?.id !== scene.id || !actor?.isOfType?.("creature") ||
            actor.uuid === bearerToken.actor?.uuid || !actor.isEnemyOf?.(sourceActor)) continue;
        const distance = Number(bearerToken.distanceTo(token));
        // TokenPF2e#distanceTo measures occupied token bounds rather than
        // token centres, including differing token footprints.
        if (!Number.isFinite(distance) || distance > 5 || recipients.has(actor.uuid)) continue;
        recipients.set(actor.uuid, token);
    }
    return [...recipients.values()];
}

async function applyEckPersistentSpiritDamageToTarget({ targetToken, dice }) {
    const targetActor = targetToken?.actor;
    if (targetActor?.documentName !== "Actor" || !Number.isInteger(dice) || ![1, 2].includes(dice)) return false;
    const DamageRollClass = game.pf2e?.DamageRoll ?? CONFIG.Dice?.rolls?.find?.((RollClass) => RollClass.name === "DamageRoll") ?? null;
    if (typeof DamageRollClass !== "function") return false;
    const roll = await new DamageRollClass(`${dice}d8[persistent,spirit]`).evaluate();
    const damageData = {
        damage: roll,
        token: targetToken,
        item: null,
        rollOptions: new Set(["item:type:spell", "item:slug:eck", "item:magical", "origin:action:slug:eck"]),
        skipIWR: false,
        shieldBlockRequest: false,
        breakdown: ["Eck persistent spirit damage"],
        notes: [],
        outcome: null,
        final: false,
    };
    // Apply through the PF2e damage pipeline without creating a ChatMessage.
    // That lets PF2e create/replace the standard persistent-damage condition
    // while revealing neither the target nor the number of targets.
    if (typeof originalApplyDamage === "function") await originalApplyDamage.call(targetActor, damageData);
    else if (typeof targetActor.applyDamage === "function") await targetActor.applyDamage(damageData);
    else return false;
    return true;
}

async function applyEckAdjacentPersistentSpiritDamage({ sourceActor, modifier }) {
    if (!isInvocationDiacriticModifier(modifier) || modifier.contentId !== ECK_DIACRITIC_CONTENT_ID ||
        sourceActor?.uuid !== modifier.sourceActorUuid) return;
    const bearerToken = await getEckBearerToken(modifier);
    if (!bearerToken) return;
    for (const targetToken of getEckAdjacentEnemyTokens(sourceActor, bearerToken)) {
        await applyEckPersistentSpiritDamageToTarget({
            targetToken,
            dice: modifier.persistentSpiritDice,
        });
    }
}

function localizeInvocationDamageType(damageType) {
    const suffix = typeof damageType === "string" ? `${damageType[0]?.toUpperCase() ?? ""}${damageType.slice(1)}` : "";
    return localizeModule(`Runesmith.invocationDamageType${suffix}`);
}

function getInvocationDamageButtonLabel({ data, baseDamageType, fallbackLabel, modifier = null }) {
    const presentation = getInvocationDamagePresentation({
        formula: data.formula,
        displayFormula: data.displayFormula,
        damageType: baseDamageType,
        modifier,
    });
    if (presentation.displayFormula === data.displayFormula && presentation.damageType === baseDamageType) return fallbackLabel;
    return localizeModule("Runesmith.diacriticInvokeDamage", {
        formula: presentation.displayFormula,
        damageType: localizeInvocationDamageType(presentation.damageType),
    });
}

function getChatMessageInvocationDiacriticModifier(element) {
    const messageId = element?.closest?.("li.chat-message")?.dataset?.messageId;
    const modifier = game.messages?.get(messageId ?? "")?.flags?.[MODULE_ID]?.runesmithInvoke?.diacriticModifier;
    return isInvocationDiacriticModifier(modifier) ? modifier : null;
}

function getChatMessageInvocationRuneName(element, fallback = "") {
    const messageId = element?.closest?.("li.chat-message")?.dataset?.messageId;
    const name = game.messages?.get(messageId ?? "")?.flags?.[MODULE_ID]?.runesmithInvoke?.runeName;
    return typeof name === "string" && name ? name : fallback;
}

function getInvocationSaveModifiers({ targetActor, modifier }) {
    if (!isInvocationDiacriticModifier(modifier) || modifier.bearerSaveStatusPenalty !== -1 ||
        targetActor?.uuid !== modifier.bearerActorUuid || typeof game.pf2e?.Modifier !== "function") return [];
    return [new game.pf2e.Modifier({
        label: localizeModule("Runesmith.diacriticKitSavePenalty"),
        slug: "kit-diacritic-invocation-save",
        modifier: modifier.bearerSaveStatusPenalty,
        type: "status",
    })];
}

async function addInvocationDamageStatusBonus({ existingWindows, modifier }) {
    if (!isInvocationDiacriticModifier(modifier) || modifier.damageStatusBonus <= 0 || typeof game.pf2e?.Modifier !== "function") return;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve));
        const dialog = Object.values(ui.windows ?? {}).find((application) =>
            !existingWindows.has(application) && application?.formulaData?.base && application?.context?.type === "damage-roll");
        if (!dialog) continue;
        dialog.formulaData.modifiers.push(new game.pf2e.Modifier({
            label: localizeModule("Runesmith.diacriticUrDamageBonus", { value: modifier.damageStatusBonus }),
            slug: "ur-diacritic-invocation-damage",
            modifier: modifier.damageStatusBonus,
            type: "status",
        }));
        dialog.render(false);
        return;
    }
}

async function openInvocationDamageRoll({ sourceActor, root, formula, modifier = null }) {
    if (!(root instanceof HTMLElement) || typeof formula !== "string") throw new Error("Runesmith invocation damage roll is unavailable.");
    const adjustedFormula = getInvocationDamagePresentation({ formula, displayFormula: formula, damageType: null, modifier }).formula;
    const traits = getInvocationDamageTraitSuffix(modifier);
    const enriched = await TextEditor.enrichHTML(`@Damage[${adjustedFormula}|baseFormula:${adjustedFormula}|immutable:true${traits}]`, {
        relativeTo: sourceActor,
        rollData: sourceActor.getRollData?.() ?? {},
    });
    const container = document.createElement("div"); container.innerHTML = enriched;
    const link = container.querySelector("a[data-damage-roll]");
    if (!(link instanceof HTMLElement)) throw new Error("PF2e damage link is unavailable.");
    link.classList.add("olegs-qol-esvadir-hidden-roll"); root.append(link);
    try {
        const existingWindows = new Set(Object.values(ui.windows ?? {}));
        const roll = TextEditor._onClickInlineRoll({ target: link, ctrlKey: false, metaKey: false, shiftKey: modifier?.damageStatusBonus > 0 ? false : !game.user?.settings?.showDamageDialogs });
        await addInvocationDamageStatusBonus({ existingWindows, modifier });
        await roll;
    } finally { link.remove(); }
}

function getInvocationDamageTraitSuffix(modifier = null) {
    const damageTraits = isInvocationDiacriticModifier(modifier)
        ? [modifier.nonlethal ? "nonlethal" : null, modifier.damageTrait].filter(Boolean)
        : [];
    return damageTraits.length ? `|traits:${damageTraits.join(",")}` : "";
}
const JURROZ_OFF_GUARD_EFFECT_ID = "JurzOffGuard0001";
const JURROZ_OFF_GUARD_EFFECT_UUID = `Compendium.${MODULE_ID}.effects.Item.${JURROZ_OFF_GUARD_EFFECT_ID}`;
const JURROZ_INVOCATION_EFFECT_TEMPLATE_ID = "JurrozInvOffG001";
const JURROZ_INVOCATION_EFFECT_TEMPLATE_UUID = `Compendium.${MODULE_ID}.effects.Item.${JURROZ_INVOCATION_EFFECT_TEMPLATE_ID}`;
const ULGATUS_INVOCATION_EFFECT_TEMPLATE_IDS = Object.freeze({
    10: "UlgatusInv010000",
    20: "UlgatusInv020000",
});
const PF2E_OFF_GUARD_CONDITION_UUID = "Compendium.pf2e.conditionitems.Item.AJh5ex99aV6VTggg";
const JURROZ_OFF_GUARD_FLAG = "jurrozOffGuard";
const JURROZ_INVOCATION_EFFECT_FLAG = "jurrozInvocationEffect";
const ICHELSU_REVEALING_EYES_FLAG = "ichelsuRevealingEyes";
const YUDICI_INVOCATION_FLAG = "yudiciInvocation";
const ULGATUS_INVOCATION_FLAG = "ulgatusInvocation";
const ULGATUS_REPLAY_OPTION = "olegsQolUlgatusReplay";
const ULGATUS_ACTIVE_EFFECT_ROLE = "ulgatus-active";
const ULGATUS_COOLDOWN_EFFECT_ROLE = "ulgatus-cooldown";
const ULGATUS_PROTECTED_CONDITION_SLUGS = new Set(["drained", "enfeebled", "sickened"]);
const ICHELSU_FLAT_CHECK_REGISTRATION = Symbol.for("olegs-qol.ichelsu-flat-check-registration");
const registeredIchelsuFlatCheckApis = new WeakSet();
const OLJINEX_INVOCATION_FLAG = "oljinexInvocation";
const OLJINEX_REMINDER_FLAG = "oljinexTurnReminder";
const ESVADIR_INVOCATION_FLAG = "esvadirInvocation";
const ESVADIR_INVOCATION_OPTION_PREFIX = "olegs-qol:esvadir-invocation:";
const RANSHU_INVOCATION_FLAG = "ranshuInvocation";
const RANSHU_INVOCATION_OPTION_PREFIX = "olegs-qol:ranshu-invocation:";
const RANSHU_REMINDER_FLAG = "ranshuTurnReminder";
const CAMONICA_INVOCATION_FLAG = "camonicaInvocation";
const CAMONICA_INVOCATION_OPTION_PREFIX = "olegs-qol:camonica-invocation:";
const CAMONICA_REMINDER_FLAG = "camonicaTurnReminder";
const ATRYL_INVOCATION_FLAG = "atrylInvocation";
const ORALOQ_INVOCATION_FLAG = "oraloqInvocation";
const ATRYL_INVOCATION_OPTION_PREFIX = "olegs-qol:atryl-invocation:";
const THULLAX_INVOCATION_FLAG = "thullaxInvocation";
const THULLAX_INVOCATION_OPTION_PREFIX = "olegs-qol:thullax-invocation:";
const LYSKEL_INVOCATION_FLAG = "lyskelInvocation";
const LYSKEL_INVOCATION_OPTION_PREFIX = "olegs-qol:lyskel-invocation:";
const LYSKEL_REMINDER_FLAG = "lyskelTurnReminder";
const ZOHK_REMINDER_FLAG = "zohkTurnReminder";
const LYSKEL_REGION_FLAG = "lyskelSnowRegion";
const PLUUNA_DAZZLED_EFFECT_ID = "PluunaDazzled001";
const PLUUNA_DAZZLED_EFFECT_UUID = `Compendium.${MODULE_ID}.effects.Item.${PLUUNA_DAZZLED_EFFECT_ID}`;
const PF2E_DAZZLED_CONDITION_UUID = "Compendium.pf2e.conditionitems.Item.TkIyaNPgTZFBCCuh";
const LYSKEL_CLUMSY_EFFECT_ID = "AeWanRWKUZs3CwYB";
const LYSKEL_CLUMSY_EFFECT_UUID = `Compendium.${MODULE_ID}.effects.Item.${LYSKEL_CLUMSY_EFFECT_ID}`;
const NEXT_STRIKE_EFFECT_FLAG = "nextStrikeEffect";
const REHGOG_INVOCATION_FLAG = "rehgogInvocation";
const REHGOG_DAMAGE_RESERVATION_FLAG = "rehgogDamageReservation";
const MARSSYL_INVOCATION_FLAG = "marssylInvocation";
const MARSSYL_DAMAGE_RESERVATION_FLAG = "marssylDamageReservation";
const MARSSYL_SAVE_OPTION_PREFIX = "olegs-qol:marssyl-invocation:";
const REHGOG_DEBUG_PREFIX = "[Oleg's QoL][RehgogDebug]";
const pendingEsvadirInvocations = new Set();
const pendingCruonignInvocations = new Set();
const pendingGermantriaInvocations = new Set();
const pendingAstilluInvocations = new Set();
const pendingFeikrisInvocations = new Set();
const pendingJurrozInvocations = new Set();
const pendingJurrozAttackMessages = new Set();
const pendingEsvadirDamage = new Set();
const pendingEsvadirSaveResolutionRequests = new Set();
const pendingRanshuInvocations = new Set();
const pendingSertumInvocations = new Set();
const pendingTilusInvocations = new Set();
const pendingPluunaInvocations = new Set();
const pendingLedriaInvocations = new Set();
const pendingIchelsuInvocations = new Set();
const pendingYudiciInvocations = new Set();
const pendingUlgatusInvocations = new Set();
const pendingUlgatusConditionChanges = new Set();
const pendingKojastriInvocations = new Set();
const pendingRanshuSaveResolutionRequests = new Set();
const pendingRanshuTurnReminders = new Set();
const pendingCamonicaInvocations = new Set();
const pendingCamonicaSaveResolutionRequests = new Set();
const pendingCamonicaTurnReminders = new Set();
const pendingHoltrikInvocations = new Set();
const pendingOljinexInvocations = new Set();
const pendingOljinexTurnReminders = new Set();
const pendingAtrylInvocations = new Set();
const pendingOraloqInvocations = new Set();
const pendingBaruielInvocations = new Set();
const pendingAtrylSaveResolutionRequests = new Set();
const pendingThullaxInvocations = new Set();
const pendingThullaxSaveResolutionRequests = new Set();
const pendingThullaxSaveResolutions = new Set();
const pendingLyskelInvocations = new Set();
const pendingLyskelSaveResolutionRequests = new Set();
const pendingLyskelTurnReminders = new Set();
const pendingZohkInvocations = new Set();
const pendingZohkTurnReminders = new Set();
const pendingRehgogInvocations = new Set();
const pendingMarssylInvocations = new Set();
const pendingMarssylSaveResolutions = new Set();
const pendingNextStrikeEffectClaims = new Set();
const processedNextStrikeEffectMessages = new Map();
const pendingRehgogDamageReservations = new Set();
const RUNESMITH_PREPARE_WRAPPER_MARKER = Symbol.for("olegs-qol-runesmith-prepare-wrapper");
const RUNIC_ENTRY_DEBUG_PREFIX = "[Oleg's QoL][Runic Entry Debug]";
const RUNESMITH_HIDE_EMPTY_LEVELS_SETTING = "hideEmptyRunicLevels";
const RUNESMITH_CHANGES_ENABLED_SETTING = "runesmithChangesEnabled";
const RUNESMITH_LEVELS = Object.freeze([1, 5, 9, 13, 17]);
const RUNIC_ENTRY_TEMPLATE =
    `modules/${MODULE_ID}/templates/runesmith/runic-entry.hbs`;
const runicEntryWarnings = new Set();
const runicEntrySheets = new Map();
let runicEntryActionRegistry = null;
const tracedRuneCombatSnapshots = new Map();
const jurrozCombatSnapshots = new Map();
const tracedRuneCombatEndDialogs = new Set();
const DEV_MODE_MENU_KEY = "settingsMenu";
const DEV_MODE_MENU_ID = `${MODULE_ID}.${DEV_MODE_MENU_KEY}`;

function debugRunicEntry(message, details = {}) {
    console.info(RUNIC_ENTRY_DEBUG_PREFIX, message, details);
}

function debugRunicEntryError(message, error, details = {}) {
    console.error(RUNIC_ENTRY_DEBUG_PREFIX, message, {
        ...details,
        error,
        stack: error?.stack,
    });
}

function isRunesmithChangesEnabled() {
    try {
        return Boolean(game.settings.get(MODULE_ID, RUNESMITH_CHANGES_ENABLED_SETTING));
    } catch {
        return false;
    }
}

function isModuleRunesmithEffect(effect) {
    if (effect?.type !== "effect") return false;
    const flags = effect.flags?.[MODULE_ID] ?? {};
    const passive = flags.passiveRuneEffect;
    const traced = flags.tracedRunePlaceholder;
    return Boolean(
        (typeof passive?.applicationId === "string" &&
            typeof passive.contentId === "string" &&
            typeof passive.sourceActorUuid === "string" &&
            typeof passive.bearerActorUuid === "string" &&
            passive.contentId.startsWith("runesmith.rune.")) ||
        (traced?.type === "traced-rune-placeholder" &&
            typeof traced.applicationId === "string" &&
            typeof traced.contentId === "string" &&
            traced.contentId.startsWith("runesmith.rune.")) ||
        (typeof flags.atrylDazzled?.invocationId === "string" &&
            typeof flags.atrylDazzled?.sourceActorUuid === "string") ||
        (typeof flags.camonicaStupefied?.invocationId === "string" &&
            typeof flags.camonicaStupefied?.sourceActorUuid === "string") ||
        (typeof flags.pluunaInvocationLight?.sourceActorUuid === "string") ||
        flags.pluunaStealthPenaltyTemplate?.feature === "runesmith.rune.pluuna" ||
        flags.yudiciAcBonusTemplate?.feature === "runesmith.rune.yudici" ||
        (typeof flags[YUDICI_INVOCATION_FLAG]?.invocationId === "string" &&
            typeof flags[YUDICI_INVOCATION_FLAG]?.sourceActorUuid === "string") ||
        (typeof flags[ULGATUS_INVOCATION_FLAG]?.sourceActorUuid === "string" &&
            typeof flags[ULGATUS_INVOCATION_FLAG]?.applicationId === "string") ||
        (typeof flags.holtrikInvocation?.sourceActorUuid === "string") ||
        (typeof flags[ICHELSU_REVEALING_EYES_FLAG]?.invocationId === "string" &&
            typeof flags[ICHELSU_REVEALING_EYES_FLAG]?.sourceActorUuid === "string") ||
        (typeof flags[JURROZ_OFF_GUARD_FLAG]?.applicationId === "string" &&
            typeof flags[JURROZ_OFF_GUARD_FLAG]?.sourceActorUuid === "string") ||
        (typeof flags[JURROZ_INVOCATION_EFFECT_FLAG]?.invocationId === "string" &&
            typeof flags[JURROZ_INVOCATION_EFFECT_FLAG]?.sourceActorUuid === "string") ||
        (typeof flags[NEXT_STRIKE_EFFECT_FLAG]?.invocationId === "string" &&
            typeof flags[NEXT_STRIKE_EFFECT_FLAG]?.sourceActorUuid === "string")
    );
}

async function removeModuleRunesmithEffects() {
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    const actors = new Map();
    for (const actor of game.actors ?? []) actors.set(actor.uuid, actor);
    for (const combat of game.combats ?? []) {
        for (const combatant of combat.combatants ?? []) {
            if (combatant.actor?.uuid) actors.set(combatant.actor.uuid, combatant.actor);
        }
    }
    for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
        if (token.actor?.uuid) actors.set(token.actor.uuid, token.actor);
    }
    for (const actor of actors.values()) {
        const effectIds = [...(actor.items ?? [])]
            .filter(isModuleRunesmithEffect)
            .map((effect) => effect.id)
            .filter(Boolean);
        if (effectIds.length) await actor.deleteEmbeddedDocuments("Item", effectIds);
    }
}

function refreshRunesmithSheets() {
    for (const [actorUuid, sheet] of runicEntrySheets) {
        if (!sheet?.actor || sheet.actor.uuid !== actorUuid) {
            runicEntrySheets.delete(actorUuid);
            continue;
        }
        sheet.render?.(false);
    }
}

async function reconcileRunesmithChanges() {
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    await runeRegistry.initialize();
    await reconcileTracedRunesmithPlaceholdersAuthorityImpl();
    await reconcilePassiveRuneEffects({ localize: localizeModule });
}

async function handleRunesmithChangesSettingChange() {
    if (isRunesmithChangesEnabled()) {
        try {
            await reconcileRunesmithChanges();
        } catch (error) {
            console.error(`${MODULE_TITLE} | Runesmith reconciliation after enabling changes failed.`, error);
        }
    } else {
        closeAllRunesmithRepertoireApplications();
        try {
            await removeModuleRunesmithEffects();
        } catch (error) {
            console.error(`${MODULE_TITLE} | Runesmith Effect removal after disabling changes failed.`, error);
        }
    }
    refreshRunesmithSheets();
}

function installRunesmithPreparedResistanceAdjustments() {
    const actorPrototype = globalThis.CONFIG?.Actor?.documentClass?.prototype;
    const prepareData = actorPrototype?.prepareData;
    if (typeof prepareData !== "function" || prepareData[RUNESMITH_PREPARE_WRAPPER_MARKER]) return;
    const wrappedPrepareData = function (...args) {
        const result = prepareData.apply(this, args);
        if (isRunesmithChangesEnabled()) applyRunesmithPreparedResistanceAdjustments(this);
        return result;
    };
    Object.defineProperty(wrappedPrepareData, RUNESMITH_PREPARE_WRAPPER_MARKER, { value: true });
    actorPrototype.prepareData = wrappedPrepareData;
}

debugRunicEntry("Module entry script evaluated.", {
    moduleId: MODULE_ID,
    moduleVersion: MODULE_VERSION,
    entryUrl: import.meta.url,
});
const FEATURE_ID = "bloodspray-curse";
const BLOODSPRAY_SPELL_NAMES = [
    "Bloodspray Curse",
    "Blood Spray Curse",
];
const BLOODSPRAY_SPELL_SLUGS = [
    "bloodspray-curse",
    "blood-spray-curse",
];
const MACRO_NAME = "Oleg's QoL — Bloodspray Curse";
const WHISPERS_FEATURE_ID = "whispers-of-weakness";
const WHISPERS_MACRO_NAME = "Whispers of Weakness";
const LEGACY_WHISPERS_MACRO_NAME = "Oleg's QoL — Whispers of Weakness";
const MACRO_PACK_NAME = "macros";
const MACRO_PACK_ID = `${MODULE_ID}.${MACRO_PACK_NAME}`;
const WHISPERS_MACRO_ID = "WhsprWeakMacro01";
const SKILL_NOTEBOOK_MACRO_NAME = "Skill Notebook";
const SKILL_NOTEBOOK_MACRO_ID = "SkillNoteMacro01";
const SKILL_NOTEBOOK_ICON =
    `modules/${MODULE_ID}/assets/skill-notebook.svg`;
const SKILL_NOTEBOOK_FLAG = "skillNotebook";
const SKILL_NOTEBOOK_AUTOMATED_MACRO_NAME =
    "Skill Notebook Automated";
const SKILL_NOTEBOOK_AUTOMATED_MACRO_ID = "SkillAutoMacro01";
const SKILL_NOTEBOOK_AUTOMATED_ICON =
    `modules/${MODULE_ID}/assets/skill-notebook-automated.svg`;
const SKILL_NOTEBOOK_AUTOMATED_FLAG =
    "skillNotebookAutomated";
const SKILL_NOTEBOOK_DATA_VERSION = 1;
const SKILL_NOTEBOOK_AUTOMATED_DATA_VERSION = 2;
const QUICK_DAMAGE_MACRO_NAME = "Quick Damage";
const QUICK_DAMAGE_MACRO_ID = "QuickDmgMacro001";
const QUICK_DAMAGE_ICON = `modules/${MODULE_ID}/assets/quick-damage.png`;
const SKILL_NOTEBOOK_SAVE_DELAY_MS = 300;
const SKILL_NOTEBOOK_LORE_NAME_DELAY_MS = 450;
const SKILL_NOTEBOOK_SKILLS = Object.freeze([
    "acrobatics",
    "arcana",
    "athletics",
    "crafting",
    "deception",
    "diplomacy",
    "intimidation",
    "medicine",
    "nature",
    "occultism",
    "performance",
    "religion",
    "society",
    "stealth",
    "survival",
    "thievery",
]);
const SKILL_NOTEBOOK_RANKS = Object.freeze([
    "",
    "untrained",
    "trained",
    "expert",
    "master",
    "legendary",
]);
const SKILL_NOTEBOOK_RANK_VALUES = Object.freeze({
    untrained: 0,
    trained: 1,
    expert: 2,
    master: 3,
    legendary: 4,
});
const SKILL_NOTEBOOK_VALUE_RANKS = Object.freeze(
    Object.fromEntries(
        Object.entries(SKILL_NOTEBOOK_RANK_VALUES).map(
            ([rank, value]) => [value, rank]
        )
    )
);
const ORACULAR_FEATURE_ID = "oracular-warning";
const ORACULAR_MACRO_NAME = "Oracular Warning";
const ORACULAR_MACRO_ID = "OraclWarnMacro01";
const ORACULAR_FEAT_NAMES = ["Oracular Warning"];
const ORACULAR_FEAT_SLUGS = ["oracular-warning"];
const ORACULAR_EFFECT_NAMES = ["Effect: Oracular Warning", "Oracular Warning"];
const ORACULAR_EFFECT_SLUGS = ["effect-oracular-warning", "oracular-warning"];
const ORACULAR_ICON = `modules/${MODULE_ID}/assets/oracular-warning.png`;
const GUIDING_SHOT_FEATURE_ID = "guiding-shot";
const GUIDING_SHOT_FEAT_SLUG = "guiding-shot";
const GUIDING_SHOT_MACRO_NAME = "Guiding Shot";
const GUIDING_SHOT_MACRO_ID = "GuidShotMacro001";
const GUIDING_SHOT_EFFECT_ID = "GuidShotEffect01";
const GUIDING_SHOT_BONUS_EFFECT_ID = "GuidShotBonus001";
const PLUUNA_STEALTH_PENALTY_EFFECT_ID = "PluunaStealth001";
const YUDICI_AC_BONUS_EFFECT_ID = "YudiciACBonus001";
const GUIDING_SHOT_ICON = `modules/${MODULE_ID}/assets/guiding-shot.svg`;
const COMBAT_ACTIONS_MACRO_NAME = "Combat Actions";
const COMBAT_ACTIONS_MACRO_ID = "ActionPf2eMenu01";
const COMBAT_ACTIONS_ICON =
    `modules/${MODULE_ID}/assets/combat-actions.png`;
const DIRTY_TRICK_CLUMSY_UUID =
    "Compendium.pf2e.conditionitems.Item.i3OJZU2nk64Df3xm";
const DIRTY_TRICK_EFFECT_SLUG = "dirty-trick-clumsy";
const DIRTY_TRICK_SOCKET_TTL_MS = 60_000;
const GUIDING_SHOT_EFFECT_UUID =
    `Compendium.${MODULE_ID}.effects.Item.${GUIDING_SHOT_EFFECT_ID}`;
const GUIDING_SHOT_BONUS_EFFECT_UUID =
    `Compendium.${MODULE_ID}.effects.Item.${GUIDING_SHOT_BONUS_EFFECT_ID}`;
const GUIDING_SHOT_MESSAGE_TTL_MS = 5 * 60_000;
const GUIDING_SHOT_SOCKET_TTL_MS = 60_000;
const SHARED_STRATAGEM_FEATURE_ID = "shared-stratagem";
const SHARED_STRATAGEM_FEAT_SLUG = "shared-stratagem";
const SHARED_STRATAGEM_EFFECT_ID = "SharedStratEff01";
const SHARED_STRATAGEM_ICON =
    `modules/${MODULE_ID}/assets/shared-stratagem.svg`;
const SHARED_STRATAGEM_EFFECT_UUID =
    `Compendium.${MODULE_ID}.effects.Item.${SHARED_STRATAGEM_EFFECT_ID}`;
const DEVISE_A_STRATAGEM_TARGET_OPTION =
    "target:mark:devise-a-stratagem";
const DEVISE_A_STRATAGEM_SUBSTITUTION_SLUG =
    "devise-a-stratagem";
const SHARED_STRATAGEM_MESSAGE_TTL_MS = 5 * 60_000;
const SHARED_STRATAGEM_SOCKET_TTL_MS = 60_000;
const STRATEGIC_ASSESSMENT_FEATURE_ID = "strategic-assessment";
const STRATEGIC_ASSESSMENT_FEAT_SLUG = "strategic-assessment";
const STRATEGIC_ASSESSMENT_IMMUNITY_SLUG =
    "strategic-assessment-immunity";
const STRATEGIC_ASSESSMENT_ICON =
    `modules/${MODULE_ID}/assets/strategic-assessment-immunity.svg`;
const STRATEGIC_ASSESSMENT_MESSAGE_TTL_MS = 5 * 60_000;
const STRATEGIC_ASSESSMENT_SOCKET_TTL_MS = 60_000;
const CHECK_RESULT_MESSAGE_LIMIT = 1_000;
const CHECK_RESULT_STREAK_TARGET = 3;
const TELEKINETIC_MANEUVER_NAMES = ["Telekinetic Maneuver"];
const TELEKINETIC_MANEUVER_SLUGS = ["telekinetic-maneuver"];
const TELEKINETIC_ACTIONS = Object.freeze({
    disarm: "telekinetic.action.disarm",
    shove: "telekinetic.action.shove",
    reposition: "telekinetic.action.reposition",
    trip: "telekinetic.action.trip",
});
const TELEKINETIC_CAST_MESSAGE_TTL_MS = 2 * 60_000;
const TELEKINETIC_ACTION_MESSAGE_TTL_MS = 60_000;
const TELEKINETIC_SOCKET_TTL_MS = 60_000;
const TELEKINETIC_CLOCK_SKEW_MS = 5_000;
const PRONE_NAMES = ["Prone"];
const PRONE_SLUGS = ["prone"];
const OFF_GUARD_NAMES = ["Off-Guard", "Off Guard"];
const OFF_GUARD_SLUGS = ["off-guard"];
const DISARM_SUCCESS_NAMES = [
    "Effect: Disarm Success",
    "Disarm Success",
    "Effect: Disarm",
];
const DISARM_SUCCESS_SLUGS = [
    "effect-disarm-success",
    "disarm-success",
    "effect-disarm",
];
const WHISPERS_FEAT_NAMES = ["Whispers of Weakness"];
const WHISPERS_FEAT_SLUGS = ["whispers-of-weakness"];
const WHISPERS_EFFECT_NAMES = ["Effect: Whispers of Weakness", "Whispers of Weakness"];
const WHISPERS_EFFECT_SLUGS = ["effect-whispers-of-weakness", "whispers-of-weakness"];
const CURSEBOUND_NAMES = ["Cursebound", "Effect: Cursebound"];
const CURSEBOUND_SLUGS = ["cursebound", "effect-cursebound"];
const WHISPERS_IMMUNITY_SLUG = "whispers-of-weakness-immunity";
const WHISPERS_ICON = `modules/${MODULE_ID}/assets/whispers-of-weakness.svg`;
const WHISPERS_MACRO_ICON =
    `modules/${MODULE_ID}/assets/whispers-of-weakness.png`;
const EFFECT_PACK_NAME = "effects";
const EFFECT_PACK_ID = `${MODULE_ID}.${EFFECT_PACK_NAME}`;
const BLOODSPRAY_TEMPLATE_ID = "BldSprayCurse001";
const EFFECT_ICON = `modules/${MODULE_ID}/assets/bloodspray.svg`;
const EXTRA_ROLL_OPTION = `${MODULE_ID}:bloodspray-extra`;
const SUPPORTED_RANKS = new Set([4, 6, 8, 10]);
const TRIGGER_THRESHOLD = 10;
const BLOODSPRAY_PENDING_MATCH_WINDOW_MS = 60_000;
const BLOODSPRAY_PENDING_CAST_TTL_MS = 120_000;
const TRIGGER_MODES = Object.freeze({
    FIRST_PER_ROUND: "first-per-round",
    ALWAYS: "always",
});

const pendingTriggers = new Set();
const activeDamageApplications = [];
const systemItemCache = new Map();
const pendingTelekineticMessages = new Set();
const processingTelekineticRollMessages = new Set();
const processedTelekineticRollMessages = new Map();
const pendingBloodsprayCasts = new Map();
const processingBloodspraySaveMessages = new Set();
const processedBloodspraySaveMessages = new Set();
const activeGuidingShotUses = new Set();
const processingGuidingShotApplications = new Set();
const processedGuidingShotApplications = new Map();
const guidingShotActivations = new Map();
const processingGuidingShotAttackMessages = new Set();
const processedGuidingShotAttackMessages = new Map();
const processingGuidingShotActivations = new Set();
const processedGuidingShotSocketRequests = new Map();
const processingSharedStratagemAttackMessages = new Set();
const processedSharedStratagemAttackMessages = new Map();
const activeSharedStratagemDialogs = new Set();
const processingSharedStratagemApplications = new Set();
const processedSharedStratagemApplications = new Map();
const sharedStratagemActivations = new Map();
const processingSharedStratagemActivations = new Set();
const processedSharedStratagemSocketRequests = new Map();
const processingStrategicAssessmentAttackMessages = new Set();
const processedStrategicAssessmentAttackMessages = new Map();
const pendingStrategicAssessmentApplications = new Set();
const processedStrategicAssessmentStrikeMessages = new Map();
const processedStrategicAssessmentSocketRequests = new Map();
const checkResultStreaksByUser = new Map();
const processedCheckResultMessages = new Set();
const skillNotebookApplications = new Map();
const skillNotebookAutomatedApplications = new Map();
const pendingSkillNotebookAutomatedOpenings = new Map();
const skillNotebookAutomatedExternalSynchronizations = new Map();
const chatLocalizationCache = new Map();
let originalApplyDamage = null;

function normalizeFoundryLanguage(
    language,
    fallback = DEFAULT_FOUNDRY_LANGUAGE
) {
    const normalized = String(language ?? "").trim().toLocaleLowerCase();
    return SUPPORTED_FOUNDRY_LANGUAGES.includes(normalized)
        ? normalized
        : fallback;
}

function getFoundryLanguage() {
    return normalizeFoundryLanguage(game.i18n?.lang);
}

function userOwnsActor(actor, user) {
    return Boolean(
        actor &&
            user &&
            actor.testUserPermission?.(
                user,
                CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
            )
    );
}

function isLocalizationDebugEnabled() {
    try {
        return (
            game.settings.settings.has(`${MODULE_ID}.debug`) &&
            game.settings.get(MODULE_ID, "debug")
        );
    } catch {
        return false;
    }
}

function localizeModule(key, replacements = {}) {
    const localizationKey = `${I18N_PREFIX}.${key}`;
    const localized = Object.keys(replacements).length > 0
        ? game.i18n.format(localizationKey, replacements)
        : game.i18n.localize(localizationKey);
    return localized;
}

function getPf2eVersionCompatibilityWarningKey(version) {
    const match = String(version ?? "").match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
    if (!match) return "pf2eCompatibility.newer";

    const installed = match.slice(1).map((component) => Number(component ?? 0));
    const [supportedMajor, supportedMinor, supportedPatch] =
        PF2E_SUPPORTED_VERSION;
    const [installedMajor, installedMinor] = installed;

    if (installedMajor === supportedMajor && installedMinor === supportedMinor) {
        return null;
    }

    const comparison = installed.reduce((result, component, index) => {
        if (result !== 0) return result;
        return component - [supportedMajor, supportedMinor, supportedPatch][index];
    }, 0);
    return comparison < 0 ? "pf2eCompatibility.older" : "pf2eCompatibility.newer";
}

async function localizeChatForFoundryLanguage(
    key,
    replacements = {},
    language = getFoundryLanguage()
) {
    const targetLanguage = normalizeFoundryLanguage(
        language,
        getFoundryLanguage()
    );
    if (targetLanguage === getFoundryLanguage()) {
        return localizeModule(key, replacements);
    }

    let translations = chatLocalizationCache.get(targetLanguage);
    if (!translations) {
        translations = fetch(`modules/${MODULE_ID}/lang/${targetLanguage}.json`)
            .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .then((data) => data?.[I18N_PREFIX] ?? {})
            .catch((error) => {
                console.warn(
                    `${MODULE_TITLE} | Could not load chat localization for ${targetLanguage}.`,
                    error
                );
                return null;
            });
        chatLocalizationCache.set(targetLanguage, translations);
    }

    const catalog = await translations;
    const template = foundry.utils.getProperty(catalog, key);
    if (typeof template !== "string") return localizeModule(key, replacements);
    return template.replace(
        /\{([A-Za-z][A-Za-z0-9]*)\}/g,
        (match, name) =>
            Object.prototype.hasOwnProperty.call(replacements, name)
                ? String(replacements[name])
                : match
    );
}

function getMessageFoundryLanguage(message) {
    return normalizeFoundryLanguage(
        message?.getFlag?.(MODULE_ID, "language") ??
        message?.flags?.[MODULE_ID]?.language
    );
}

// Compatibility aliases for existing feature code. They resolve exclusively
// from the current Foundry client or a validated initiator locale; no module
// language setting is read or registered.
const normalizeModuleLanguage = normalizeFoundryLanguage;
const getModuleLanguage = getFoundryLanguage;
const getMessageModuleLanguage = getMessageFoundryLanguage;

function isActiveGameMasterUser(userId) {
    const user = game.users?.get(userId);
    return Boolean(user?.isGM && user.active && game.users?.activeGM?.id === user.id);
}

async function processTracedRunesmithCombatTurnAuthority({ requestingUserId, ...payload }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!isActiveGameMasterUser(requestingUserId)) return { ok: false, code: "not-active-gm" };
    const combat = game.combats?.get(payload.combatId);
    if (!combat?.combatants?.get?.(payload.sourceCombatantId)) {
        return { ok: false, code: "invalid-combat-turn" };
    }
    return processTracedRunesmithCombatTurnAuthorityImpl(payload);
}

async function reconcileTracedRunesmithPlaceholdersAuthority({ requestingUserId, ...payload }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!isActiveGameMasterUser(requestingUserId)) return { ok: false, code: "not-active-gm" };
    return reconcileTracedRunesmithPlaceholdersAuthorityImpl(payload);
}

async function guardRunesmithAuthority(authority, payload) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    return authority(payload);
}

initializeSocketLibAuthority({
    moduleId: MODULE_ID,
    handlers: [
        ["prepareWhispersTarget", prepareWhispersTargetApplication],
        ["rollbackWhispersTarget", rollbackWhispersTargetApplication],
        ["applyOracularWarning", applyOracularWarningApplication],
        ["applyTelekineticManeuverOutcome", applyTelekineticManeuverOutcome],
        ["applyDirtyTrickOutcome", applyDirtyTrickOutcome],
        ["applyGuidingShot", applyGuidingShotEffect],
        ["consumeGuidingShot", consumeGuidingShotEffects],
        ["applySharedStratagem", applySharedStratagemEffect],
        ["consumeSharedStratagem", consumeSharedStratagemEffects],
        ["openStrategicAssessment", openStrategicAssessmentForGm],
        ["synchronizePassiveRuneEffects", synchronizePassiveRuneEffectsAuthority],
        ["removePassiveRuneEffects", removePassiveRuneEffectsAuthority],
        ["invokeAstillu", withSanctifiedInvocationPresentation(invokeAstilluAuthority)],
        ["invokeFeikris", withSanctifiedInvocationPresentation(invokeFeikrisAuthority)],
        ["invokeJurroz", withSanctifiedInvocationPresentation(invokeJurrozAuthority)],
        ["applyJurrozOffGuard", applyJurrozOffGuardAuthority],
        ["configureJurrozInvocationEffect", configureJurrozInvocationEffectAuthority],
        ["invokeEsvadir", withSanctifiedInvocationPresentation(invokeEsvadirAuthority)],
        ["invokeCruonign", withSanctifiedInvocationPresentation(invokeCruonignAuthority)],
        ["invokeGermantria", invokeGermantriaAuthority],
        ["applyGermantriaTransfer", applyGermantriaTransferAuthority],
        ["fadeGermantria", fadeGermantriaAuthority],
        ["invokeRehgog", withSanctifiedInvocationPresentation(invokeRehgogAuthority)],
        ["invokeMarssyl", withSanctifiedInvocationPresentation(invokeMarssylAuthority)],
        ["invokeRanshu", withSanctifiedInvocationPresentation(invokeRanshuAuthority)],
        ["invokeSertum", withSanctifiedInvocationPresentation(invokeSertumAuthority)],
        ["invokeTilus", withSanctifiedInvocationPresentation(invokeTilusAuthority)],
        ["invokePluuna", withSanctifiedInvocationPresentation(invokePluunaAuthority)],
        ["invokeLedria", withSanctifiedInvocationPresentation(invokeLedriaAuthority)],
        ["invokeIchelsu", withSanctifiedInvocationPresentation(invokeIchelsuAuthority)],
        ["invokeUlgatus", withSanctifiedInvocationPresentation(invokeUlgatusAuthority)],
        ["resolveUlgatusConditionChange", resolveUlgatusConditionChangeAuthority],
        ["restoreUlgatusActiveEffect", restoreUlgatusActiveEffectAuthority],
        ["clearRunesmithCooldown", clearRunesmithCooldownAuthority],
        ["invokeYudici", withSanctifiedInvocationPresentation(invokeYudiciAuthority)],
        ["invokeKojastri", withSanctifiedInvocationPresentation(invokeKojastriAuthority)],
        ["invokeAtryl", withSanctifiedInvocationPresentation(invokeAtrylAuthority)],
        ["invokeOraloq", withSanctifiedInvocationPresentation(invokeOraloqAuthority)],
        ["invokeBaruiel", withSanctifiedInvocationPresentation(invokeBaruielAuthority)],
        ["invokeThullax", withSanctifiedInvocationPresentation(invokeThullaxAuthority)],
        ["invokeLyskel", withSanctifiedInvocationPresentation(invokeLyskelAuthority)],
        ["invokeZohk", withSanctifiedInvocationPresentation(invokeZohkAuthority)],
        ["invokeCamonica", withSanctifiedInvocationPresentation(invokeCamonicaAuthority)],
        ["invokeHoltrik", withSanctifiedInvocationPresentation(invokeHoltrikAuthority)],
        ["invokeOljinex", withSanctifiedInvocationPresentation(invokeOljinexAuthority)],
        ["resolveEsvadirInvocationSave", resolveEsvadirInvocationSaveAuthority],
        ["resolveRanshuInvocationSave", resolveRanshuInvocationSaveAuthority],
        ["resolveAtrylInvocationSave", resolveAtrylInvocationSaveAuthority],
        ["resolveThullaxInvocationSave", resolveThullaxInvocationSaveAuthority],
        ["resolveLyskelInvocationSave", resolveLyskelInvocationSaveAuthority],
        ["resolveCamonicaInvocationSave", resolveCamonicaInvocationSaveAuthority],
        ["postRanshuTurnReminder", postRanshuTurnReminderAuthority],
        ["postCamonicaTurnReminder", postCamonicaTurnReminderAuthority],
        ["postLyskelTurnReminder", postLyskelTurnReminderAuthority],
        ["postZohkTurnReminder", postZohkTurnReminderAuthority],
        ["postOljinexTurnReminder", postOljinexTurnReminderAuthority],
        ["prepareTracedRune", (payload) => guardRunesmithAuthority(prepareTracedRuneAuthority, payload)],
        ["applyTracedRune", (payload) => guardRunesmithAuthority(applyTracedRuneAuthority, payload)],
        ["synchronizeTracedRunePlaceholder", (payload) => guardRunesmithAuthority(synchronizeTracedRunePlaceholderAuthority, payload)],
        ["removeTracedRunePlaceholder", (payload) => guardRunesmithAuthority(removeTracedRunePlaceholderAuthority, payload)],
        ["processTracedRuneCombatTurn", processTracedRunesmithCombatTurnAuthority],
        ["reconcileTracedRunePlaceholders", reconcileTracedRunesmithPlaceholdersAuthority],
        ["clearTracedRunesAfterCombat", (payload) => guardRunesmithAuthority(clearTracedRunesmithCombatAuthority, payload)],
        ["keepTracedRunesAfterCombat", (payload) => guardRunesmithAuthority(keepTracedRunesmithCombatAuthority, payload)],
        ["claimNextStrikeEffectAttempt", claimNextStrikeEffectAttemptAuthority],
        ["prepareRehgogDamageReservation", prepareRehgogDamageReservationAuthority],
        ["finalizeRehgogDamageReservation", finalizeRehgogDamageReservationAuthority],
        ["resolveMarssylInvocationSave", resolveMarssylInvocationSaveAuthority],
    ].map(([operation, handler]) => operation.startsWith("invoke")
        ? [operation, withDiacriticPostInvoke(handler)]
        : [operation, handler]),
    getLocale: getModuleLanguage,
    localize: localizeModule,
});

async function synchronizePassiveRuneEffectsAuthority({
    sourceActorUuid,
    applicationId = null,
}) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (typeof sourceActorUuid !== "string" || !sourceActorUuid ||
        (applicationId !== null && (typeof applicationId !== "string" || !applicationId))) {
        return { ok: false, code: "invalid-passive-rune-request" };
    }
    let sourceActor = null;
    try {
        sourceActor = await fromUuid(sourceActorUuid);
    } catch {
        return { ok: false, code: "actor-not-found" };
    }
    if (sourceActor?.documentName !== "Actor" || !getRunesmithPrimaryClass(sourceActor)) {
        return { ok: false, code: "invalid-passive-rune-source" };
    }
    return synchronizePassiveRuneEffects({
        sourceActor,
        applicationId,
        localize: localizeModule,
        force: true,
    });
}

async function removePassiveRuneEffectsAuthority({ sourceActorUuid, applicationId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (![sourceActorUuid, applicationId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-passive-rune-request" };
    const sourceActor = await fromUuid(sourceActorUuid);
    if (sourceActor?.documentName !== "Actor" || !getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-passive-rune-source" };
    const current = (sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).find((entry) => entry?.applicationId === applicationId) ?? null;
    const application = current ? foundry.utils.deepClone(current) : null;
    return removePassiveRuneEffects({ sourceActor, application, applicationId, force: true });
}

async function invokeAstilluAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== ASTILLU_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-astillu-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingAstilluInvocations.has(lockKey)) return { ok: false, code: "astillu-invocation-busy" };
    pendingAstilluInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-astillu-invocation" };
        await runeRegistry.initialize();
        const record = getAstilluRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === ASTILLU_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        if (!record || !application || !normalized || application.targetKind !== "creature" ||
            application.targetUuid !== bearerActor?.uuid || bearerActor?.documentName !== "Actor") {
            return { ok: false, code: "astillu-application-unavailable" };
        }

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = {
                ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
                traced: applications.filter((entry) => entry?.applicationId !== applicationId),
            };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
                olegsQolRunesmithInvocation: "astillu", olegsQolOperationId: foundry.utils.randomID(),
            });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({
                sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId,
            }))?.ok);
        }
        if (!removed) return { ok: false, code: "astillu-effect-removal-failed" };

        await createAstilluInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Astillu invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "astillu-invocation-failed" };
    } finally {
        pendingAstilluInvocations.delete(lockKey);
    }
}

function hasLinkedFeikrisPassiveEffect({ bearerActor, sourceActor, applicationId, placement }) {
    return [...(bearerActor?.items ?? [])].some((item) => {
        const flags = placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return item?.type === "effect" && flags?.applicationId === applicationId &&
            flags.contentId === FEIKRIS_CONTENT_ID && flags.sourceActorUuid === sourceActor?.uuid &&
            flags.bearerActorUuid === bearerActor?.uuid;
    });
}

async function invokeFeikrisAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== FEIKRIS_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-feikris-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingFeikrisInvocations.has(lockKey)) return { ok: false, code: "feikris-invocation-busy" };
    pendingFeikrisInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getFeikrisInvocationData(sourceActor)) {
            return { ok: false, code: "invalid-feikris-invocation" };
        }
        await runeRegistry.initialize();
        const record = getFeikrisRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === FEIKRIS_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        const target = application?.targetKind === "item" ? await fromUuid(application.targetUuid ?? "") : bearerActor;
        const validTarget = application?.targetKind === "creature"
            ? application.targetUuid === bearerActor?.uuid
            : application?.targetKind === "item" && target?.documentName === "Item" && target.type === "armor" && target.actor?.uuid === bearerActor?.uuid;
        if (!record || !application || !normalized || bearerActor?.documentName !== "Actor" || !validTarget ||
            !hasLinkedFeikrisPassiveEffect({ bearerActor, sourceActor, applicationId, placement })) {
            return { ok: false, code: "feikris-application-unavailable" };
        }

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = {
                ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
                traced: applications.filter((entry) => entry?.applicationId !== applicationId),
            };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
                olegsQolRunesmithInvocation: "feikris", olegsQolOperationId: foundry.utils.randomID(),
            });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({
                sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId,
            }))?.ok);
        }
        if (!removed) return { ok: false, code: "feikris-effect-removal-failed" };

        await createFeikrisInvocationMessage({ sourceActor, bearerActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Feikris invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "feikris-invocation-failed" };
    } finally {
        pendingFeikrisInvocations.delete(lockKey);
    }
}

function getJurrozPassiveApplication(targetActor) {
    for (const effect of targetActor?.items ?? []) {
        const etched = effect?.flags?.[MODULE_ID]?.passiveRuneEffect;
        const traced = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        const flags = etched?.contentId === JURROZ_CONTENT_ID ? etched
            : traced?.contentId === JURROZ_CONTENT_ID ? traced : null;
        if (effect?.type === "effect" && flags?.bearerActorUuid === targetActor.uuid &&
            typeof flags.applicationId === "string" && typeof flags.sourceActorUuid === "string") {
            return { flags, placement: etched ? "etched" : "traced" };
        }
    }
    return null;
}

function jurrozOffGuardRules() {
    return [{
        key: "GrantItem",
        uuid: PF2E_OFF_GUARD_CONDITION_UUID,
        flag: JURROZ_OFF_GUARD_FLAG,
        allowDuplicate: true,
        onDeleteActions: { grantee: "cascade", granter: "cascade" },
    }];
}

function jurrozAutomaticOffGuardEffectSource({ sourceActor, bearerActor, attackerActor, applicationId, placement, messageId }) {
    return {
        name: localizeModule("Runesmith.jurrozOffGuardRoundName"),
        type: "effect",
        img: "systems/pf2e/icons/conditions/off-guard.webp",
        system: {
            description: { value: localizeModule("Runesmith.jurrozOffGuardRoundDescription"), gm: "" },
            rules: jurrozOffGuardRules(), slug: "effect-jurroz-off-guard-round", level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null,
            // A one-round response ends on the attacking creature's turn.
            context: { origin: { actor: attackerActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [JURROZ_OFF_GUARD_FLAG]: {
            sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid,
            targetActorUuid: attackerActor.uuid, applicationId, placement, messageId,
        } } },
    };
}

function jurrozInvocationEffectSource({ sourceActor, bearerActor, record, invocationId }) {
    const combatLifecycle = getCombatSourceTurn(bearerActor);
    const lifecycle = combatLifecycle ? {
        ...combatLifecycle,
        // Invoking during the bearer's own turn must survive its current end
        // and the next one; otherwise only the next bearer turn end remains.
        remainingTurnEnds: game.combat?.combatant?.id === combatLifecycle.sourceCombatantId ? 2 : 1,
    } : null;
    return {
        name: localizeModule("Runesmith.jurrozInvocationEffectName"),
        type: "effect", img: record.img,
        system: {
            description: { value: localizeModule("Runesmith.jurrozInvocationEffectDescription"), gm: "" },
            // The source Item is a drag-and-drop template, not an Effect on
            // its bearer. The rule is added only to the copied target Item.
            rules: [], slug: "effect-jurroz-invocation-off-guard", level: { value: 1 },
            traits: { value: [], otherTags: [] },
            // Expiry is driven below by the bearer-linked combat lifecycle,
            // not by the target actor's regular Effect-duration processing.
            duration: { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null,
            context: { origin: { actor: bearerActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [JURROZ_INVOCATION_EFFECT_FLAG]: {
            invocationId, sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid,
            sourceItem: true, state: "template", lifecycle,
        } } },
    };
}

async function consumeJurrozApplication({ sourceActor, bearerActor, applicationId, placement, applications }) {
    if (placement === "etched") {
        const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
        return Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
            .some((entry) => entry?.applicationId === applicationId));
    }
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "jurroz", olegsQolOperationId: foundry.utils.randomID() });
    return Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
}

async function invokeJurrozAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== JURROZ_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-jurroz-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingJurrozInvocations.has(lockKey)) return { ok: false, code: "jurroz-invocation-busy" };
    pendingJurrozInvocations.add(lockKey);
    let templateEffect = null;
    let invocationMessage = null;
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-jurroz-invocation" };
        await runeRegistry.initialize();
        const record = getJurrozRecord(runeUuid);
        const applications = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === JURROZ_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) => entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        const passive = getJurrozPassiveApplication(bearerActor);
        if (!record || !application || !normalized || application.targetKind !== "creature" || application.targetUuid !== bearerActor?.uuid ||
            passive?.placement !== placement || passive.flags.applicationId !== applicationId || passive.flags.sourceActorUuid !== sourceActor.uuid) {
            return { ok: false, code: "jurroz-application-unavailable" };
        }
        const invocationId = foundry.utils.randomID();
        [templateEffect] = await bearerActor.createEmbeddedDocuments("Item", [jurrozInvocationEffectSource({ sourceActor, bearerActor, record, invocationId })]);
        if (!templateEffect) throw new Error("Jurroz invocation Effect template creation failed.");
        await templateEffect.update({ [`flags.${MODULE_ID}.${JURROZ_INVOCATION_EFFECT_FLAG}.sourceItemId`]: templateEffect.id });
        invocationMessage = await createJurrozInvocationMessage({ sourceActor, bearerActor, record: getInvocationPresentationRecord(record, application), placement, applicationId, templateEffect });
        if (!await consumeJurrozApplication({ sourceActor, bearerActor, applicationId, placement, applications })) {
            throw new Error("Jurroz application removal failed.");
        }
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Jurroz invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        await templateEffect?.delete?.().catch(() => null);
        await invocationMessage?.delete?.().catch(() => null);
        return { ok: false, code: "jurroz-invocation-failed" };
    } finally { pendingJurrozInvocations.delete(lockKey); }
}

async function applyJurrozOffGuardAuthority({ requestingUserId, messageId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || typeof messageId !== "string" || !messageId) {
        return { ok: false, code: "invalid-jurroz-attack" };
    }
    const message = game.messages?.get(messageId) ?? null;
    const context = message?.flags?.pf2e?.context;
    const requestingUser = game.users?.get(requestingUserId);
    const attackerActor = await fromUuid(context?.origin?.actor ?? "");
    const targetActor = await fromUuid(context?.target?.actor ?? "");
    if (!message?.isRoll || !requestingUser || message.author?.id !== requestingUserId || context?.type !== "attack-roll" || context?.action !== "strike" ||
        attackerActor?.documentName !== "Actor" || !attackerActor.testUserPermission(requestingUser, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) ||
        targetActor?.documentName !== "Actor" || message.flags?.[MODULE_ID]?.jurrozAttackProcessed) return { ok: false, code: "invalid-jurroz-attack" };
    const passive = getJurrozPassiveApplication(targetActor);
    if (!passive || !attackerActor.isEnemyOf?.(targetActor)) return { ok: true, skipped: true };
    const sourceActor = await fromUuid(passive.flags.sourceActorUuid);
    const applications = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[passive.placement] ?? [];
    const application = applications.find((entry) => entry?.applicationId === passive.flags.applicationId && entry?.contentId === JURROZ_CONTENT_ID &&
        entry?.bearerActorUuid === targetActor.uuid && entry?.targetKind === "creature" && entry?.targetUuid === targetActor.uuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !application) return { ok: false, code: "jurroz-application-unavailable" };
    const [effect] = await attackerActor.createEmbeddedDocuments("Item", [jurrozAutomaticOffGuardEffectSource({
        sourceActor, bearerActor: targetActor, attackerActor, applicationId: application.applicationId, placement: passive.placement, messageId,
    })]);
    if (!effect) return { ok: false, code: "jurroz-effect-create-failed" };
    await message.update({ [`flags.${MODULE_ID}.jurrozAttackProcessed`]: true });
    return { ok: true, effectId: effect.id };
}

async function configureJurrozInvocationEffectAuthority({ requestingUserId, effectUuid }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || typeof effectUuid !== "string" || !effectUuid) return { ok: false, code: "invalid-jurroz-effect" };
    const effect = await fromUuid(effectUuid);
    const data = effect?.flags?.[MODULE_ID]?.[JURROZ_INVOCATION_EFFECT_FLAG];
    const requestingUser = game.users?.get(requestingUserId);
    const bearerActor = await fromUuid(data?.bearerActorUuid ?? "");
    const sourceActor = await fromUuid(data?.sourceActorUuid ?? "");
    const sourceItem = bearerActor?.items?.get?.(data?.sourceItemId) ?? null;
    const sourceData = sourceItem?.flags?.[MODULE_ID]?.[JURROZ_INVOCATION_EFFECT_FLAG];
    if (!requestingUser || effect?.type !== "effect" || effect.parent?.documentName !== "Actor" || effect.parent.uuid === bearerActor?.uuid ||
        data?.state !== "template" || !getRunesmithPrimaryClass(sourceActor) || !bearerActor?.testUserPermission?.(requestingUser, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) ||
        !sourceData?.sourceItem || sourceData.invocationId !== data.invocationId || sourceData.bearerActorUuid !== bearerActor.uuid) {
        return { ok: false, code: "jurroz-effect-unavailable" };
    }
    await effect.update({
        "system.rules": jurrozOffGuardRules(),
        [`flags.${MODULE_ID}.${JURROZ_INVOCATION_EFFECT_FLAG}.sourceItem`]: false,
        [`flags.${MODULE_ID}.${JURROZ_INVOCATION_EFFECT_FLAG}.state`]: "applied",
    });
    await sourceItem.delete();
    return { ok: true };
}

async function invokeEsvadirAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, targetTokenUuid, requestingUserId, tiDamageType = null }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== ESVADIR_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId, targetTokenUuid].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-esvadir-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingEsvadirInvocations.has(lockKey)) return { ok: false, code: "esvadir-invocation-busy" };
    pendingEsvadirInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        const targetToken = await fromUuid(targetTokenUuid);
        const targetActor = targetToken?.actor ?? null;
        if (!getRunesmithPrimaryClass(sourceActor) || targetActor?.documentName !== "Actor" || !getEsvadirInvocationData(sourceActor)) {
            return { ok: false, code: "invalid-esvadir-invocation" };
        }
        await runeRegistry.initialize();
        const record = getEsvadirRecord(runeUuid);
        const available = await getAvailableRunicApplications(sourceActor);
        const normalized = available.find((entry) => entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        if (!record || !normalized) return { ok: false, code: "esvadir-application-unavailable" };

        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === ESVADIR_CONTENT_ID) : null;
        if (!application) return { ok: false, code: "esvadir-application-unavailable" };
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor, tiDamageType });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "esvadir-application-unavailable" };

        let effectRemoved = false;
        if (placement === "etched") {
            const removal = await removeEtchedRunesmithApplicationAndEffect({
                actor: sourceActor,
                applicationId,
                force: true,
            });
            effectRemoved = Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextRunesmithFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextRunesmithFlags.applications = {
                ...(nextRunesmithFlags.applications && typeof nextRunesmithFlags.applications === "object" ? nextRunesmithFlags.applications : {}),
                traced: applications.filter((entry) => entry?.applicationId !== applicationId),
            };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextRunesmithFlags }, { olegsQolRunesmithInvocation: "esvadir", olegsQolOperationId: foundry.utils.randomID() });
            const result = await removeTracedRunePlaceholderAuthority({
                sourceActorUuid: sourceActor.uuid,
                targetActorUuid: application.bearerActorUuid,
                applicationId,
            });
            effectRemoved = Boolean(result?.ok);
        }
        if (!effectRemoved) {
            return { ok: false, code: "esvadir-effect-removal-failed" };
        }

        const invocationId = foundry.utils.randomID();
        await createEsvadirInvocationMessage({
            sourceActor,
            record: getInvocationPresentationRecord(record, application),
            invocation: {
                invocationId,
                sourceActorUuid: sourceActor.uuid,
                targetActorUuid: targetActor.uuid,
                runeUuid: record.uuid,
                contentId: record.contentId,
                placement,
                applicationId,
                controllerUserId: requestingUserId,
                diacriticModifier,
            },
            placement,
        });
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Esvadir invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "esvadir-invocation-failed" };
    } finally {
        pendingEsvadirInvocations.delete(lockKey);
    }
}

async function getCruonignApplicationStrikeItem(application, bearerActor) {
    if (!application || application.targetKind !== "item" || bearerActor?.documentName !== "Actor") return null;
    const item = await fromUuid(application.targetUuid ?? "");
    if (item?.documentName !== "Item" || item.type !== "weapon" || item.actor?.uuid !== bearerActor.uuid ||
        !matchesEtchDamageRequirement(getEtchTargetProfile(CRUONIGN_CONTENT_ID), item)) return null;
    return item;
}

async function invokeCruonignAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== CRUONIGN_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-cruonign-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingCruonignInvocations.has(lockKey)) return { ok: false, code: "cruonign-invocation-busy" };
    pendingCruonignInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getCruonignInvocationData(sourceActor)) {
            return { ok: false, code: "invalid-cruonign-invocation" };
        }
        await runeRegistry.initialize();
        const record = getCruonignRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications)
            ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === CRUONIGN_CONTENT_ID)
            : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        const strikeItem = await getCruonignApplicationStrikeItem(application, bearerActor);
        const linkedEffect = [...(bearerActor?.items ?? [])].some((item) => {
            const flags = placement === "etched"
                ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
                : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
            return flags?.applicationId === applicationId && flags?.contentId === CRUONIGN_CONTENT_ID &&
                flags?.sourceActorUuid === sourceActor.uuid && flags?.bearerActorUuid === bearerActor.uuid;
        });
        if (!record || !application || !normalized || !strikeItem || !linkedEffect) {
            return { ok: false, code: "cruonign-application-unavailable" };
        }
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) {
            return { ok: false, code: "cruonign-application-unavailable" };
        }
        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = {
                ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
                traced: applications.filter((entry) => entry?.applicationId !== applicationId),
            };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
                olegsQolRunesmithInvocation: "cruonign", olegsQolOperationId: foundry.utils.randomID(),
            });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({
                sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId,
            }))?.ok);
        }
        if (!removed) return { ok: false, code: "cruonign-effect-removal-failed" };
        await createCruonignInvocationMessage({
            sourceActor,
            record: getInvocationPresentationRecord(record, application),
            placement,
            applicationId,
            diacriticModifier,
        });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Cruonign invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "cruonign-invocation-failed" };
    } finally {
        pendingCruonignInvocations.delete(lockKey);
    }
}

async function getGermantriaApplicationContext({ sourceActor, bearerActorUuid, applicationId, placement }) {
    if (!getRunesmithPrimaryClass(sourceActor) || !["etched", "traced"].includes(placement) ||
        ![bearerActorUuid, applicationId].every((value) => typeof value === "string" && value)) return null;
    const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
    const application = Array.isArray(applications)
        ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === GERMANTRIA_CONTENT_ID &&
            entry?.targetKind === "creature" && entry?.bearerActorUuid === bearerActorUuid && entry?.targetUuid === bearerActorUuid)
        : null;
    const bearerActor = await fromUuid(bearerActorUuid).catch(() => null);
    if (!application || bearerActor?.documentName !== "Actor") return null;
    const linkedEffect = [...(bearerActor.items ?? [])].some((item) => {
        const flags = placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return flags?.applicationId === applicationId && flags?.contentId === GERMANTRIA_CONTENT_ID &&
            flags?.sourceActorUuid === sourceActor.uuid && flags?.bearerActorUuid === bearerActor.uuid;
    });
    return linkedEffect ? { application, bearerActor } : null;
}

async function invokeGermantriaAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== GERMANTRIA_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-germantria-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingGermantriaInvocations.has(lockKey)) return { ok: false, code: "germantria-invocation-busy" };
    pendingGermantriaInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        await runeRegistry.initialize();
        const record = getGermantriaRecord(runeUuid);
        const rawApplication = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement]
            ?.find?.((entry) => entry?.applicationId === applicationId) ?? null;
        const context = await getGermantriaApplicationContext({
            sourceActor, bearerActorUuid: rawApplication?.bearerActorUuid, applicationId, placement,
        });
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        if (!record || !context || !normalized) return { ok: false, code: "germantria-application-unavailable" };

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok);
        } else {
            const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.traced ?? [];
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...nextFlags.applications, traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
                olegsQolRunesmithInvocation: "germantria", olegsQolOperationId: foundry.utils.randomID(),
            });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({
                sourceActorUuid: sourceActor.uuid, targetActorUuid: context.bearerActor.uuid, applicationId,
            }))?.ok);
        }
        if (!removed) return { ok: false, code: "germantria-effect-removal-failed" };
        await createGermantriaInvocationMessage({
            sourceActor, record: getInvocationPresentationRecord(record, context.application), placement, applicationId,
        });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Germantria invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "germantria-invocation-failed" };
    } finally {
        pendingGermantriaInvocations.delete(lockKey);
    }
}

async function resolveEsvadirInvocationSaveAuthority({ invocationId, saveMessageId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user ||
        ![invocationId, saveMessageId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-esvadir-save-result" };
    }
    if (pendingEsvadirDamage.has(invocationId)) return { ok: true, alreadyProcessed: true };
    pendingEsvadirDamage.add(invocationId);
    try {
        const saveMessage = game.messages?.get(saveMessageId) ?? null;
        const markedInvocationId = getEsvadirInvocationIdFromSave(saveMessage);
        const outcome = degreeOfSuccessStringFromRoll(saveMessage?.rolls?.[0]);
        const context = saveMessage?.flags?.pf2e?.context ?? null;
        const structuredValues = new Set(collectEsvadirStructuredStrings(context));
        const isReflex = [...structuredValues].some((value) => value === "reflex" || value.endsWith(":reflex"));
        if (markedInvocationId !== invocationId || context?.type !== "saving-throw" ||
            !isReflex || !outcome) {
            return { ok: false, code: "invalid-esvadir-save-result" };
        }
        const invocationMessage = game.messages?.contents?.find((message) =>
            message?.flags?.[MODULE_ID]?.[ESVADIR_INVOCATION_FLAG]?.invocationId === invocationId
        ) ?? null;
        const invocation = invocationMessage?.flags?.[MODULE_ID]?.[ESVADIR_INVOCATION_FLAG];
        if (!invocation || invocation.processed || invocation.contentId !== ESVADIR_CONTENT_ID ||
            !["etched", "traced"].includes(invocation.placement)) {
            return { ok: true, alreadyProcessed: true };
        }
        const saveActor = getMessageSpeakerActor(saveMessage);
        const sourceActor = await fromUuid(invocation.sourceActorUuid);
        if (saveActor?.uuid !== invocation.targetActorUuid || !getRunesmithPrimaryClass(sourceActor) || !getEsvadirInvocationData(sourceActor)) {
            return { ok: false, code: "invalid-esvadir-save-result" };
        }
        await invocationMessage.update({
            [`flags.${MODULE_ID}.${ESVADIR_INVOCATION_FLAG}.processed`]: true,
            [`flags.${MODULE_ID}.${ESVADIR_INVOCATION_FLAG}.outcome`]: outcome,
        });
        return { ok: true, outcome };
    } catch (error) {
        console.error("Oleg's QoL | Failed to resolve Esvadir invocation save.", { invocationId, saveMessageId, error });
        return { ok: false, code: "esvadir-save-resolution-failed" };
    } finally {
        pendingEsvadirDamage.delete(invocationId);
    }
}

async function invokeRanshuAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, requestingUserId, tiDamageType = null }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || contentId !== RANSHU_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-ranshu-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingRanshuInvocations.has(lockKey)) return { ok: false, code: "ranshu-invocation-busy" };
    pendingRanshuInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getRanshuInvocationData(sourceActor)) return { ok: false, code: "invalid-ranshu-invocation" };
        await runeRegistry.initialize();
        const record = getRanshuRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === RANSHU_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        if (!record || !application || !normalized) return { ok: false, code: "ranshu-application-unavailable" };
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor, tiDamageType });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "ranshu-application-unavailable" };

        const targetActor = typeof application.bearerActorUuid === "string" ? await fromUuid(application.bearerActorUuid) : null;
        const targetCanSave = Boolean(targetActor?.documentName === "Actor" && targetActor.getStatistic?.("fortitude")?.roll);
        let effectRemoved = false;
        if (placement === "etched") {
            const removal = await removeEtchedRunesmithApplicationAndEffect({
                actor: sourceActor,
                applicationId,
                force: true,
            });
            effectRemoved = Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "ranshu", olegsQolOperationId: foundry.utils.randomID() });
            effectRemoved = targetActor?.documentName !== "Actor"
                ? true
                : Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: targetActor.uuid, applicationId }))?.ok);
        }
        if (!effectRemoved) return { ok: false, code: "ranshu-effect-removal-failed" };

        const invocationId = foundry.utils.randomID();
        await createRanshuInvocationMessage({
            sourceActor,
            record: getInvocationPresentationRecord(record, application),
            invocation: {
                invocationId,
                sourceActorUuid: sourceActor.uuid,
                targetActorUuid: targetCanSave ? targetActor.uuid : null,
                runeUuid: record.uuid,
                contentId: record.contentId,
                placement,
                applicationId,
                controllerUserId: requestingUserId,
                diacriticModifier,
            },
            placement,
        });
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Ranshu invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "ranshu-invocation-failed" };
    } finally {
        pendingRanshuInvocations.delete(lockKey);
    }
}

// PF2e Flat Check owns flat-check resolution. Ichelsu only supplies its
// target-side Effect marker through that module's documented effect-rules API.
function registerIchelsuFlatCheckRules(api) {
    if (!api || registeredIchelsuFlatCheckApis.has(api) || api[ICHELSU_FLAT_CHECK_REGISTRATION] ||
        typeof api.registerIgnoreEffect !== "function" || typeof api.registerReplaceEffect !== "function") return false;
    api.registerIgnoreEffect("effect-ichelsu-revealing-eyes", "concealed", "target");
    api.registerReplaceEffect("effect-ichelsu-revealing-eyes", "invisible", "concealed", "target");
    registeredIchelsuFlatCheckApis.add(api);
    try {
        Object.defineProperty(api, ICHELSU_FLAT_CHECK_REGISTRATION, { value: true });
    } catch {
        // The exposed API is normally extensible. If another implementation
        // freezes it, registration above remains safe and the hook is still
        // harmless because the module API is only announced once per load.
    }
    return true;
}

function registerAvailableIchelsuFlatCheckRules() {
    const module = game.modules?.get("pf2-flat-check");
    if (!module?.active) return false;
    return registerIchelsuFlatCheckRules(module.api);
}

async function invokeZohkAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== ZOHK_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-zohk-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingZohkInvocations.has(lockKey)) return { ok: false, code: "zohk-invocation-busy" };
    pendingZohkInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getZohkInvocationData(sourceActor)) return { ok: false, code: "invalid-zohk-invocation" };
        await runeRegistry.initialize();
        const record = getZohkRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === ZOHK_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = typeof application?.bearerActorUuid === "string" ? await fromUuid(application.bearerActorUuid) : null;
        const linkedEffect = [...(bearerActor?.items ?? [])].some((item) => {
            const flags = placement === "etched" ? item?.flags?.[MODULE_ID]?.passiveRuneEffect : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
            return flags?.applicationId === applicationId && flags?.contentId === ZOHK_CONTENT_ID &&
                flags.sourceActorUuid === sourceActor.uuid && flags.bearerActorUuid === bearerActor?.uuid;
        });
        if (!record || !application || !normalized || bearerActor?.documentName !== "Actor" || !linkedEffect) return { ok: false, code: "zohk-application-unavailable" };

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "zohk", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) return { ok: false, code: "zohk-effect-removal-failed" };
        await createZohkInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Zohk invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "zohk-invocation-failed" };
    } finally {
        pendingZohkInvocations.delete(lockKey);
    }
}

async function invokeSertumAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== SERTUM_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-sertum-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingSertumInvocations.has(lockKey)) return { ok: false, code: "sertum-invocation-busy" };
    pendingSertumInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-sertum-invocation" };
        await runeRegistry.initialize();
        const record = getSertumRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === SERTUM_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        if (!record || !application || !normalized || bearerActor?.documentName !== "Actor") {
            return { ok: false, code: "sertum-application-unavailable" };
        }

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "sertum", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) return { ok: false, code: "sertum-effect-removal-failed" };

        await createSertumInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Sertum invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "sertum-invocation-failed" };
    } finally {
        pendingSertumInvocations.delete(lockKey);
    }
}

async function invokeTilusAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== TILUS_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-tilus-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingTilusInvocations.has(lockKey)) return { ok: false, code: "tilus-invocation-busy" };
    pendingTilusInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-tilus-invocation" };
        await runeRegistry.initialize();
        const record = getTilusRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === TILUS_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        if (!record || !application || !normalized || bearerActor?.documentName !== "Actor") {
            return { ok: false, code: "tilus-application-unavailable" };
        }

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "tilus", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) return { ok: false, code: "tilus-effect-removal-failed" };

        await createTilusInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Tilus invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "tilus-invocation-failed" };
    } finally {
        pendingTilusInvocations.delete(lockKey);
    }
}

async function createPluunaInvocationLightEffect({ bearerActor, sourceActor, applicationId }) {
    if (bearerActor?.documentName !== "Actor" || sourceActor?.documentName !== "Actor") return null;
    const [effect] = await bearerActor.createEmbeddedDocuments("Item", [{
        name: localizeModule("Runesmith.pluunaInvocationLightName"),
        type: "effect",
        img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: { value: localizeModule("Runesmith.pluunaInvocationLightDescription"), gm: "" },
            rules: [{ key: "TokenLight", value: { bright: 0, dim: 20 } }],
            slug: "pluuna-invocation-light",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            // PF2e uses the bearer as the turn-expiry origin for an owned Effect.
            context: { origin: { actor: bearerActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { pluunaInvocationLight: { sourceActorUuid: sourceActor.uuid, applicationId } } },
    }]);
    return effect ?? null;
}

async function invokePluunaAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== PLUUNA_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-pluuna-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingPluunaInvocations.has(lockKey)) return { ok: false, code: "pluuna-invocation-busy" };
    pendingPluunaInvocations.add(lockKey);
    let lightEffect = null;
    let invocationMessage = null;
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-pluuna-invocation" };
        await runeRegistry.initialize();
        const record = getPluunaRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === PLUUNA_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        if (!record || !application || !normalized || bearerActor?.documentName !== "Actor") {
            return { ok: false, code: "pluuna-application-unavailable" };
        }
        const linkedEffect = [...(bearerActor.items ?? [])].some((item) => placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId &&
                item.flags[MODULE_ID].passiveRuneEffect.contentId === PLUUNA_CONTENT_ID &&
                item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid &&
                item.flags[MODULE_ID].passiveRuneEffect.bearerActorUuid === bearerActor.uuid
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId &&
                item.flags[MODULE_ID].tracedRunePlaceholder.contentId === PLUUNA_CONTENT_ID &&
                item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid);
        if (!linkedEffect) return { ok: false, code: "pluuna-application-unavailable" };

        lightEffect = await createPluunaInvocationLightEffect({ bearerActor, sourceActor, applicationId });
        if (!lightEffect) return { ok: false, code: "pluuna-light-failed" };
        invocationMessage = await createPluunaInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "pluuna", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) throw new Error("Pluuna application removal failed.");
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Pluuna invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        if (lightEffect?.parent?.uuid) await lightEffect.delete();
        if (invocationMessage?.delete) await invocationMessage.delete();
        return { ok: false, code: "pluuna-invocation-failed" };
    } finally {
        pendingPluunaInvocations.delete(lockKey);
    }
}

async function invokeLedriaAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== LEDRIA_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-ledria-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingLedriaInvocations.has(lockKey)) return { ok: false, code: "ledria-invocation-busy" };
    pendingLedriaInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-ledria-invocation" };
        await runeRegistry.initialize();
        const record = getLedriaRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === LEDRIA_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        if (!record || !application || !normalized || application.targetKind !== "creature" ||
            application.targetUuid !== bearerActor?.uuid || bearerActor?.documentName !== "Actor") {
            return { ok: false, code: "ledria-application-unavailable" };
        }
        const linkedEffect = [...(bearerActor.items ?? [])].some((item) => placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId &&
                item.flags[MODULE_ID].passiveRuneEffect.contentId === LEDRIA_CONTENT_ID &&
                item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid &&
                item.flags[MODULE_ID].passiveRuneEffect.bearerActorUuid === bearerActor.uuid
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId &&
                item.flags[MODULE_ID].tracedRunePlaceholder.contentId === LEDRIA_CONTENT_ID &&
                item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid);
        if (!linkedEffect) return { ok: false, code: "ledria-application-unavailable" };

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "ledria", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) return { ok: false, code: "ledria-effect-removal-failed" };
        await createLedriaInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Ledria invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "ledria-invocation-failed" };
    } finally {
        pendingLedriaInvocations.delete(lockKey);
    }
}

function hasLinkedIchelsuPassiveEffect({ bearerActor, sourceActor, applicationId, placement }) {
    return [...(bearerActor?.items ?? [])].some((item) => {
        const flags = placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return item?.type === "effect" && flags?.applicationId === applicationId &&
            flags.contentId === ICHELSU_CONTENT_ID && flags.sourceActorUuid === sourceActor?.uuid &&
            flags.bearerActorUuid === bearerActor?.uuid;
    });
}

function getIchelsuEmanationRecipients(bearerToken) {
    const scene = bearerToken?.document?.parent ?? null;
    if (scene?.documentName !== "Scene" || canvas?.scene?.id !== scene.id) return [];
    // TokenPF2e#distanceTo measures mechanical bounds, including the bearer
    // itself and correctly handling creatures with larger footprints.
    return [...new Map((canvas.tokens?.placeables ?? [])
        .filter((token) => token?.document?.parent?.id === scene.id && token.actor?.isOfType?.("creature") &&
            typeof bearerToken.distanceTo === "function" && Number(bearerToken.distanceTo(token)) <= 20)
        .map((token) => [token.actor.uuid, token.actor])).values()];
}

function ichelsuRevealingEyesEffectSource({ sourceActor, bearerActor, bearerToken, recipient, applicationId, placement, invocationId }) {
    return {
        name: localizeModule("Runesmith.ichelsuRevealingEyesName"),
        type: "effect",
        img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: { value: localizeModule("Runesmith.ichelsuRevealingEyesDescription"), gm: "" },
            rules: [],
            slug: "effect-ichelsu-revealing-eyes",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 2, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            // PF2e persists this origin with the Effect, so expiry survives a
            // client reload and follows the rune-bearer's turn.
            context: { origin: { actor: bearerActor.uuid, token: bearerToken.document.uuid, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [ICHELSU_REVEALING_EYES_FLAG]: {
            invocationId,
            sourceActorUuid: sourceActor.uuid,
            bearerActorUuid: bearerActor.uuid,
            bearerTokenUuid: bearerToken.document.uuid,
            targetActorUuid: recipient.uuid,
            applicationId,
            contentId: ICHELSU_CONTENT_ID,
            placement,
        } } },
    };
}

async function consumeIchelsuApplication({ sourceActor, bearerActor, applicationId, placement, applications }) {
    if (placement === "etched") {
        const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
        return Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
            .some((entry) => entry?.applicationId === applicationId));
    }
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "ichelsu", olegsQolOperationId: foundry.utils.randomID() });
    return Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
}

async function invokeIchelsuAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, bearerTokenUuid, fobSelfEffect = false }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== ICHELSU_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId, bearerTokenUuid].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-ichelsu-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingIchelsuInvocations.has(lockKey)) return { ok: false, code: "ichelsu-invocation-busy" };
    pendingIchelsuInvocations.add(lockKey);
    const createdEffects = [];
    let invocationMessage = null;
    try {
        const [sourceActor, bearerTokenDocument] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(bearerTokenUuid)]);
        if (!getRunesmithPrimaryClass(sourceActor) || bearerTokenDocument?.documentName !== "Token") return { ok: false, code: "invalid-ichelsu-invocation" };
        await runeRegistry.initialize();
        const record = getIchelsuRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === ICHELSU_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) => entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.document?.uuid === bearerTokenDocument.uuid) ?? null;
        if (!record || !application || !normalized || application.targetKind !== "creature" || application.targetUuid !== bearerActor?.uuid ||
            bearerActor?.documentName !== "Actor" || bearerToken?.actor?.uuid !== bearerActor.uuid || bearerToken.document.parent?.id !== bearerTokenDocument.parent?.id ||
            !hasLinkedIchelsuPassiveEffect({ bearerActor, sourceActor, applicationId, placement })) return { ok: false, code: "ichelsu-application-unavailable" };

        const invocationId = foundry.utils.randomID();
        for (const recipient of getIchelsuEmanationRecipients(bearerToken)) {
            const [effect] = await recipient.createEmbeddedDocuments("Item", [ichelsuRevealingEyesEffectSource({ sourceActor, bearerActor, bearerToken, recipient, applicationId, placement, invocationId })]);
            if (!effect) throw new Error("Ichelsu Revealing Eyes Effect creation failed.");
            createdEffects.push(effect);
        }
        // The request flag is untrusted. The active GM independently verifies
        // the exact, still-attached Fob- application before extending only
        // Ichelsu's existing invocation Effect to its Runesmith.
        if (fobSelfEffect === true && hasFobInvocationApplication(sourceActor, { contentId, applicationId, placement }) &&
            !createdEffects.some((effect) => effect.parent?.uuid === sourceActor.uuid)) {
            const [effect] = await sourceActor.createEmbeddedDocuments("Item", [ichelsuRevealingEyesEffectSource({
                sourceActor,
                bearerActor,
                bearerToken,
                recipient: sourceActor,
                applicationId,
                placement,
                invocationId,
            })]);
            if (!effect) throw new Error("Ichelsu Fob Revealing Eyes Effect creation failed.");
            createdEffects.push(effect);
        }
        invocationMessage = await createIchelsuInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId });
        if (!await consumeIchelsuApplication({ sourceActor, bearerActor, applicationId, placement, applications })) {
            throw new Error("Ichelsu application removal failed.");
        }
        return { ok: true, invocationId, recipientCount: createdEffects.length };
    } catch (error) {
        console.error("Oleg's QoL | Ichelsu invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        await Promise.all(createdEffects.map((effect) => effect.delete().catch(() => null)));
        if (invocationMessage?.delete) await invocationMessage.delete().catch(() => null);
        return { ok: false, code: "ichelsu-invocation-failed" };
    } finally { pendingIchelsuInvocations.delete(lockKey); }
}

function getUlgatusRecord(runeUuid = null) {
    const record = runeRegistry.get(ULGATUS_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getUlgatusResistance(sourceActor) {
    return getRunesmithCharacterLevel(sourceActor) >= 17 ? 20 : 10;
}

function getUlgatusInvocationEffectTemplateUuid(sourceActor) {
    const resistance = getUlgatusResistance(sourceActor);
    return `Compendium.${MODULE_ID}.effects.Item.${ULGATUS_INVOCATION_EFFECT_TEMPLATE_IDS[resistance]}`;
}

function getUlgatusPassiveEffect({ bearerActor, sourceActor, applicationId, placement, armor }) {
    return [...(bearerActor?.items ?? [])].find((effect) => {
        const flags = placement === "etched"
            ? effect?.flags?.[MODULE_ID]?.passiveRuneEffect
            : effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return effect?.type === "effect" && flags?.applicationId === applicationId && flags.contentId === ULGATUS_CONTENT_ID &&
            flags.sourceActorUuid === sourceActor?.uuid && flags.bearerActorUuid === bearerActor?.uuid && flags.itemId === armor?.id;
    }) ?? null;
}

async function getUlgatusApplicationState({ sourceActorUuid, applicationId, placement, runeUuid = null }) {
    const sourceActor = await fromUuid(sourceActorUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !["etched", "traced"].includes(placement)) return null;
    await runeRegistry.initialize();
    const record = getUlgatusRecord(runeUuid);
    const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
    const application = Array.isArray(applications)
        ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === ULGATUS_CONTENT_ID)
        : null;
    const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
        entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
    );
    const [bearerActor, armor] = await Promise.all([
        fromUuid(application?.bearerActorUuid ?? ""),
        application?.targetKind === "item" ? fromUuid(application.targetUuid ?? "") : null,
    ]);
    if (!record || !application || !normalized || bearerActor?.documentName !== "Actor" ||
        armor?.documentName !== "Item" || armor.type !== "armor" || armor.actor?.uuid !== bearerActor.uuid ||
        !getUlgatusPassiveEffect({ bearerActor, sourceActor, applicationId, placement, armor })) return null;
    return { sourceActor, record: getInvocationPresentationRecord(record, application), applications, application, bearerActor, armor };
}

async function setUlgatusCooldown({ sourceActor, applicationId, placement }) {
    const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
    if (!Array.isArray(applications)) return false;
    const application = applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === ULGATUS_CONTENT_ID);
    if (!application) return false;
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = {
        ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
        [placement]: applications.map((entry) => entry?.applicationId === applicationId
            ? { ...entry, options: { ...(entry.options && typeof entry.options === "object" ? entry.options : {}), ulgatusState: "cooldown" } }
            : entry),
    };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
        olegsQolUlgatusCooldown: true,
        olegsQolOperationId: foundry.utils.randomID(),
    });
    if (placement === "etched") {
        return Boolean((await synchronizePassiveRuneEffects({
            sourceActor,
            applicationId,
            localize: localizeModule,
            force: true,
        }))?.ok);
    }
    return Boolean((await synchronizeTracedRunePlaceholderAuthority({
        sourceActorUuid: sourceActor.uuid,
        applicationId,
    }))?.ok);
}

async function restoreUlgatusActiveEffectAuthority({ sourceActorUuid, bearerActorUuid, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        ![sourceActorUuid, bearerActorUuid, applicationId].every((value) => typeof value === "string" && value) ||
        !["etched", "traced"].includes(placement)) return { ok: false, code: "invalid-ulgatus-cooldown-restoration" };
    const sourceActor = await fromUuid(sourceActorUuid);
    if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "ulgatus-application-unavailable" };
    const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
    const application = Array.isArray(applications)
        ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === ULGATUS_CONTENT_ID)
        : null;
    if (!application || application.bearerActorUuid !== bearerActorUuid || application.options?.ulgatusState !== "cooldown") {
        return { ok: false, code: "ulgatus-cooldown-unavailable" };
    }
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = {
        ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
        [placement]: applications.map((entry) => entry?.applicationId === applicationId
            ? { ...entry, options: { ...(entry.options && typeof entry.options === "object" ? entry.options : {}), ulgatusState: "active" } }
            : entry),
    };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
        olegsQolUlgatusCooldown: true,
        olegsQolOperationId: foundry.utils.randomID(),
    });
    const synchronized = placement === "etched"
        ? await synchronizePassiveRuneEffects({ sourceActor, applicationId, localize: localizeModule, force: true })
        : await synchronizeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, applicationId });
    return synchronized?.ok !== false ? { ok: true } : { ok: false, code: "ulgatus-cooldown-effect-failed" };
}

function getUlgatusCooldownApplication(sourceActor, applicationId) {
    if (typeof applicationId !== "string" || !applicationId) return null;
    for (const placement of ["etched", "traced"]) {
        const applications = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) && applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === ULGATUS_CONTENT_ID &&
            entry?.options?.ulgatusState === "cooldown"
        );
        if (application) return { application, placement };
    }
    return null;
}

function getUlgatusCooldownEffect({ bearerActor, sourceActorUuid, applicationId, placement }) {
    return [...(bearerActor?.items ?? [])].find((effect) => {
        const flags = getUlgatusPassiveFlags(effect);
        return effect?.type === "effect" && flags?.sourceActorUuid === sourceActorUuid &&
            flags?.applicationId === applicationId && flags?.placement === placement &&
            (flags.role === ULGATUS_COOLDOWN_EFFECT_ROLE || flags.ulgatusState === "cooldown");
    }) ?? null;
}

/** Clears one existing Runesmith cooldown without changing world or combat time. */
async function clearRunesmithCooldownAuthority({ sourceActorUuid, contentId, applicationId = null }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        typeof sourceActorUuid !== "string" || ![ULGATUS_CONTENT_ID, AV_DIACRITIC_CONTENT_ID, PER_DIACRITIC_CONTENT_ID, SUN_DIACRITIC_CONTENT_ID, NESH_DIACRITIC_CONTENT_ID].includes(contentId)) {
        return { ok: false, code: "invalid-runesmith-cooldown-clear" };
    }
    const sourceActor = await fromUuid(sourceActorUuid);
    if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "runesmith-source-unavailable" };

    if ([AV_DIACRITIC_CONTENT_ID, PER_DIACRITIC_CONTENT_ID, SUN_DIACRITIC_CONTENT_ID, NESH_DIACRITIC_CONTENT_ID].includes(contentId)) {
        const cooldownEffect = getRunesmithDiacriticCooldownEffect(sourceActor, contentId);
        if (!cooldownEffect) return { ok: true, changed: false };
        await cooldownEffect.delete();
        return { ok: true, changed: true };
    }

    const state = getUlgatusCooldownApplication(sourceActor, applicationId);
    if (!state) return { ok: true, changed: false };
    const bearerActor = await fromUuid(state.application.bearerActorUuid);
    if (bearerActor?.documentName !== "Actor") return { ok: false, code: "ulgatus-bearer-unavailable" };

    // Expiry removes this Effect, whose existing lifecycle restores the active
    // Ulgatus state. Delete the same marker, then await that restoration here
    // so the repertoire can be refreshed immediately.
    const cooldownEffect = getUlgatusCooldownEffect({
        bearerActor,
        sourceActorUuid: sourceActor.uuid,
        applicationId,
        placement: state.placement,
    });
    if (cooldownEffect) await cooldownEffect.delete();
    const restored = await restoreUlgatusActiveEffectAuthority({
        sourceActorUuid: sourceActor.uuid,
        bearerActorUuid: bearerActor.uuid,
        applicationId,
        placement: state.placement,
    });
    return restored.ok ? { ok: true, changed: true } : restored;
}

function getUlgatusConditionLabel(conditionSlug) {
    const key = globalThis.CONFIG?.PF2E?.conditionTypes?.[conditionSlug];
    return key ? game.i18n.localize(key) : conditionSlug;
}

async function rollUlgatusFlatCheck({ bearerActor, conditionSlug, dc }) {
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: bearerActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><p>${escapeHtml(localizeModule("Runesmith.ulgatusProtectionAttempt", { condition: getUlgatusConditionLabel(conditionSlug), dc }))}</p></article>`,
    });
    const check = new game.pf2e.CheckModifier("ulgatus-flat-check", { modifiers: [] });
    return game.pf2e.Check.roll(check, {
        actor: bearerActor,
        type: "flat-check",
        title: localizeModule("Runesmith.ulgatusFlatCheckTitle", { dc }),
        dc: { value: dc, visible: true },
        createMessage: true,
        skipDialog: true,
    });
}

async function replayUlgatusConditionChange({ bearerActor, operation, conditionSource, conditionUuid, changes }) {
    if (operation === "create") {
        const source = foundry.utils.deepClone(conditionSource);
        delete source._id;
        const [created] = await bearerActor.createEmbeddedDocuments("Item", [source], { [ULGATUS_REPLAY_OPTION]: true });
        return Boolean(created);
    }
    const condition = await fromUuid(conditionUuid);
    if (condition?.documentName !== "Item" || condition.actor?.uuid !== bearerActor.uuid) return false;
    await condition.update(changes, { [ULGATUS_REPLAY_OPTION]: true });
    return true;
}

async function resolveUlgatusConditionChangeAuthority({ sourceActorUuid: requestingBearerActorUuid, ulgatusSourceActorUuid, bearerActorUuid, applicationId, placement, operation, conditionSlug, conditionSource, conditionUuid, changes, oldValue, requestedValue }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        ![requestingBearerActorUuid, ulgatusSourceActorUuid, bearerActorUuid, applicationId, conditionSlug].every((value) => typeof value === "string" && value) ||
        !["etched", "traced"].includes(placement) || !["create", "update"].includes(operation) || !ULGATUS_PROTECTED_CONDITION_SLUGS.has(conditionSlug)) {
        return { ok: false, code: "invalid-ulgatus-condition-change" };
    }
    const lockKey = `${ulgatusSourceActorUuid}:${placement}:${applicationId}`;
    if (pendingUlgatusConditionChanges.has(lockKey)) return { ok: false, code: "ulgatus-condition-busy" };
    pendingUlgatusConditionChanges.add(lockKey);
    try {
        const state = await getUlgatusApplicationState({ sourceActorUuid: ulgatusSourceActorUuid, applicationId, placement });
        if (!state || state.bearerActor.uuid !== bearerActorUuid || requestingBearerActorUuid !== bearerActorUuid) return { ok: false, code: "ulgatus-application-unavailable" };
        if (operation === "create") {
            if (conditionSource?.type !== "condition" || getConditionSlug(conditionSource) !== conditionSlug ||
                !Number.isInteger(Number(conditionSource.system?.value?.value)) || Number(conditionSource.system.value.value) < 1) {
                return { ok: false, code: "invalid-ulgatus-condition-change" };
            }
        } else {
            const condition = await fromUuid(conditionUuid ?? "");
            if (condition?.documentName !== "Item" || condition.actor?.uuid !== state.bearerActor.uuid || condition.type !== "condition" ||
                getConditionSlug(condition) !== conditionSlug || Number(condition._source?.system?.value?.value) !== oldValue ||
                !Number.isInteger(requestedValue) || requestedValue <= oldValue || Number(getChangedConditionValue(changes)) !== requestedValue) {
                return { ok: false, code: "invalid-ulgatus-condition-change" };
            }
        }
        const dc = getRunesmithCharacterLevel(state.sourceActor) >= 17 ? 10 : 15;
        const roll = await rollUlgatusFlatCheck({ bearerActor: state.bearerActor, conditionSlug, dc });
        if ((roll?.degreeOfSuccess ?? 0) >= 2) {
            const cooldownSet = await setUlgatusCooldown({
                sourceActor: state.sourceActor,
                applicationId,
                placement,
            });
            return cooldownSet ? { ok: true, outcome: "prevented" } : { ok: false, code: "ulgatus-cooldown-failed" };
        }
        return await replayUlgatusConditionChange({ bearerActor: state.bearerActor, operation, conditionSource, conditionUuid, changes })
            ? { ok: true, outcome: "replayed" }
            : { ok: false, code: "ulgatus-replay-failed" };
    } catch (error) {
        console.error("Oleg's QoL | Ulgatus condition authority failed.", { sourceActorUuid: ulgatusSourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "ulgatus-condition-failed" };
    } finally { pendingUlgatusConditionChanges.delete(lockKey); }
}

async function createUlgatusInvocationEffect({ sourceActor, bearerActor, applicationId, placement }) {
    const resistance = getUlgatusResistance(sourceActor);
    const template = await getUlgatusInvocationEffectTemplate(sourceActor);
    if (template?.documentName !== "Item" || template.type !== "effect") return null;
    const source = template.toObject();
    delete source._id;
    source.system.rules = [{ key: "Resistance", type: ["critical-hits"], value: resistance }];
    source.system.description = { value: localizeModule("Runesmith.ulgatusInvocationEffectDescription", { resistance }), gm: "" };
    source.system.context = { origin: { actor: bearerActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } };
    source.flags ??= {};
    source.flags[MODULE_ID] = { ...(source.flags[MODULE_ID] ?? {}), [ULGATUS_INVOCATION_FLAG]: {
        sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid, applicationId, placement, resistance,
    } };
    const [effect] = await bearerActor.createEmbeddedDocuments("Item", [source]);
    return effect ?? null;
}

async function getUlgatusInvocationEffectTemplate(sourceActor) {
    const templateId = ULGATUS_INVOCATION_EFFECT_TEMPLATE_IDS[getUlgatusResistance(sourceActor)];
    const pack = game.packs.get(EFFECT_PACK_ID);
    if (!templateId || !pack) return null;
    return pack.getDocument(templateId);
}

async function consumeUlgatusApplication({ sourceActor, bearerActor, applicationId, placement, applications }) {
    if (placement === "etched") {
        const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
        return Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
    }
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "ulgatus", olegsQolOperationId: foundry.utils.randomID() });
    return Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
}

async function invokeUlgatusAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== ULGATUS_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-ulgatus-invocation" };
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingUlgatusInvocations.has(lockKey)) return { ok: false, code: "ulgatus-invocation-busy" };
    pendingUlgatusInvocations.add(lockKey);
    const effects = [];
    try {
        const state = await getUlgatusApplicationState({ sourceActorUuid, applicationId, placement, runeUuid });
        if (!state) return { ok: false, code: "ulgatus-application-unavailable" };
        const bearerEffect = await createUlgatusInvocationEffect({ sourceActor: state.sourceActor, bearerActor: state.bearerActor, applicationId, placement });
        if (!bearerEffect) return { ok: false, code: "ulgatus-invocation-effect-failed" };
        effects.push(bearerEffect);
        if (hasFobInvocationApplication(state.sourceActor, { contentId, applicationId, placement }) &&
            state.sourceActor.uuid !== state.bearerActor.uuid) {
            const fobEffect = await createUlgatusInvocationEffect({
                sourceActor: state.sourceActor,
                bearerActor: state.sourceActor,
                applicationId,
                placement,
            });
            if (!fobEffect) throw new Error("Ulgatus Fob invocation Effect creation failed.");
            effects.push(fobEffect);
        }
        if (!await consumeUlgatusApplication({
            sourceActor: state.sourceActor,
            bearerActor: state.bearerActor,
            applicationId,
            placement,
            applications: state.applications,
        })) throw new Error("Ulgatus application removal failed.");
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor: state.sourceActor }),
            content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(state.record.name)}</h2><p>${escapeHtml(localizeModule("Runesmith.ulgatusInvoked", { resistance: getUlgatusResistance(state.sourceActor) }))}</p></article>`,
            flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid, runeUuid, contentId, placement, applicationId } } },
        });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Ulgatus invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        await Promise.all(effects.map((effect) => effect.delete().catch(() => null)));
        return { ok: false, code: "ulgatus-invocation-failed" };
    } finally { pendingUlgatusInvocations.delete(lockKey); }
}

async function resolveRanshuInvocationSaveAuthority({ invocationId, saveMessageId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || ![invocationId, saveMessageId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-ranshu-save-result" };
    const message = game.messages?.get(saveMessageId) ?? null;
    const invocationMessage = game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[RANSHU_INVOCATION_FLAG]?.invocationId === invocationId) ?? null;
    const invocation = invocationMessage?.flags?.[MODULE_ID]?.[RANSHU_INVOCATION_FLAG];
    const context = message?.flags?.pf2e?.context ?? null;
    const isFortitude = collectEsvadirStructuredStrings(context).some((value) => value === "fortitude" || value.endsWith(":fortitude"));
    const sourceActor = await fromUuid(invocation?.sourceActorUuid);
    const targetActor = await fromUuid(invocation?.targetActorUuid);
    if (!invocation || invocation.processed || invocation.contentId !== RANSHU_CONTENT_ID || !["etched", "traced"].includes(invocation.placement) || !getRunesmithPrimaryClass(sourceActor) || !getRanshuInvocationData(sourceActor) || !targetActor?.getStatistic?.("fortitude")?.roll || getRanshuInvocationIdFromSave(message) !== invocationId || context?.type !== "saving-throw" || !isFortitude || getMessageSpeakerActor(message)?.uuid !== invocation.targetActorUuid) return { ok: false, code: "invalid-ranshu-save-result" };
    const outcome = degreeOfSuccessStringFromRoll(message?.rolls?.[0]);
    if (!outcome) return { ok: false, code: "invalid-ranshu-save-result" };
    await invocationMessage.update({
        [`flags.${MODULE_ID}.${RANSHU_INVOCATION_FLAG}.processed`]: true,
        [`flags.${MODULE_ID}.${RANSHU_INVOCATION_FLAG}.outcome`]: outcome,
    });
    return { ok: true, outcome };
}

async function invokeCamonicaAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, requestingUserId, tiDamageType = null }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || contentId !== CAMONICA_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-camonica-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingCamonicaInvocations.has(lockKey)) return { ok: false, code: "camonica-invocation-busy" };
    pendingCamonicaInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getCamonicaInvocationData(sourceActor)) return { ok: false, code: "invalid-camonica-invocation" };
        await runeRegistry.initialize();
        const record = getCamonicaRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === CAMONICA_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        if (!record || !application || !normalized) return { ok: false, code: "camonica-application-unavailable" };

        const targetActor = typeof application.bearerActorUuid === "string" ? await fromUuid(application.bearerActorUuid) : null;
        const targetCanSave = Boolean(targetActor?.documentName === "Actor" && targetActor.getStatistic?.("will")?.roll);
        const linkedEffect = targetActor?.documentName !== "Actor" || [...(targetActor.items ?? [])].some((item) => placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId &&
                item.flags[MODULE_ID].passiveRuneEffect.contentId === CAMONICA_CONTENT_ID &&
                item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid &&
                item.flags[MODULE_ID].passiveRuneEffect.bearerActorUuid === targetActor.uuid
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId &&
                item.flags[MODULE_ID].tracedRunePlaceholder.contentId === CAMONICA_CONTENT_ID &&
                item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid
        );
        if (!linkedEffect) return { ok: false, code: "camonica-application-unavailable" };
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor, tiDamageType });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "camonica-application-unavailable" };
        let effectRemoved = false;
        if (placement === "etched") {
            const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            effectRemoved = Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "camonica", olegsQolOperationId: foundry.utils.randomID() });
            effectRemoved = targetActor?.documentName !== "Actor"
                ? true
                : Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: targetActor.uuid, applicationId }))?.ok);
        }
        if (!effectRemoved) return { ok: false, code: "camonica-effect-removal-failed" };
        const invocationId = foundry.utils.randomID();
        await createCamonicaInvocationMessage({
            sourceActor, record: getInvocationPresentationRecord(record, application),
            invocation: { invocationId, sourceActorUuid: sourceActor.uuid, targetActorUuid: targetCanSave ? targetActor.uuid : null, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, controllerUserId: requestingUserId, diacriticModifier },
            placement,
        });
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Camonica invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "camonica-invocation-failed" };
    } finally { pendingCamonicaInvocations.delete(lockKey); }
}

async function applyCamonicaStupefied({ targetActor, sourceActor, invocationId, value }) {
    if (targetActor?.documentName !== "Actor" || !invocationId || ![1, 2].includes(value)) return false;
    if ([...(targetActor.items ?? [])].some((item) => item?.flags?.[MODULE_ID]?.camonicaStupefied?.invocationId === invocationId)) return true;
    const template = await findPf2eSystemItem({ cacheKey: "condition-stupefied", preferredCollections: ["pf2e.conditionitems"], names: ["Stupefied"], slugs: ["stupefied"], types: ["condition"] });
    if (!template?.uuid) return false;
    const [effect] = await targetActor.createEmbeddedDocuments("Item", [{
        name: localizeModule("Runesmith.camonicaStupefiedName", { value }), type: "effect", img: template.img,
        system: {
            description: { value: localizeModule("Runesmith.camonicaStupefiedDescription", { value }), gm: "" },
            rules: [{ key: "GrantItem", uuid: template.uuid, flag: "camonicaStupefied", allowDuplicate: true, alterations: [{ mode: "override", property: "badge-value", value }], onDeleteActions: { grantee: "cascade", granter: "cascade" } }],
            slug: "camonica-temporary-stupefied", level: { value: 1 }, traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false }, tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null, context: { origin: { actor: sourceActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        }, flags: { [MODULE_ID]: { camonicaStupefied: { invocationId, sourceActorUuid: sourceActor.uuid, value } } },
    }]);
    return Boolean(effect);
}

async function resolveCamonicaInvocationSaveAuthority({ invocationId, saveMessageId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || ![invocationId, saveMessageId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-camonica-save-result" };
    const message = game.messages?.get(saveMessageId) ?? null;
    const invocationMessage = game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[CAMONICA_INVOCATION_FLAG]?.invocationId === invocationId) ?? null;
    const invocation = invocationMessage?.flags?.[MODULE_ID]?.[CAMONICA_INVOCATION_FLAG];
    const context = message?.flags?.pf2e?.context ?? null;
    const isWill = collectEsvadirStructuredStrings(context).some((entry) => entry === "will" || entry.endsWith(":will"));
    if (!invocation || invocation.processed || invocation.contentId !== CAMONICA_CONTENT_ID || !["etched", "traced"].includes(invocation.placement) || typeof invocation.sourceActorUuid !== "string" || typeof invocation.targetActorUuid !== "string") return { ok: false, code: "invalid-camonica-save-result" };
    const sourceActor = await fromUuid(invocation.sourceActorUuid);
    const targetActor = await fromUuid(invocation.targetActorUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !getCamonicaInvocationData(sourceActor) || !targetActor?.getStatistic?.("will")?.roll || getCamonicaInvocationIdFromSave(message) !== invocationId || context?.type !== "saving-throw" || !isWill || getMessageSpeakerActor(message)?.uuid !== invocation.targetActorUuid) return { ok: false, code: "invalid-camonica-save-result" };
    const outcome = degreeOfSuccessStringFromRoll(message?.rolls?.[0]);
    if (!outcome) return { ok: false, code: "invalid-camonica-save-result" };
    const stupefied = outcome === "failure" ? 1 : outcome === "criticalFailure" ? 2 : 0;
    if (stupefied && !await applyCamonicaStupefied({ targetActor, sourceActor, invocationId, value: stupefied })) return { ok: false, code: "camonica-stupefied-failed" };
    await invocationMessage.update({
        [`flags.${MODULE_ID}.${CAMONICA_INVOCATION_FLAG}.processed`]: true,
        [`flags.${MODULE_ID}.${CAMONICA_INVOCATION_FLAG}.outcome`]: outcome,
    });
    return { ok: true, outcome };
}

function getHoltrikRaiseAction(bearerActor, shield) {
    if (shield?.isRaised || bearerActor?.heldShield?.id !== shield?.id) return null;
    return (bearerActor.system?.actions ?? []).find((action) =>
        action?.ready && action.item?.shield?.id === shield.id
    )?.auxiliaryActions?.find((action) => action?.action === "raise-a-shield") ?? null;
}

function getBaruielPassiveFlags(effect) {
    const passive = effect?.flags?.[MODULE_ID]?.passiveRuneEffect;
    if (passive?.contentId === BARUIEL_CONTENT_ID) return passive;
    const traced = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
    return traced?.type === "traced-rune-placeholder" && traced?.contentId === BARUIEL_CONTENT_ID ? traced : null;
}

function getActorSceneTokens(actor, scene = canvas.scene) {
    if (actor?.documentName !== "Actor" || scene?.documentName !== "Scene") return [];
    return (canvas.tokens?.placeables ?? []).filter((token) =>
        token?.actor?.uuid === actor.uuid && token.document?.parent?.id === scene.id
    );
}

function hasBaruielAllyWithinTenFeet(bearerActor, bearerTokens = getActorSceneTokens(bearerActor)) {
    if (bearerActor?.documentName !== "Actor") return false;
    const scene = canvas.scene;
    if (scene?.documentName !== "Scene") return false;
    const creatureTokens = (canvas.tokens?.placeables ?? []).filter((token) =>
        token?.document?.parent?.id === scene.id && token.actor?.isOfType?.("creature") &&
        token.actor.uuid !== bearerActor.uuid && token.actor.isAllyOf?.(bearerActor)
    );
    // TokenPF2e#distanceTo measures mechanical token bounds, so this is an
    // emanation edge distance and correctly handles Large/Huge footprints.
    return bearerTokens.some((bearerToken) => creatureTokens.some((allyToken) =>
        typeof bearerToken.distanceTo === "function" && bearerToken.distanceTo(allyToken) <= 10
    ));
}

function hasActiveBaruielPassiveEffect(actor) {
    return [...(actor?.items ?? [])].some((item) => {
        const flags = getBaruielPassiveFlags(item);
        return item?.type === "effect" && flags?.bearerActorUuid === actor?.uuid &&
            typeof flags.applicationId === "string" && typeof flags.sourceActorUuid === "string";
    });
}

function getChangedConditionValue(changes) {
    if (Object.hasOwn(changes ?? {}, "system.value.value")) return changes["system.value.value"];
    return changes?.system?.value?.value;
}

function setChangedConditionValue(changes, value) {
    if (Object.hasOwn(changes ?? {}, "system.value.value")) changes["system.value.value"] = value;
    else {
        changes.system ??= {};
        changes.system.value ??= {};
        changes.system.value.value = value;
    }
}

function replaceBaruielFrightenedReduction(condition, changes) {
    if (!isRunesmithChangesEnabled() || condition?.type !== "condition" || condition.slug !== "frightened") return;
    const bearerActor = condition.actor;
    const oldValue = Number(condition._source?.system?.value?.value);
    const requestedValue = Number(getChangedConditionValue(changes));
    // This is deliberately a replacement of exactly -1, not an additional
    // decrement. Deletions, increases, assignments, and -2-or-more changes
    // never enter this path.
    if (!Number.isInteger(oldValue) || oldValue <= 1 || requestedValue !== oldValue - 1 ||
        !hasActiveBaruielPassiveEffect(bearerActor) || !hasBaruielAllyWithinTenFeet(bearerActor)) return;
    setChangedConditionValue(changes, Math.max(oldValue - 2, 0));
}

function getUlgatusPassiveFlags(effect) {
    const passive = effect?.flags?.[MODULE_ID]?.passiveRuneEffect;
    if (passive?.contentId === ULGATUS_CONTENT_ID) return { ...passive, placement: "etched" };
    const traced = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
    return traced?.type === "traced-rune-placeholder" && traced?.contentId === ULGATUS_CONTENT_ID
        ? { ...traced, placement: "traced" }
        : null;
}

function getActiveUlgatusProtection(bearerActor) {
    if (bearerActor?.documentName !== "Actor") return null;
    return [...(bearerActor.items ?? [])].flatMap((effect) => {
        const flags = getUlgatusPassiveFlags(effect);
        return effect?.type === "effect" && flags?.bearerActorUuid === bearerActor.uuid &&
            typeof flags.applicationId === "string" && typeof flags.sourceActorUuid === "string" &&
            flags?.role !== ULGATUS_COOLDOWN_EFFECT_ROLE && flags?.ulgatusState !== "cooldown"
            ? [flags]
            : [];
    }).sort((left, right) => left.applicationId.localeCompare(right.applicationId))[0] ?? null;
}

function handleUlgatusCooldownEffectDeleted(effect) {
    if (!isRunesmithChangesEnabled() || effect?.type !== "effect") return;
    const flags = getUlgatusPassiveFlags(effect);
    if (!flags || (flags.role !== ULGATUS_COOLDOWN_EFFECT_ROLE && flags.ulgatusState !== "cooldown") ||
        ![flags.sourceActorUuid, flags.bearerActorUuid, flags.applicationId, flags.placement].every((value) => typeof value === "string" && value)) return;
    // Run after Foundry has completed the document deletion. Synchronizing
    // during the delete hook can otherwise update the disappearing document.
    setTimeout(() => {
        void executeAuthorityAsGM("restoreUlgatusActiveEffect", {
            sourceActorUuid: flags.sourceActorUuid,
            bearerActorUuid: flags.bearerActorUuid,
            applicationId: flags.applicationId,
            placement: flags.placement,
        }, { notify: false }).catch((error) => console.error("Oleg's QoL | Ulgatus cooldown restoration failed.", error));
    }, 0);
}

function getConditionSource(item) {
    const source = item?.toObject?.() ?? item?._source ?? null;
    return source && typeof source === "object" ? foundry.utils.deepClone(source) : null;
}

function getConditionSlug(itemOrSource) {
    return itemOrSource?.slug ?? itemOrSource?.system?.slug ?? "";
}

function interceptUlgatusConditionCreate(condition, _data, options, userId) {
    if (!isRunesmithChangesEnabled() || userId !== game.user?.id || options?.[ULGATUS_REPLAY_OPTION] || condition?.type !== "condition") return;
    const bearerActor = condition.actor;
    const slug = getConditionSlug(condition);
    const value = Number(condition?._source?.system?.value?.value ?? condition?.system?.value?.value);
    const protection = getActiveUlgatusProtection(bearerActor);
    if (!ULGATUS_PROTECTED_CONDITION_SLUGS.has(slug) || !Number.isInteger(value) || value < 1 || !protection) return;
    const source = getConditionSource(condition);
    if (!source) return;
    void executeAuthorityAsGM("resolveUlgatusConditionChange", {
        // The bearer initiates this document operation. SocketLib validates
        // that actor's ownership; the active GM revalidates the linked source
        // Runesmith/application before changing the bearer.
        sourceActorUuid: bearerActor.uuid,
        ulgatusSourceActorUuid: protection.sourceActorUuid,
        bearerActorUuid: bearerActor.uuid,
        applicationId: protection.applicationId,
        placement: protection.placement,
        operation: "create",
        conditionSlug: slug,
        conditionSource: source,
        initiatingUserId: userId,
    }, { notify: false }).catch((error) => console.error("Oleg's QoL | Ulgatus condition-create resolution failed.", error));
    return false;
}

function interceptUlgatusConditionUpdate(condition, changes, options, userId) {
    if (!isRunesmithChangesEnabled() || userId !== game.user?.id || options?.[ULGATUS_REPLAY_OPTION] || condition?.type !== "condition") return;
    const bearerActor = condition.actor;
    const slug = getConditionSlug(condition);
    const oldValue = Number(condition._source?.system?.value?.value);
    const requestedValue = Number(getChangedConditionValue(changes));
    const protection = getActiveUlgatusProtection(bearerActor);
    if (!ULGATUS_PROTECTED_CONDITION_SLUGS.has(slug) || !Number.isInteger(oldValue) || !Number.isInteger(requestedValue) ||
        requestedValue <= oldValue || !protection) return;
    const conditionUuid = condition.uuid;
    if (typeof conditionUuid !== "string") return;
    void executeAuthorityAsGM("resolveUlgatusConditionChange", {
        sourceActorUuid: bearerActor.uuid,
        ulgatusSourceActorUuid: protection.sourceActorUuid,
        bearerActorUuid: bearerActor.uuid,
        applicationId: protection.applicationId,
        placement: protection.placement,
        operation: "update",
        conditionSlug: slug,
        conditionUuid,
        changes: foundry.utils.deepClone(changes),
        oldValue,
        requestedValue,
        initiatingUserId: userId,
    }, { notify: false }).catch((error) => console.error("Oleg's QoL | Ulgatus condition-update resolution failed.", error));
    return false;
}

function getBaruielAlliedCreatureTokens(bearerToken) {
    const bearerActor = bearerToken?.actor;
    const scene = bearerToken?.document?.parent ?? null;
    if (bearerActor?.documentName !== "Actor" || scene?.documentName !== "Scene" || canvas.scene?.id !== scene.id) return [];
    return (canvas.tokens?.placeables ?? []).filter((token) =>
        token !== bearerToken && token?.document?.parent?.id === scene.id && token.actor?.isOfType?.("creature") &&
        token.actor.uuid !== bearerActor.uuid && token.actor.isAllyOf?.(bearerActor) &&
        typeof bearerToken.distanceTo === "function" && bearerToken.distanceTo(token) <= 10
    );
}

function hasLinkedBaruielPassiveEffect({ bearerActor, sourceActor, applicationId, placement }) {
    return [...(bearerActor?.items ?? [])].some((item) => {
        const flags = placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return item?.type === "effect" && flags?.applicationId === applicationId && flags.contentId === BARUIEL_CONTENT_ID &&
            flags.sourceActorUuid === sourceActor?.uuid && flags.bearerActorUuid === bearerActor?.uuid;
    });
}

async function consumeBaruielApplication({ sourceActor, bearerActor, applicationId, placement, applications }) {
    if (placement === "etched") {
        const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
        return Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
    }
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = {
        ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
        traced: applications.filter((entry) => entry?.applicationId !== applicationId),
    };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
        olegsQolRunesmithInvocation: "baruiel", olegsQolOperationId: foundry.utils.randomID(),
    });
    return Boolean((await removeTracedRunePlaceholderAuthority({
        sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId,
    }))?.ok);
}

async function invokeBaruielAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, bearerTokenUuid }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== BARUIEL_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId, bearerTokenUuid].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-baruiel-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingBaruielInvocations.has(lockKey)) return { ok: false, code: "baruiel-invocation-busy" };
    pendingBaruielInvocations.add(lockKey);
    try {
        const [sourceActor, bearerTokenDocument] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(bearerTokenUuid)]);
        if (!getRunesmithPrimaryClass(sourceActor) || bearerTokenDocument?.documentName !== "Token") return { ok: false, code: "invalid-baruiel-invocation" };
        await runeRegistry.initialize();
        const record = runeRegistry.getAll().find((entry) => entry.uuid === runeUuid && entry.contentId === BARUIEL_CONTENT_ID && entry.kind === "rune") ?? null;
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === BARUIEL_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        if (!record || !application || !normalized || application.targetKind !== "creature" ||
            typeof application.targetUuid !== "string" || typeof application.bearerActorUuid !== "string") return { ok: false, code: "baruiel-application-unavailable" };
        const bearerActor = await fromUuid(application.bearerActorUuid);
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.document?.uuid === bearerTokenDocument.uuid) ?? null;
        if (application.targetUuid !== bearerActor?.uuid || bearerActor?.documentName !== "Actor" || bearerToken?.actor?.uuid !== bearerActor.uuid ||
            bearerToken.document.parent?.id !== bearerTokenDocument.parent?.id || !hasLinkedBaruielPassiveEffect({ bearerActor, sourceActor, applicationId, placement })) {
            return { ok: false, code: "baruiel-application-unavailable" };
        }
        const recipients = [...new Map(getBaruielAlliedCreatureTokens(bearerToken)
            .map((token) => [token.actor.uuid, token.actor])).values()];
        for (const recipient of recipients) {
            const frightened = recipient.getCondition?.("frightened") ?? null;
            const value = Number(frightened?.value ?? frightened?.system?.value?.value);
            if (frightened?.id && Number.isInteger(value) && value > 0) {
                await game.pf2e.ConditionManager.updateConditionValue(frightened.id, recipient, Math.max(value - 2, 0));
            }
        }
        return await consumeBaruielApplication({ sourceActor, bearerActor, applicationId, placement, applications })
            ? { ok: true, recipientCount: recipients.length }
            : { ok: false, code: "baruiel-effect-removal-failed" };
    } catch (error) {
        console.error("Oleg's QoL | Baruiel invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "baruiel-invocation-failed" };
    } finally { pendingBaruielInvocations.delete(lockKey); }
}

async function createBaruielInvocationMessage({ sourceActor, record, placement = "repertoire" }) {
    const excerpt = await getRuneInvocationExcerpt(record, sourceActor);
    const content = excerpt || localizeModule("Runesmith.baruielInvocationDescription");
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${content}</article>`,
        flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement } } },
    });
}

function getOljinexInvocationEffects(actor) {
    return [...(actor?.items ?? [])].filter((item) => {
        const invocation = item?.flags?.[MODULE_ID]?.[OLJINEX_INVOCATION_FLAG];
        return item?.type === "effect" && invocation?.contentId === OLJINEX_CONTENT_ID &&
            [invocation.invocationId, invocation.sourceActorUuid, invocation.bearerActorUuid].every((value) => typeof value === "string" && value);
    });
}

function getOljinexAdjacentCreatureTokens(bearerToken) {
    const bearerScene = bearerToken?.document?.parent ?? null;
    if (bearerScene?.documentName !== "Scene" || canvas.scene?.id !== bearerScene.id) return [];
    return (canvas.tokens?.placeables ?? []).filter((token) =>
        token !== bearerToken && token?.document?.parent?.id === bearerScene.id && token.actor?.isOfType?.("creature") &&
        // PF2e Token#isAdjacentTo uses Token#distanceTo and mechanicalBounds,
        // so it measures footprint edge distance rather than token centers.
        token.isAdjacentTo?.(bearerToken)
    );
}

function hasLinkedOljinexPassiveEffect({ bearerActor, sourceActor, shield, applicationId, placement }) {
    return [...(bearerActor?.items ?? [])].some((item) => {
        const effect = placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return effect?.applicationId === applicationId && effect.contentId === OLJINEX_CONTENT_ID &&
            effect.sourceActorUuid === sourceActor?.uuid && effect.bearerActorUuid === bearerActor?.uuid &&
            effect.itemId === shield?.id && effect.shieldUuid === shield?.uuid;
    });
}

async function getOljinexInvocationDescription(key, { bearerActor = null, sourceActor = null } = {}) {
    return TextEditor.enrichHTML(localizeModule(key, {
        bearerName: escapeHtml(bearerActor?.name ?? ""),
        seekAction: localizeModule("Runesmith.oljinexSeekAction"),
    }), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
}

async function createOljinexInvocationEffect({ targetActor, targetToken, bearerActor, bearerToken, sourceActor, applicationId, invocationId }) {
    if (targetActor?.documentName !== "Actor" || targetToken?.actor?.uuid !== targetActor.uuid) return null;
    const description = await getOljinexInvocationDescription("Runesmith.oljinexInvocationEffectDescription", { bearerActor, sourceActor });
    const [effect] = await targetActor.createEmbeddedDocuments("Item", [{
        name: localizeModule("Runesmith.oljinexInvocationEffectName"),
        type: "effect",
        img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: { value: description, gm: "" },
            rules: [],
            slug: "oljinex-invocation",
            level: { value: 1 },
            traits: { value: ["illusion", "mental", "visual"], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            // PF2e evaluates a one-round Effect's turn expiry against the Actor
            // that owns it; keep Runesmith and bearer identity in module flags.
            context: { origin: { actor: targetActor.uuid, token: targetToken.document.uuid, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [OLJINEX_INVOCATION_FLAG]: {
            invocationId,
            applicationId,
            contentId: OLJINEX_CONTENT_ID,
            sourceActorUuid: sourceActor.uuid,
            bearerActorUuid: bearerActor.uuid,
            bearerTokenUuid: bearerToken.document.uuid,
            targetTokenUuid: targetToken.document.uuid,
        } } },
    }]);
    return effect ?? null;
}

async function consumeOljinexApplication({ sourceActor, bearerActor, applicationId, placement, applications }) {
    if (placement === "etched") {
        const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
        return Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
    }
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = {
        ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
        traced: applications.filter((entry) => entry?.applicationId !== applicationId),
    };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
        olegsQolRunesmithInvocation: "oljinex",
        olegsQolOperationId: foundry.utils.randomID(),
    });
    return Boolean((await removeTracedRunePlaceholderAuthority({
        sourceActorUuid: sourceActor.uuid,
        targetActorUuid: bearerActor.uuid,
        applicationId,
    }))?.ok);
}

async function invokeOljinexAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, bearerTokenUuid }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== OLJINEX_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId, bearerTokenUuid].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-oljinex-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingOljinexInvocations.has(lockKey)) return { ok: false, code: "oljinex-invocation-busy" };
    pendingOljinexInvocations.add(lockKey);
    try {
        const [sourceActor, bearerTokenDocument] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(bearerTokenUuid)]);
        if (!getRunesmithPrimaryClass(sourceActor) || bearerTokenDocument?.documentName !== "Token") return { ok: false, code: "invalid-oljinex-invocation" };
        await runeRegistry.initialize();
        const record = runeRegistry.getAll().find((entry) => entry.uuid === runeUuid && entry.contentId === OLJINEX_CONTENT_ID && entry.kind === "rune") ?? null;
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications)
            ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === OLJINEX_CONTENT_ID)
            : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        if (!record || !application || !normalized || application.targetKind !== "item" ||
            typeof application.targetUuid !== "string" || typeof application.bearerActorUuid !== "string") {
            return { ok: false, code: "oljinex-application-unavailable" };
        }
        const [shield, bearerActor] = await Promise.all([fromUuid(application.targetUuid), fromUuid(application.bearerActorUuid)]);
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.document?.uuid === bearerTokenDocument.uuid) ?? null;
        if (shield?.documentName !== "Item" || shield.type !== "shield" || shield.actor?.uuid !== bearerActor?.uuid ||
            bearerActor?.documentName !== "Actor" || bearerToken?.actor?.uuid !== bearerActor.uuid ||
            bearerToken.document.parent?.id !== bearerTokenDocument.parent?.id || !hasLinkedOljinexPassiveEffect({ bearerActor, sourceActor, shield, applicationId, placement })) {
            return { ok: false, code: "oljinex-application-unavailable" };
        }

        // This is the only target snapshot: the authority calculates it from
        // live tokens instead of receiving a client-provided Actor list.
        const targets = [...new Map(getOljinexAdjacentCreatureTokens(bearerToken)
            .map((token) => [token.actor?.uuid, { actor: token.actor, token }]))
            .values()]
            .filter(({ actor }) => actor?.uuid && actor.uuid !== bearerActor.uuid);
        const invocationId = foundry.utils.randomID();
        if (!await consumeOljinexApplication({ sourceActor, bearerActor, applicationId, placement, applications })) {
            return { ok: false, code: "oljinex-effect-removal-failed" };
        }
        const created = [];
        try {
            for (const target of targets) {
                const effect = await createOljinexInvocationEffect({
                    targetActor: target.actor,
                    targetToken: target.token,
                    bearerActor,
                    bearerToken,
                    sourceActor,
                    applicationId,
                    invocationId,
                });
                if (!effect) throw new Error("Unable to create Oljinex invocation Effect.");
                created.push({ actor: target.actor, effectId: effect.id });
            }
        } catch (error) {
            await Promise.all(created.map(({ actor, effectId }) => actor.deleteEmbeddedDocuments("Item", [effectId])));
            throw error;
        }
        return { ok: true, invocationId, targetCount: created.length };
    } catch (error) {
        console.error("Oleg's QoL | Oljinex invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "oljinex-invocation-failed" };
    } finally {
        pendingOljinexInvocations.delete(lockKey);
    }
}

function hasLinkedYudiciPassiveEffect({ bearerActor, sourceActor, shield, applicationId, placement }) {
    return [...(bearerActor?.items ?? [])].some((item) => {
        const flags = placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return item?.type === "effect" && flags?.applicationId === applicationId &&
            flags.contentId === YUDICI_CONTENT_ID && flags.sourceActorUuid === sourceActor?.uuid &&
            flags.bearerActorUuid === bearerActor?.uuid && flags.itemId === shield?.id;
    });
}

function getYudiciAlliedCreatureTokens(bearerToken) {
    const bearerActor = bearerToken?.actor;
    const scene = bearerToken?.document?.parent ?? null;
    if (bearerActor?.documentName !== "Actor" || scene?.documentName !== "Scene" || canvas.scene?.id !== scene.id) return [];
    return (canvas.tokens?.placeables ?? []).filter((token) =>
        token !== bearerToken && token?.document?.parent?.id === scene.id && token.actor?.isOfType?.("creature") &&
        token.actor.uuid !== bearerActor.uuid && token.actor.isAllyOf?.(bearerActor) &&
        typeof bearerToken.distanceTo === "function" && bearerToken.distanceTo(token) <= 10
    );
}

function getYudiciShieldRepairAmount(runeLevel) {
    return 40 + 10 * Math.floor(Math.max(0, Number(runeLevel) || 0) / 3);
}

async function repairYudiciShield(shield, runeLevel) {
    if (shield?.documentName !== "Item" || shield.type !== "shield") throw new Error("Yudici shield is unavailable.");
    if (shield.isDestroyed) return { state: "destroyed", restored: 0 };
    const current = Number(shield.system?.hp?.value);
    const maximum = Number(shield.system?.hp?.max);
    if (!Number.isFinite(current) || !Number.isFinite(maximum) || maximum < 0) throw new Error("Yudici shield HP is invalid.");
    const restored = Math.max(0, Math.min(getYudiciShieldRepairAmount(runeLevel), maximum - current));
    if (restored === 0) return { state: "full", restored: 0 };
    await shield.update({ "system.hp.value": current + restored });
    return { state: "repaired", restored };
}

async function createYudiciInvocationEffect({ targetActor, targetToken, bearerActor, bearerToken, sourceActor, applicationId, invocationId }) {
    const [effect] = await targetActor.createEmbeddedDocuments("Item", [{
        name: localizeModule("Runesmith.yudiciInvocationEffectName"),
        type: "effect",
        img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: { value: localizeModule("Runesmith.yudiciInvocationEffectDescription"), gm: "" },
            rules: [{ key: "FlatModifier", selector: ["attack-roll"], slug: "yudici-invocation-attack", type: "status", value: 1 }, {
                key: "FlatModifier", selector: ["skill-check"], slug: "yudici-invocation-skill", type: "status", value: 1,
            }],
            slug: "yudici-invocation",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            // The recipient owns the one-round Effect, so it remains after
            // leaving the snapshot area and expires on that recipient's turn.
            context: { origin: { actor: targetActor.uuid, token: targetToken.document.uuid, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [YUDICI_INVOCATION_FLAG]: {
            invocationId,
            applicationId,
            contentId: YUDICI_CONTENT_ID,
            sourceActorUuid: sourceActor.uuid,
            bearerActorUuid: bearerActor.uuid,
            bearerTokenUuid: bearerToken.document.uuid,
            targetTokenUuid: targetToken.document.uuid,
        } } },
    }]);
    return effect ?? null;
}

async function consumeYudiciApplication({ sourceActor, bearerActor, applicationId, placement, applications }) {
    if (placement === "etched") {
        const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
        return Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
            .some((entry) => entry?.applicationId === applicationId));
    }
    const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = {
        ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
        traced: applications.filter((entry) => entry?.applicationId !== applicationId),
    };
    await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
        olegsQolRunesmithInvocation: "yudici", olegsQolOperationId: foundry.utils.randomID(),
    });
    return Boolean((await removeTracedRunePlaceholderAuthority({
        sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId,
    }))?.ok);
}

async function createYudiciInvocationMessage({ sourceActor, record, placement, applicationId, shield, repair }) {
    const resultKey = repair.state === "repaired"
        ? "Runesmith.yudiciShieldRepaired"
        : repair.state === "full"
            ? "Runesmith.yudiciShieldFull"
            : "Runesmith.yudiciShieldDestroyed";
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2><p>${escapeHtml(localizeModule(resultKey, { shieldName: shield.name, restored: repair.restored }))}</p></article>`,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

async function invokeYudiciAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, bearerTokenUuid }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== YUDICI_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId, bearerTokenUuid].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-yudici-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingYudiciInvocations.has(lockKey)) return { ok: false, code: "yudici-invocation-busy" };
    pendingYudiciInvocations.add(lockKey);
    const created = [];
    let invocationMessage = null;
    try {
        const [sourceActor, bearerTokenDocument] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(bearerTokenUuid)]);
        if (!getRunesmithPrimaryClass(sourceActor) || bearerTokenDocument?.documentName !== "Token") return { ok: false, code: "invalid-yudici-invocation" };
        await runeRegistry.initialize();
        const record = runeRegistry.get(YUDICI_CONTENT_ID);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications)
            ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === YUDICI_CONTENT_ID)
            : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        if (!record || record.kind !== "rune" || record.uuid !== runeUuid || !application || !normalized || application.targetKind !== "item" ||
            typeof application.targetUuid !== "string" || typeof application.bearerActorUuid !== "string") return { ok: false, code: "yudici-application-unavailable" };
        const [shield, bearerActor] = await Promise.all([fromUuid(application.targetUuid), fromUuid(application.bearerActorUuid)]);
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.document?.uuid === bearerTokenDocument.uuid) ?? null;
        if (shield?.documentName !== "Item" || shield.type !== "shield" || shield.actor?.uuid !== bearerActor?.uuid ||
            bearerActor?.documentName !== "Actor" || bearerToken?.actor?.uuid !== bearerActor.uuid ||
            bearerToken.document.parent?.id !== bearerTokenDocument.parent?.id ||
            !hasLinkedYudiciPassiveEffect({ bearerActor, sourceActor, shield, applicationId, placement })) {
            return { ok: false, code: "yudici-application-unavailable" };
        }

        const repair = await repairYudiciShield(shield, record.level);
        const invocationId = foundry.utils.randomID();
        const recipients = [...new Map(getYudiciAlliedCreatureTokens(bearerToken)
            .map((token) => [token.actor.uuid, { actor: token.actor, token }])).values()];
        for (const recipient of recipients) {
            const effect = await createYudiciInvocationEffect({
                targetActor: recipient.actor, targetToken: recipient.token, bearerActor, bearerToken, sourceActor, applicationId, invocationId,
            });
            if (!effect) throw new Error("Unable to create Yudici invocation Effect.");
            created.push({ actor: recipient.actor, effectId: effect.id });
        }
        invocationMessage = await createYudiciInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), placement, applicationId, shield, repair });
        if (!await consumeYudiciApplication({ sourceActor, bearerActor, applicationId, placement, applications })) {
            throw new Error("Yudici application removal failed.");
        }
        return { ok: true, invocationId, repair, recipientCount: recipients.length };
    } catch (error) {
        console.error("Oleg's QoL | Yudici invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        await Promise.all(created.map(({ actor, effectId }) => actor.deleteEmbeddedDocuments("Item", [effectId]).catch(() => null)));
        if (invocationMessage?.delete) await invocationMessage.delete().catch(() => null);
        return { ok: false, code: "yudici-invocation-failed" };
    } finally {
        pendingYudiciInvocations.delete(lockKey);
    }
}

async function createHoltrikInvocationEffect(bearerActor, sourceActor) {
    const existing = [...(bearerActor?.items ?? [])].filter((item) => item?.flags?.[MODULE_ID]?.holtrikInvocation?.sourceActorUuid === sourceActor?.uuid);
    if (existing.length) await bearerActor.deleteEmbeddedDocuments("Item", existing.map((item) => item.id));
    const [effect] = await bearerActor.createEmbeddedDocuments("Item", [{
        name: localizeModule("Runesmith.holtrikInvocationEffectName"), type: "effect", img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        // PF2e anchors an owned Effect's turn expiry to context.origin.actor.
        // The Effect belongs to the bearer, so its origin must be the bearer;
        // retain the Runesmith only in module flags for source identification.
        system: { description: { value: localizeModule("Runesmith.holtrikInvocationEffectDescription"), gm: "" }, rules: [{ key: "FlatModifier", selector: ["ac"], slug: "holtrik-invocation", type: "status", value: 1 }], slug: "holtrik-invocation", level: { value: 1 }, traits: { value: [], otherTags: [] }, duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false }, tokenIcon: { show: true }, unidentified: false, fromSpell: false, badge: null, context: { origin: { actor: bearerActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } } },
        flags: { [MODULE_ID]: { holtrikInvocation: { sourceActorUuid: sourceActor.uuid } } },
    }]);
    return Boolean(effect);
}

async function invokeHoltrikAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || contentId !== HOLTRIK_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-holtrik-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingHoltrikInvocations.has(lockKey)) return { ok: false, code: "holtrik-invocation-busy" };
    pendingHoltrikInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-holtrik-invocation" };
        await runeRegistry.initialize();
        const record = runeRegistry.getAll().find((entry) => entry.uuid === runeUuid && entry.contentId === HOLTRIK_CONTENT_ID && entry.kind === "rune") ?? null;
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications)
            ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === HOLTRIK_CONTENT_ID)
            : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        if (!record || !application || !normalized || application.targetKind !== "item" ||
            typeof application.targetUuid !== "string" || typeof application.bearerActorUuid !== "string") {
            return { ok: false, code: "holtrik-application-unavailable" };
        }
        const [shield, bearerActor] = await Promise.all([fromUuid(application.targetUuid), fromUuid(application.bearerActorUuid)]);
        if (shield?.documentName !== "Item" || shield.type !== "shield" || shield.actor?.uuid !== bearerActor?.uuid ||
            bearerActor?.documentName !== "Actor") return { ok: false, code: "holtrik-application-unavailable" };
        const linkedEffect = [...(bearerActor.items ?? [])].some((item) => placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId &&
                item.flags[MODULE_ID].passiveRuneEffect.contentId === HOLTRIK_CONTENT_ID &&
                item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid &&
                item.flags[MODULE_ID].passiveRuneEffect.bearerActorUuid === bearerActor.uuid &&
                item.flags[MODULE_ID].passiveRuneEffect.itemId === shield.id
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId &&
                item.flags[MODULE_ID].tracedRunePlaceholder.contentId === HOLTRIK_CONTENT_ID &&
                item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid &&
                item.flags[MODULE_ID].tracedRunePlaceholder.itemId === shield.id
        );
        if (!linkedEffect) return { ok: false, code: "holtrik-application-unavailable" };

        const heldShield = bearerActor.heldShield;
        const raiseAction = getHoltrikRaiseAction(bearerActor, heldShield);
        if (!raiseAction) return { ok: false, code: "holtrik-shield-cannot-raise" };
        await raiseAction.execute();
        if (!heldShield?.isRaised || bearerActor.attributes?.shield?.itemId !== heldShield.id || !bearerActor.attributes?.shield?.raised) {
            return { ok: false, code: "holtrik-shield-cannot-raise" };
        }
        if (!await createHoltrikInvocationEffect(bearerActor, sourceActor)) return { ok: false, code: "holtrik-invocation-effect-failed" };

        let effectRemoved = false;
        if (placement === "etched") {
            const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            effectRemoved = Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "holtrik", olegsQolOperationId: foundry.utils.randomID() });
            effectRemoved = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        return effectRemoved ? { ok: true } : { ok: false, code: "holtrik-effect-removal-failed" };
    } catch (error) {
        console.error("Oleg's QoL | Holtrik invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "holtrik-invocation-failed" };
    } finally {
        pendingHoltrikInvocations.delete(lockKey);
    }
}

async function invokeAtrylAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, requestingUserId, tiDamageType = null }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || contentId !== ATRYL_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-atryl-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingAtrylInvocations.has(lockKey)) return { ok: false, code: "atryl-invocation-busy" };
    pendingAtrylInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getAtrylInvocationData(sourceActor)) return { ok: false, code: "invalid-atryl-invocation" };
        await runeRegistry.initialize();
        const record = getAtrylRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === ATRYL_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        if (!record || !application || !normalized) return { ok: false, code: "atryl-application-unavailable" };

        const targetActor = typeof application.bearerActorUuid === "string" ? await fromUuid(application.bearerActorUuid) : null;
        const targetCanSave = Boolean(targetActor?.documentName === "Actor" && targetActor.getStatistic?.("fortitude")?.roll);
        const linkedEffect = [...(targetActor?.items ?? [])].some((item) => placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId &&
                item.flags[MODULE_ID].passiveRuneEffect.contentId === ATRYL_CONTENT_ID &&
                item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId &&
                item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid
        );
        if (!linkedEffect) return { ok: false, code: "atryl-application-unavailable" };
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor, tiDamageType });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "atryl-application-unavailable" };
        let effectRemoved = false;
        if (placement === "etched") {
            const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            effectRemoved = Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "atryl", olegsQolOperationId: foundry.utils.randomID() });
            effectRemoved = targetActor?.documentName !== "Actor"
                ? true
                : Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: targetActor.uuid, applicationId }))?.ok);
        }
        if (!effectRemoved) return { ok: false, code: "atryl-effect-removal-failed" };

        const invocationId = foundry.utils.randomID();
        await createAtrylInvocationMessage({
            sourceActor, record: getInvocationPresentationRecord(record, application),
            invocation: { invocationId, sourceActorUuid: sourceActor.uuid, targetActorUuid: targetCanSave ? targetActor.uuid : null, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, controllerUserId: requestingUserId, diacriticModifier },
            placement,
        });
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Atryl invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "atryl-invocation-failed" };
    } finally { pendingAtrylInvocations.delete(lockKey); }
}

function hasLinkedKojastriPassiveEffect({ bearerActor, sourceActor, applicationId, placement }) {
    return [...(bearerActor?.items ?? [])].some((item) => {
        const flags = placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return item?.type === "effect" && flags?.applicationId === applicationId &&
            flags.contentId === KOJASTRI_CONTENT_ID && flags.sourceActorUuid === sourceActor?.uuid &&
            flags.bearerActorUuid === bearerActor?.uuid;
    });
}

async function invokeOraloqAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== ORALOQ_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-oraloq-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingOraloqInvocations.has(lockKey)) return { ok: false, code: "oraloq-invocation-busy" };
    pendingOraloqInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getOraloqInvocationData(sourceActor)) {
            return { ok: false, code: "invalid-oraloq-invocation" };
        }
        await runeRegistry.initialize();
        const record = getOraloqRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === ORALOQ_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        const linkedEffect = [...(bearerActor?.items ?? [])].some((item) => {
            const flags = placement === "etched"
                ? item?.flags?.[MODULE_ID]?.passiveRuneEffect
                : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
            return item?.type === "effect" && flags?.applicationId === applicationId &&
                flags.contentId === ORALOQ_CONTENT_ID && flags.sourceActorUuid === sourceActor.uuid &&
                flags.bearerActorUuid === bearerActor?.uuid;
        });
        if (!record || !application || !normalized || application.targetKind !== "creature" ||
            application.targetUuid !== bearerActor?.uuid || bearerActor?.documentName !== "Actor" || !linkedEffect) {
            return { ok: false, code: "oraloq-application-unavailable" };
        }
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "oraloq-application-unavailable" };

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = {
                ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}),
                traced: applications.filter((entry) => entry?.applicationId !== applicationId),
            };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
                olegsQolRunesmithInvocation: "oraloq", olegsQolOperationId: foundry.utils.randomID(),
            });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({
                sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId,
            }))?.ok);
        }
        if (!removed) return { ok: false, code: "oraloq-effect-removal-failed" };
        await createOraloqInvocationEffect({ sourceActor, bearerActor, record, placement, applicationId, diacriticModifier });
        await createOraloqInvocationMessage({ sourceActor, bearerActor, record: getInvocationPresentationRecord(record, application), placement, applicationId, diacriticModifier });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Oraloq invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "oraloq-invocation-failed" };
    } finally {
        pendingOraloqInvocations.delete(lockKey);
    }
}

async function invokeKojastriAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, tiDamageType = null }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== KOJASTRI_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-kojastri-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingKojastriInvocations.has(lockKey)) return { ok: false, code: "kojastri-invocation-busy" };
    pendingKojastriInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-kojastri-invocation" };
        await runeRegistry.initialize();
        const record = getKojastriRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === KOJASTRI_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid
        );
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        const armor = application?.targetKind === "item" ? await fromUuid(application.targetUuid ?? "") : null;
        const energyType = getKojastriEnergyType(application);
        const data = getKojastriInvocationData(sourceActor, energyType);
        if (!record || !application || !normalized || !data || bearerActor?.documentName !== "Actor" ||
            armor?.documentName !== "Item" || armor.type !== "armor" || armor.actor?.uuid !== bearerActor.uuid ||
            !hasLinkedKojastriPassiveEffect({ bearerActor, sourceActor, applicationId, placement })) {
            return { ok: false, code: "kojastri-application-unavailable" };
        }
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({
            application, baseRune: record, applications, sourceActor, tiDamageType,
        });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "kojastri-application-unavailable" };
        const invocationEnergyType = diacriticModifier?.damageType ?? energyType;

        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "kojastri", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) return { ok: false, code: "kojastri-effect-removal-failed" };
        await createKojastriInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), energyType: invocationEnergyType, placement, applicationId, diacriticModifier });
        return { ok: true };
    } catch (error) {
        console.error("Oleg's QoL | Kojastri invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "kojastri-invocation-failed" };
    } finally { pendingKojastriInvocations.delete(lockKey); }
}

async function applyAtrylDazzled({ targetActor, sourceActor, invocationId }) {
    if (targetActor?.documentName !== "Actor" || !invocationId) return false;
    if ([...(targetActor.items ?? [])].some((item) => item?.flags?.[MODULE_ID]?.atrylDazzled?.invocationId === invocationId)) return true;
    const template = await findPf2eSystemItem({ cacheKey: "condition-dazzled", preferredCollections: ["pf2e.conditionitems"], names: ["Dazzled"], slugs: ["dazzled"], types: ["condition"] });
    if (!template?.uuid) return false;
    const [effect] = await targetActor.createEmbeddedDocuments("Item", [{
        name: localizeModule("Runesmith.atrylDazzledName"), type: "effect", img: template.img,
        system: {
            description: { value: localizeModule("Runesmith.atrylDazzledDescription"), gm: "" },
            rules: [{ key: "GrantItem", uuid: template.uuid, flag: "atrylDazzled", allowDuplicate: true, onDeleteActions: { grantee: "cascade", granter: "cascade" } }],
            slug: "atryl-temporary-dazzled", level: { value: 1 }, traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false }, tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null, context: { origin: { actor: sourceActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        }, flags: { [MODULE_ID]: { atrylDazzled: { invocationId, sourceActorUuid: sourceActor.uuid } } },
    }]);
    return Boolean(effect);
}

async function clearAtrylDazzledAfterCombat(combat) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    const actors = new Map([...(game.actors ?? [])].map((actor) => [actor.uuid, actor]));
    for (const combatant of combat?.combatants ?? []) {
        if (combatant?.actor?.uuid) actors.set(combatant.actor.uuid, combatant.actor);
    }
    for (const actor of actors.values()) {
        const effectIds = [...(actor.items ?? [])]
            .filter((item) => item?.type === "effect" && item?.flags?.[MODULE_ID]?.atrylDazzled?.invocationId)
            .map((item) => item.id);
        if (effectIds.length) await actor.deleteEmbeddedDocuments("Item", effectIds);
    }
}

async function clearCamonicaStupefiedAfterCombat(combat) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    const actors = new Map([...(game.actors ?? [])].map((actor) => [actor.uuid, actor]));
    for (const combatant of combat?.combatants ?? []) {
        if (combatant?.actor?.uuid) actors.set(combatant.actor.uuid, combatant.actor);
    }
    for (const actor of actors.values()) {
        const effectIds = [...(actor.items ?? [])]
            .filter((item) => item?.type === "effect" && item?.flags?.[MODULE_ID]?.camonicaStupefied?.invocationId)
            .map((item) => item.id);
        if (effectIds.length) await actor.deleteEmbeddedDocuments("Item", effectIds);
    }
}

async function resolveAtrylInvocationSaveAuthority({ invocationId, saveMessageId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || ![invocationId, saveMessageId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-atryl-save-result" };
    const message = game.messages?.get(saveMessageId) ?? null;
    const invocationMessage = game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[ATRYL_INVOCATION_FLAG]?.invocationId === invocationId) ?? null;
    const invocation = invocationMessage?.flags?.[MODULE_ID]?.[ATRYL_INVOCATION_FLAG];
    const context = message?.flags?.pf2e?.context ?? null;
    const isFortitude = collectEsvadirStructuredStrings(context).some((value) => value === "fortitude" || value.endsWith(":fortitude"));
    if (!invocation || invocation.processed || invocation.contentId !== ATRYL_CONTENT_ID || !["etched", "traced"].includes(invocation.placement) ||
        typeof invocation.sourceActorUuid !== "string" || typeof invocation.targetActorUuid !== "string") return { ok: false, code: "invalid-atryl-save-result" };
    const sourceActor = await fromUuid(invocation?.sourceActorUuid);
    const targetActor = await fromUuid(invocation?.targetActorUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !getAtrylInvocationData(sourceActor) || !targetActor?.getStatistic?.("fortitude")?.roll || getAtrylInvocationIdFromSave(message) !== invocationId || context?.type !== "saving-throw" || !isFortitude || getMessageSpeakerActor(message)?.uuid !== invocation.targetActorUuid) return { ok: false, code: "invalid-atryl-save-result" };
    const outcome = degreeOfSuccessStringFromRoll(message?.rolls?.[0]);
    if (!outcome) return { ok: false, code: "invalid-atryl-save-result" };
    if (outcome === "criticalFailure" && !await applyAtrylDazzled({ targetActor, sourceActor, invocationId })) return { ok: false, code: "atryl-dazzled-failed" };
    await invocationMessage.update({
        [`flags.${MODULE_ID}.${ATRYL_INVOCATION_FLAG}.processed`]: true,
        [`flags.${MODULE_ID}.${ATRYL_INVOCATION_FLAG}.outcome`]: outcome,
    });
    return { ok: true, outcome };
}

function isLyskelRegionExpired(region, combat = null) {
    const lifecycle = region?.flags?.[MODULE_ID]?.[LYSKEL_REGION_FLAG] ?? null;
    if (!lifecycle) return false;
    if (Number.isFinite(lifecycle.expiresAtWorldTime) && game.time?.worldTime >= lifecycle.expiresAtWorldTime) return true;
    if (!combat || lifecycle.combatId !== combat.id || !Number.isInteger(lifecycle.expiresRound)) return false;
    return combat.round > lifecycle.expiresRound || (combat.round === lifecycle.expiresRound &&
        Number.isInteger(lifecycle.expiresTurn) && combat.turn >= lifecycle.expiresTurn);
}

async function cleanupExpiredLyskelRegions(combat = null) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    for (const scene of game.scenes ?? []) {
        const regionIds = [...(scene.regions ?? [])].filter((region) => isLyskelRegionExpired(region, combat)).map((region) => region.id);
        if (regionIds.length) await scene.deleteEmbeddedDocuments("Region", regionIds);
    }
}

async function createLyskelSnowRegion({ bearerToken, sourceActor, invocationId }) {
    const scene = bearerToken?.parent ?? null;
    const gridSize = Number(scene?.grid?.size);
    const combat = game.combats?.active ?? null;
    if (bearerToken?.documentName !== "Token" || scene?.documentName !== "Scene" || !Number.isFinite(gridSize) || gridSize <= 0) return null;
    const expiresRound = combat?.started && combat.active !== false ? Number(combat.round) + 1 : null;
    const expiresTurn = combat?.started && combat.active !== false ? Number(combat.turn) : null;
    const [region] = await scene.createEmbeddedDocuments("Region", [{
        name: localizeModule("Runesmith.lyskelSnowRegion"),
        color: "#ebebeb",
        elevation: { bottom: 0, top: 20, topInclusive: false },
        restriction: { enabled: false, type: "move", priority: 0 },
        attachment: { token: null },
        visibility: 2,
        highlightMode: "coverage",
        displayMeasurements: true,
        hidden: false,
        locked: false,
        shapes: [{
            type: "emanation",
            base: { type: "token", x: bearerToken.x, y: bearerToken.y, width: bearerToken.width, height: bearerToken.height, shape: 4, hole: false },
            radius: gridSize,
            hole: false,
            gridBased: true,
        }],
        behaviors: [{
            name: localizeModule("Runesmith.lyskelSnowRegion"),
            type: "modifyMovementCost",
            system: { difficulties: { walk: 2, fly: 1, swim: 1, burrow: 1, deploy: 1, travel: 1 } },
            disabled: false,
        }],
        flags: { [MODULE_ID]: { [LYSKEL_REGION_FLAG]: {
            invocationId,
            sourceActorUuid: sourceActor.uuid,
            combatId: combat?.started && combat.active !== false ? combat.id : null,
            expiresRound,
            expiresTurn,
            expiresAtWorldTime: Number(game.time?.worldTime ?? 0) + 6,
        } } },
    }]);
    if (region) setTimeout(() => { void cleanupExpiredLyskelRegions(); }, 6000);
    return region ?? null;
}

async function invokeLyskelAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, bearerTokenUuid, requestingUserId, tiDamageType = null }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || contentId !== LYSKEL_CONTENT_ID ||
        !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId, bearerTokenUuid].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-lyskel-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingLyskelInvocations.has(lockKey)) return { ok: false, code: "lyskel-invocation-busy" };
    pendingLyskelInvocations.add(lockKey);
    try {
        const [sourceActor, bearerToken] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(bearerTokenUuid)]);
        if (!getRunesmithPrimaryClass(sourceActor) || !getLyskelInvocationData(sourceActor) || bearerToken?.documentName !== "Token") return { ok: false, code: "invalid-lyskel-invocation" };
        await runeRegistry.initialize();
        const record = getLyskelRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === LYSKEL_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) => entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        const targetActor = typeof application?.bearerActorUuid === "string" ? await fromUuid(application.bearerActorUuid) : null;
        if (!record || !application || !normalized || targetActor?.documentName !== "Actor" || bearerToken.actor?.uuid !== targetActor.uuid) return { ok: false, code: "lyskel-application-unavailable" };
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor, tiDamageType });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "lyskel-application-unavailable" };
        const linkedEffect = [...(targetActor.items ?? [])].some((item) => placement === "etched"
            ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId && item.flags[MODULE_ID].passiveRuneEffect.contentId === LYSKEL_CONTENT_ID && item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid
            : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId && item.flags[MODULE_ID].tracedRunePlaceholder.contentId === LYSKEL_CONTENT_ID && item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid
        );
        if (!linkedEffect) return { ok: false, code: "lyskel-application-unavailable" };
        const invocationId = foundry.utils.randomID();
        const region = await createLyskelSnowRegion({ bearerToken, sourceActor, invocationId });
        if (!region) return { ok: false, code: "lyskel-region-unavailable" };
        let effectRemoved = false;
        if (placement === "etched") {
            const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            effectRemoved = Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "lyskel", olegsQolOperationId: foundry.utils.randomID() });
            effectRemoved = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: targetActor.uuid, applicationId }))?.ok);
        }
        if (!effectRemoved) {
            await region.parent.deleteEmbeddedDocuments("Region", [region.id]);
            return { ok: false, code: "lyskel-effect-removal-failed" };
        }
        await createLyskelInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), invocation: { invocationId, sourceActorUuid: sourceActor.uuid, targetActorUuid: targetActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, controllerUserId: requestingUserId, regionUuid: region.uuid, diacriticModifier }, placement });
        return { ok: true, invocationId, regionUuid: region.uuid };
    } catch (error) {
        console.error("Oleg's QoL | Lyskel invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "lyskel-invocation-failed" };
    } finally { pendingLyskelInvocations.delete(lockKey); }
}

async function resolveLyskelInvocationSaveAuthority({ invocationId, saveMessageId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || ![invocationId, saveMessageId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-lyskel-save-result" };
    const message = game.messages?.get(saveMessageId) ?? null;
    const invocationMessage = game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[LYSKEL_INVOCATION_FLAG]?.invocationId === invocationId) ?? null;
    const invocation = invocationMessage?.flags?.[MODULE_ID]?.[LYSKEL_INVOCATION_FLAG];
    const context = message?.flags?.pf2e?.context ?? null;
    const isFortitude = collectEsvadirStructuredStrings(context).some((value) => value === "fortitude" || value.endsWith(":fortitude"));
    const sourceActor = await fromUuid(invocation?.sourceActorUuid ?? "");
    const targetActor = await fromUuid(invocation?.targetActorUuid ?? "");
    const outcome = degreeOfSuccessStringFromRoll(message?.rolls?.[0]);
    if (!invocation || invocation.processed || invocation.contentId !== LYSKEL_CONTENT_ID || !["etched", "traced"].includes(invocation.placement) || !getRunesmithPrimaryClass(sourceActor) || !getLyskelInvocationData(sourceActor) || !targetActor?.getStatistic?.("fortitude")?.roll || getLyskelInvocationIdFromSave(message) !== invocationId || context?.type !== "saving-throw" || !isFortitude || getMessageSpeakerActor(message)?.uuid !== targetActor.uuid || !outcome) return { ok: false, code: "invalid-lyskel-save-result" };
    await invocationMessage.update({ [`flags.${MODULE_ID}.${LYSKEL_INVOCATION_FLAG}.processed`]: true, [`flags.${MODULE_ID}.${LYSKEL_INVOCATION_FLAG}.outcome`]: outcome });
    return { ok: true, outcome };
}

function rehgogDebug(event, details = {}) {
    console.info(`${REHGOG_DEBUG_PREFIX} ${event}`, {
        userId: game.user?.id ?? null,
        isActiveGM: game.user?.isGM && game.users?.activeGM === game.user,
        ...details,
    });
}

function getNextStrikeEffectData(effect) {
    return effect?.flags?.[MODULE_ID]?.[NEXT_STRIKE_EFFECT_FLAG] ?? null;
}

function getNextStrikeEffects(actor) {
    return [...(actor?.items ?? [])].filter((item) => item?.type === "effect" &&
        typeof getNextStrikeEffectData(item)?.invocationId === "string");
}

function getCombatSourceTurn(sourceActor) {
    const combat = game.combat;
    const sourceCombatant = combat?.started && combat.active !== false
        ? [...(combat.combatants ?? [])].find((combatant) => combatant?.actor?.uuid === sourceActor?.uuid) ?? null
        : null;
    return sourceCombatant ? {
        combatId: combat.id,
        sourceCombatantId: sourceCombatant.id,
        createdRound: Number(combat.round),
        createdTurn: Number(combat.turn),
    } : null;
}

function nextStrikeEffectSource({ sourceActor, bearerActor, invocationId, feature, strikeItemId = null, name, img, description }) {
    // The effect belongs to its bearer: a traced rune on another creature must
    // expire at the end of that creature's next turn, never at the source's.
    const lifecycle = getCombatSourceTurn(bearerActor);
    const rehgogRules = [{ key: "DamageDice", selector: "strike-damage", diceNumber: 1, predicate: ["item:category:unarmed"] }];
    return {
        name,
        type: "effect",
        img,
        system: {
            description: { value: description, gm: "" },
            rules: feature === REHGOG_CONTENT_ID ? rehgogRules : [],
            slug: `effect-${feature.replaceAll(".", "-")}-invocation`,
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: feature === MARSSYL_CONTENT_ID
                ? { value: 1, unit: "rounds", expiry: "turn-end", sustained: false }
                : { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: true }, unidentified: false, fromSpell: false, badge: null,
            context: { origin: { actor: feature === MARSSYL_CONTENT_ID ? bearerActor.uuid : sourceActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [NEXT_STRIKE_EFFECT_FLAG]: {
            feature, invocationId, sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid,
            ...(typeof strikeItemId === "string" ? { strikeItemId } : {}),
            state: "ready", lifecycle,
        } } },
    };
}

function getStrikeItemFromAttackContext(actor, context, message = null) {
    const identifier = String(context?.identifier ?? "");
    const itemId = identifier.split(".", 1)[0];
    const messageStrike = message?._attack ?? null;
    const matchingStrike = messageStrike?.item?.id === itemId
        ? messageStrike
        : [...(actor?.system?.actions ?? [])].find((strike) => strike?.item?.id === itemId) ?? null;
    const item = actor?.items?.get?.(itemId) ?? matchingStrike?.item ?? null;
    return item?.type === "weapon" ? item : null;
}

function isUnarmedStrikeItem(item) {
    const traits = item?.traits ?? item?.system?.traits?.value ?? [];
    return item?.category === "unarmed" || traits?.has?.("unarmed") || traits?.includes?.("unarmed");
}

async function getMarssylApplicationStrikeItem(application, bearerActor) {
    if (!application || bearerActor?.documentName !== "Actor" || !["item", "strike"].includes(application.targetKind)) return null;
    // PF2e's generic unarmed Strike is a prepared virtual Item: it has an
    // Actor.Item UUID and a stable action/item ID, but is not embedded in
    // Actor.items and therefore cannot be resolved with fromUuid().
    const item = application.targetKind === "strike"
        ? [...(bearerActor.system?.actions ?? [])].find((strike) =>
            strike?.item?.uuid === application.targetUuid && strike?.item?.uuid === application.strikeId)?.item ?? null
        : await fromUuid(application.targetUuid ?? "");
    if (item?.documentName !== "Item" || item.type !== "weapon" ||
        (application.targetKind === "item" && item.actor?.uuid !== bearerActor.uuid)) return null;
    if (!matchesEtchDamageRequirement(getEtchTargetProfile(MARSSYL_CONTENT_ID), item)) return null;
    return item;
}

async function invokeMarssylAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== MARSSYL_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-marssyl-invocation" };
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingMarssylInvocations.has(lockKey)) return { ok: false, code: "marssyl-invocation-busy" };
    pendingMarssylInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-marssyl-invocation" };
        await runeRegistry.initialize();
        const record = getMarssylRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === MARSSYL_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) => entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        const strikeItem = await getMarssylApplicationStrikeItem(application, bearerActor);
        const passiveEffect = [...(bearerActor?.items ?? [])].find((item) => {
            const flags = placement === "etched" ? item?.flags?.[MODULE_ID]?.passiveRuneEffect : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
            return flags?.applicationId === applicationId && flags?.contentId === MARSSYL_CONTENT_ID && flags?.sourceActorUuid === sourceActor.uuid && flags?.bearerActorUuid === bearerActor.uuid;
        });
        if (!record || !application || !normalized || !strikeItem || !passiveEffect) return { ok: false, code: "marssyl-application-unavailable" };
        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "marssyl", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) return { ok: false, code: "marssyl-effect-removal-failed" };
        const invocationId = foundry.utils.randomID();
        const [effect] = await bearerActor.createEmbeddedDocuments("Item", [nextStrikeEffectSource({
            sourceActor, bearerActor, invocationId, feature: MARSSYL_CONTENT_ID, strikeItemId: strikeItem.id,
            name: localizeModule("Runesmith.marssylInvocationEffectName"), img: record.img,
            description: localizeModule("Runesmith.marssylInvocationEffectDescription"),
        })]);
        if (!effect) return { ok: false, code: "marssyl-effect-create-failed" };
        await effect.update({ [`flags.${MODULE_ID}.${NEXT_STRIKE_EFFECT_FLAG}.effectId`]: effect.id });
        await createMarssylInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), invocation: { invocationId, sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid, strikeItemId: strikeItem.id, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, controllerUserId: requestingUserId }, placement });
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Marssyl invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "marssyl-invocation-failed" };
    } finally { pendingMarssylInvocations.delete(lockKey); }
}

async function getAttackTargetActor(message, context) {
    const candidates = [
        message?.target?.actor, message?.target?.token?.actor,
        context?.target?.actor, context?.target?.token?.actor,
        message?.flags?.pf2e?.target?.actor,
    ];
    for (const candidate of candidates) {
        if (candidate?.documentName === "Actor") return candidate;
        if (typeof candidate?.uuid === "string") {
            const resolved = await fromUuid(candidate.uuid);
            if (resolved?.documentName === "Actor") return resolved;
            if (resolved?.actor?.documentName === "Actor") return resolved.actor;
        }
        if (typeof candidate === "string") {
            const resolved = await fromUuid(candidate);
            if (resolved?.documentName === "Actor") return resolved;
            if (resolved?.actor?.documentName === "Actor") return resolved.actor;
        }
    }
    return null;
}

async function invokeRehgogAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        contentId !== REHGOG_CONTENT_ID || !["etched", "traced"].includes(placement) ||
        ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) {
        return { ok: false, code: "invalid-rehgog-invocation" };
    }
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingRehgogInvocations.has(lockKey)) return { ok: false, code: "rehgog-invocation-busy" };
    pendingRehgogInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor)) return { ok: false, code: "invalid-rehgog-invocation" };
        await runeRegistry.initialize();
        const record = getRehgogRecord(runeUuid);
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) =>
            entry?.applicationId === applicationId && entry?.contentId === REHGOG_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) =>
            entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        const bearerActor = await fromUuid(application?.bearerActorUuid ?? "");
        if (!record || !application || !normalized || bearerActor?.documentName !== "Actor") {
            return { ok: false, code: "rehgog-application-unavailable" };
        }
        let removed = false;
        if (placement === "etched") {
            const result = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            removed = Boolean(result?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? [])
                .some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "rehgog", olegsQolOperationId: foundry.utils.randomID() });
            removed = Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: bearerActor.uuid, applicationId }))?.ok);
        }
        if (!removed) return { ok: false, code: "rehgog-effect-removal-failed" };
        const invocationId = foundry.utils.randomID();
        const effectSource = nextStrikeEffectSource({
            sourceActor, bearerActor, invocationId, feature: REHGOG_CONTENT_ID,
            name: localizeModule("Runesmith.rehgogInvocationEffectName"), img: record.img,
            description: localizeModule("Runesmith.rehgogInvocationEffectDescription"),
        });
        rehgogDebug("invocation-effect-source", { authority: "active-gm-direct", invocationId, bearerActorUuid: bearerActor.uuid, source: foundry.utils.deepClone(effectSource), sourceJson: JSON.stringify(effectSource) });
        const [effect] = await bearerActor.createEmbeddedDocuments("Item", [effectSource]);
        if (!effect) return { ok: false, code: "rehgog-effect-create-failed" };
        await effect.update({ [`flags.${MODULE_ID}.${NEXT_STRIKE_EFFECT_FLAG}.effectId`]: effect.id });
        rehgogDebug("invocation-effect-created", { authority: "active-gm-direct", invocationId, bearerActorUuid: bearerActor.uuid, effectId: effect.id });
        await createRehgogInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), invocation: {
            invocationId, sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid,
            runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, controllerUserId: requestingUserId,
        }, placement });
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Rehgog invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "rehgog-invocation-failed" };
    } finally { pendingRehgogInvocations.delete(lockKey); }
}

function getRehgogDamageReservation(message) {
    return message?.flags?.[MODULE_ID]?.[REHGOG_DAMAGE_RESERVATION_FLAG] ?? null;
}

function getMarssylDamageReservation(message) {
    return message?.flags?.[MODULE_ID]?.[MARSSYL_DAMAGE_RESERVATION_FLAG] ?? null;
}

function getDamageReservationFlag(feature) {
    return feature === MARSSYL_CONTENT_ID ? MARSSYL_DAMAGE_RESERVATION_FLAG : REHGOG_DAMAGE_RESERVATION_FLAG;
}

function getDamageReservation(message, feature) {
    return feature === MARSSYL_CONTENT_ID
        ? getMarssylDamageReservation(message)
        : getRehgogDamageReservation(message);
}

function getDamageReservationByInvocation(message, invocationId) {
    return [REHGOG_CONTENT_ID, MARSSYL_CONTENT_ID]
        .map((feature) => getDamageReservation(message, feature))
        .find((reservation) => reservation?.invocationId === invocationId) ?? null;
}

function getTemporaryDamageData(effect) {
    return effect?.flags?.[MODULE_ID]?.runesmithTemporaryDamage ??
        effect?.flags?.[MODULE_ID]?.rehgogTemporaryDamage ?? null;
}

function isRehgogDamageReservationExpired(reservation) {
    const lifecycle = reservation?.lifecycle;
    if (!lifecycle?.combatId || !lifecycle?.sourceCombatantId) return false;
    const combat = game.combats?.get(lifecycle.combatId) ?? null;
    if (!combat?.started || combat.active === false) return true;
    return combat.combatant?.id === lifecycle.sourceCombatantId &&
        (Number(combat.round) !== lifecycle.createdRound || Number(combat.turn) !== lifecycle.createdTurn);
}

function runeDamageContributionEffectSource({ reservation, img }) {
    const predicate = reservation.feature === MARSSYL_CONTENT_ID
        ? [`item:id:${reservation.strikeItemId}`]
        : ["item:category:unarmed", `item:id:${reservation.strikeItemId}`];
    return {
        name: reservation.feature === MARSSYL_CONTENT_ID ? "Marssyl Invocation Damage" : "Rehgog Invocation Damage",
        type: "effect",
        img,
        system: {
            description: { value: "", gm: "" },
            rules: [{ key: "DamageDice", selector: "strike-damage", diceNumber: 1, predicate }],
            slug: `effect-${reservation.feature === MARSSYL_CONTENT_ID ? "marssyl" : "rehgog"}-invocation-damage`,
            level: { value: 1 }, traits: { value: [], otherTags: [] },
            duration: { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null,
            context: null,
        },
        flags: { [MODULE_ID]: { runesmithTemporaryDamage: {
            invocationId: reservation.invocationId, attackMessageId: reservation.attackMessageId,
            feature: reservation.feature,
        } } },
    };
}

async function claimNextStrikeEffectAttemptAuthority({ messageId, bearerActorUuid, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        ![messageId, bearerActorUuid, requestingUserId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-next-strike-attempt" };
    const message = game.messages?.get(messageId) ?? null;
    const context = message?.flags?.pf2e?.context ?? null;
    const requester = game.users?.get(requestingUserId) ?? null;
    const bearerActor = await fromUuid(bearerActorUuid);
    const origin = context?.origin ?? context?.self ?? null;
    const validation = {
        isRoll: Boolean(message?.isRoll), messageAuthorMatches: message?.author?.id === requestingUserId,
        requesterFound: Boolean(requester), bearerOwner: Boolean(bearerActor?.testUserPermission?.(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER)),
        originMatches: origin?.actor === bearerActorUuid, type: context?.type ?? null, action: context?.action ?? null,
    };
    rehgogDebug("attack-authority-validation", { authority: "socketlib-active-gm", messageId, bearerActorUuid, requestingUserId, validation });
    if (!validation.isRoll || !validation.messageAuthorMatches || !validation.requesterFound || !validation.bearerOwner ||
        !validation.originMatches || validation.type !== "attack-roll" || validation.action !== "strike") {
        rehgogDebug("attack-authority-rejected", { authority: "socketlib-active-gm", messageId, bearerActorUuid, validation });
        return { ok: false, code: "invalid-next-strike-attempt" };
    }
    const strikeItem = getStrikeItemFromAttackContext(bearerActor, context, message);
    rehgogDebug("attack-chat", { authority: "socketlib-active-gm", messageId, bearerActorUuid, identifier: context?.identifier ?? null, strikeItemId: strikeItem?.id ?? null, unarmed: Boolean(strikeItem), outcome: context?.outcome ?? null });
    if (!strikeItem) return { ok: true, ignored: true };
    const outcome = normalizeDegreeOfSuccess(context?.outcome);
    const effects = getNextStrikeEffects(bearerActor).filter((effect) => {
        const data = getNextStrikeEffectData(effect);
        if (data?.state !== "ready" || data?.bearerActorUuid !== bearerActorUuid) return false;
        if (data.feature === REHGOG_CONTENT_ID) return isUnarmedStrikeItem(strikeItem);
        if (data.feature === MARSSYL_CONTENT_ID) return data.strikeItemId === strikeItem.id;
        return false;
    });
    rehgogDebug("matching-invocation-effects", { authority: "socketlib-active-gm", messageId, bearerActorUuid, found: effects.map((effect) => ({ effectId: effect.id, invocationId: getNextStrikeEffectData(effect)?.invocationId, state: getNextStrikeEffectData(effect)?.state })) });
    for (const effect of effects) {
        const data = getNextStrikeEffectData(effect);
        const claimKey = data.invocationId;
        if (pendingNextStrikeEffectClaims.has(claimKey)) continue;
        pendingNextStrikeEffectClaims.add(claimKey);
        try {
            if (["success", "criticalSuccess"].includes(outcome)) {
                const targetActor = data.feature === MARSSYL_CONTENT_ID ? await getAttackTargetActor(message, context) : null;
                const reservation = {
                    invocationId: claimKey,
                    bearerActorUuid,
                    sourceActorUuid: data.sourceActorUuid,
                    attackMessageId: messageId,
                    attackRollId: messageId,
                    strikeItemId: strikeItem.id,
                    feature: data.feature,
                    ...(targetActor?.uuid ? { targetActorUuid: targetActor.uuid } : {}),
                    outcome,
                    lifecycle: data.lifecycle ?? null,
                    effectId: effect.id,
                    consumed: false,
                    state: "ready",
                };
                const reservationFlag = data.feature === MARSSYL_CONTENT_ID
                    ? MARSSYL_DAMAGE_RESERVATION_FLAG
                    : REHGOG_DAMAGE_RESERVATION_FLAG;
                await message.update({ [`flags.${MODULE_ID}.${reservationFlag}`]: reservation });
                rehgogDebug("reservation-written", { authority: "socketlib-active-gm", messageId, reservation: foundry.utils.deepClone(reservation) });
                rehgogDebug("invocation-effect-delete-attempt", { authority: "socketlib-active-gm", messageId, effectId: effect.id, invocationId: claimKey });
                await effect.delete();
                rehgogDebug("invocation-effect-delete-result", { authority: "socketlib-active-gm", effectId: effect.id, stillPresent: bearerActor.items?.has?.(effect.id) ?? null });
                if (data.feature === MARSSYL_CONTENT_ID) await rollMarssylFortitudeSave({
                    sourceActorUuid: data.sourceActorUuid, targetActor,
                    invocationId: claimKey, attackMessageId: messageId,
                });
            } else if (data.feature === REHGOG_CONTENT_ID) {
                rehgogDebug("invocation-effect-delete-attempt", { authority: "socketlib-active-gm", messageId, effectId: effect.id, invocationId: claimKey, outcome });
                await effect.delete();
                rehgogDebug("invocation-effect-delete-result", { authority: "socketlib-active-gm", effectId: effect.id, stillPresent: bearerActor.items?.has?.(effect.id) ?? null });
            }
        } finally { pendingNextStrikeEffectClaims.delete(claimKey); }
    }
    return { ok: true, outcome, claimed: effects.map((effect) => getNextStrikeEffectData(effect)?.invocationId).filter(Boolean) };
}

function findMarssylInvocationMarker(value, seen = new Set()) {
    if (typeof value === "string") return value.startsWith(MARSSYL_SAVE_OPTION_PREFIX) ? value : null;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        const marker = findMarssylInvocationMarker(entry, seen);
        if (marker) return marker;
    }
    return null;
}

function getMarssylInvocationIdFromSave(message) {
    const marker = findMarssylInvocationMarker(message?.rolls?.[0]?.options) ?? findMarssylInvocationMarker(message?.flags?.pf2e?.context);
    return marker?.slice(MARSSYL_SAVE_OPTION_PREFIX.length) || null;
}

async function rollMarssylFortitudeSave({ sourceActorUuid, targetActor, invocationId, attackMessageId }) {
    const sourceActor = await fromUuid(sourceActorUuid);
    const dc = Number(getRunicEntryClassDC(sourceActor)?.value);
    const statistic = targetActor?.getStatistic?.("fortitude") ?? null;
    if (!targetActor || !statistic?.roll || !Number.isInteger(dc) || dc < 1) {
        console.warn("Oleg's QoL | Marssyl could not roll the hit target's Fortitude save.", { sourceActorUuid, targetActorUuid: targetActor?.uuid ?? null, invocationId, attackMessageId });
        return;
    }
    await statistic.roll({
        dc: { value: dc, label: localizeModule("Runesmith.marssylFortitudeSaveButton", { dc }) },
        origin: sourceActor,
        extraRollOptions: [`${MARSSYL_SAVE_OPTION_PREFIX}${invocationId}`],
        skipDialog: true,
    });
}

async function getPushActionLink() {
    const pack = game.packs?.get("pf2e.actionspf2e");
    if (!pack) return "Shove";
    const index = await pack.getIndex({ fields: ["system.slug"] });
    const entry = index.find((candidate) => candidate?.system?.slug === "shove") ?? null;
    return entry ? `@UUID[Compendium.pf2e.actionspf2e.Item.${entry._id}]{${entry.name}}` : "Shove";
}

async function resolveMarssylInvocationSaveAuthority({ invocationId, saveMessageId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        ![invocationId, saveMessageId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-marssyl-save" };
    if (pendingMarssylSaveResolutions.has(invocationId)) return { ok: true, alreadyProcessed: true };
    pendingMarssylSaveResolutions.add(invocationId);
    try {
        const saveMessage = game.messages?.get(saveMessageId) ?? null;
        const attackMessage = game.messages?.contents?.find((message) => {
            const reservation = getMarssylDamageReservation(message);
            return reservation?.feature === MARSSYL_CONTENT_ID && reservation?.invocationId === invocationId;
        }) ?? null;
        const reservation = getMarssylDamageReservation(attackMessage);
        const context = saveMessage?.flags?.pf2e?.context ?? null;
        const outcome = degreeOfSuccessStringFromRoll(saveMessage?.rolls?.[0]);
        const isFortitude = collectEsvadirStructuredStrings(context).some((value) => value === "fortitude" || value.endsWith(":fortitude"));
        if (!attackMessage || reservation?.marssylSaveResolved || getMarssylInvocationIdFromSave(saveMessage) !== invocationId ||
            context?.type !== "saving-throw" || !isFortitude || !outcome || getMessageSpeakerActor(saveMessage)?.uuid !== reservation.targetActorUuid) return { ok: false, code: "invalid-marssyl-save" };
        await attackMessage.update({ [`flags.${MODULE_ID}.${MARSSYL_DAMAGE_RESERVATION_FLAG}.marssylSaveResolved`]: true, [`flags.${MODULE_ID}.${MARSSYL_DAMAGE_RESERVATION_FLAG}.marssylSaveOutcome`]: outcome });
        const distance = outcome === "failure" ? 10 : outcome === "criticalFailure" ? 20 : 0;
        if (!distance) return { ok: true, outcome, pushPosted: false };
        const sourceActor = await fromUuid(reservation.sourceActorUuid);
        const outcomeKey = outcome === "failure" ? "Runesmith.marssylSaveFailure" : "Runesmith.marssylSaveCriticalFailure";
        const content = await TextEditor.enrichHTML(localizeModule("Runesmith.marssylPushMessage", {
            target: escapeHtml(getMessageSpeakerActor(saveMessage)?.name ?? ""), source: escapeHtml(sourceActor?.name ?? ""),
            outcome: escapeHtml(localizeModule(outcomeKey)), distance, push: await getPushActionLink(),
        }), { relativeTo: sourceActor, rollData: sourceActor?.getRollData?.() ?? {} });
        await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content, flags: { [MODULE_ID]: { marssylPush: { invocationId, attackMessageId: attackMessage.id, targetActorUuid: reservation.targetActorUuid, distance, saveMessageId } } } });
        return { ok: true, outcome, pushPosted: true };
    } finally { pendingMarssylSaveResolutions.delete(invocationId); }
}

async function prepareRehgogDamageReservationAuthority({ messageId, invocationId, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        ![messageId, invocationId, requestingUserId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-rehgog-reservation" };
    if (pendingRehgogDamageReservations.has(messageId)) return { ok: false, code: "rehgog-reservation-busy" };
    pendingRehgogDamageReservations.add(messageId);
    try {
        const message = game.messages?.get(messageId) ?? null;
        const reservation = getDamageReservationByInvocation(message, invocationId);
        rehgogDebug("reservation-read", { authority: "socketlib-active-gm", messageId, invocationId, reservation: reservation ? foundry.utils.deepClone(reservation) : null });
        const requester = game.users?.get(requestingUserId) ?? null;
        const bearerActor = await fromUuid(reservation?.bearerActorUuid ?? "");
        const sourceActor = await fromUuid(reservation?.sourceActorUuid ?? "");
        if (!message?.isRoll || message.author?.id !== requestingUserId || !requester ||
            !bearerActor?.testUserPermission?.(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) ||
            !getRunesmithPrimaryClass(sourceActor) || reservation?.invocationId !== invocationId ||
            reservation?.attackMessageId !== messageId || reservation?.effectId === undefined) return { ok: false, code: "invalid-rehgog-reservation" };
        if (!reservation || ![REHGOG_CONTENT_ID, MARSSYL_CONTENT_ID].includes(reservation.feature)) return { ok: false, code: "invalid-rehgog-reservation" };
        const reservationFlag = getDamageReservationFlag(reservation.feature);
        if (reservation.consumed || reservation.state === "consumed") return { ok: true, consumed: true };
        if (isRehgogDamageReservationExpired(reservation)) {
            await message.update({ [`flags.${MODULE_ID}.${reservationFlag}.consumed`]: true, [`flags.${MODULE_ID}.${reservationFlag}.state`]: "expired" });
            rehgogDebug("reservation-expired", { authority: "socketlib-active-gm", messageId, invocationId });
            return { ok: true, expired: true };
        }
        if (reservation.state !== "ready") return { ok: false, code: "rehgog-reservation-unavailable" };
        await message.update({ [`flags.${MODULE_ID}.${reservationFlag}.state`]: "processing", [`flags.${MODULE_ID}.${reservationFlag}.processingUserId`]: requestingUserId });
        const temporaryEffectSource = runeDamageContributionEffectSource({ reservation, img: message.item?.img ?? "icons/svg/d20-grey.svg" });
        rehgogDebug("temporary-damage-effect-source", { authority: "socketlib-active-gm", messageId, invocationId, source: foundry.utils.deepClone(temporaryEffectSource), sourceJson: JSON.stringify(temporaryEffectSource) });
        const [temporaryEffect] = await bearerActor.createEmbeddedDocuments("Item", [temporaryEffectSource]);
        if (!temporaryEffect) {
            await message.update({ [`flags.${MODULE_ID}.${reservationFlag}.state`]: "ready" });
            return { ok: false, code: "rehgog-temporary-effect-failed" };
        }
        await message.update({ [`flags.${MODULE_ID}.${reservationFlag}.temporaryEffectId`]: temporaryEffect.id });
        rehgogDebug("temporary-damage-effect-created", { authority: "socketlib-active-gm", messageId, invocationId, effectId: temporaryEffect.id });
        return { ok: true, temporaryEffectId: temporaryEffect.id };
    } finally { pendingRehgogDamageReservations.delete(messageId); }
}

async function finalizeRehgogDamageReservationAuthority({ messageId, invocationId, temporaryEffectId, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        ![messageId, invocationId, temporaryEffectId, requestingUserId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-rehgog-reservation" };
    const message = game.messages?.get(messageId) ?? null;
    const reservation = getDamageReservationByInvocation(message, invocationId);
    rehgogDebug("reservation-finalize-read", { authority: "socketlib-active-gm", messageId, invocationId, temporaryEffectId, reservation: reservation ? foundry.utils.deepClone(reservation) : null });
    const reservationFlag = getDamageReservationFlag(reservation?.feature);
    const bearerActor = await fromUuid(reservation?.bearerActorUuid ?? "");
    if (!message || reservation?.invocationId !== invocationId || reservation?.temporaryEffectId !== temporaryEffectId ||
        reservation?.state !== "processing" || reservation?.processingUserId !== requestingUserId || bearerActor?.documentName !== "Actor") return { ok: true, alreadyProcessed: true };
    const effect = bearerActor.items?.get?.(temporaryEffectId) ?? null;
    if (getTemporaryDamageData(effect)?.invocationId === invocationId) {
        rehgogDebug("temporary-damage-effect-delete-attempt", { authority: "socketlib-active-gm", messageId, invocationId, effectId: effect.id });
        await effect.delete();
        rehgogDebug("temporary-damage-effect-delete-result", { authority: "socketlib-active-gm", effectId: effect.id, stillPresent: bearerActor.items?.has?.(effect.id) ?? null });
    }
    await message.update({
        [`flags.${MODULE_ID}.${reservationFlag}.consumed`]: true,
        [`flags.${MODULE_ID}.${reservationFlag}.state`]: "consumed",
        [`flags.${MODULE_ID}.${reservationFlag}.-=temporaryEffectId`]: null,
        [`flags.${MODULE_ID}.${reservationFlag}.-=processingUserId`]: null,
    });
    rehgogDebug("reservation-consumed", { authority: "socketlib-active-gm", messageId, invocationId });
    return { ok: true };
}

async function processNextStrikeEffectAttackMessage(message, userId) {
    const context = message?.flags?.pf2e?.context;
    if (context?.type !== "attack-roll" || context?.action !== "strike") return;
    rehgogDebug("attack-hook-received", {
        authority: "client-socketlib-request", messageId: message?.id ?? null, hookUserId: userId ?? null,
        localUserId: game.user?.id ?? null, messageAuthorId: message?.author?.id ?? null,
        originActorUuid: context?.origin?.actor ?? null, alreadyProcessed: processedNextStrikeEffectMessages.has(message.id),
    });
    if (userId !== game.user?.id || message.author?.id !== game.user?.id || processedNextStrikeEffectMessages.has(message.id)) {
        rehgogDebug("attack-hook-skipped-client-identity", {
            authority: "client-socketlib-request", messageId: message?.id ?? null, hookUserId: userId ?? null,
            localUserId: game.user?.id ?? null, messageAuthorId: message?.author?.id ?? null,
            alreadyProcessed: processedNextStrikeEffectMessages.has(message.id),
        });
        return;
    }
    const bearerActorUuid = context?.origin?.actor;
    if (typeof bearerActorUuid !== "string" || !bearerActorUuid) return;
    const bearerActor = await fromUuid(bearerActorUuid);
    const strikeItem = getStrikeItemFromAttackContext(bearerActor, context, message);
    const hasEffect = getNextStrikeEffects(bearerActor).some((effect) => getNextStrikeEffectData(effect)?.state === "ready");
    rehgogDebug("attack-hook", { authority: "client-socketlib-request", messageId: message.id, bearerActorUuid, identifier: context?.identifier ?? null, strikeItemId: strikeItem?.id ?? null, unarmed: Boolean(strikeItem), outcome: context?.outcome ?? null, matchingEffectFound: hasEffect });
    if (!strikeItem || !hasEffect) return;
    processedNextStrikeEffectMessages.set(message.id, Date.now());
    try {
        const result = await executeAuthorityAsGM("claimNextStrikeEffectAttempt", { messageId: message.id, bearerActorUuid }, { notify: false });
        if (!result?.ok) processedNextStrikeEffectMessages.delete(message.id);
        else if (Array.isArray(result.claimed) && result.claimed.length) message.render?.(true);
    } finally {
        for (const [id, timestamp] of processedNextStrikeEffectMessages) if (Date.now() - timestamp > 300000) processedNextStrikeEffectMessages.delete(id);
    }
}

function bindNextStrikeEffectDamageActions(message, root) {
    const context = message?.flags?.pf2e?.context;
    if (!(root instanceof HTMLElement) || context?.type !== "attack-roll" || context?.action !== "strike") return;
    const reservations = [getRehgogDamageReservation(message), getMarssylDamageReservation(message)]
        .filter((reservation) => reservation?.invocationId && reservation.attackMessageId === message.id);
    if (!reservations.length) return;
    rehgogDebug("damage-buttons-bound", { authority: "client-render", messageId: message.id, reservations: reservations.map(({ feature, invocationId, state, consumed }) => ({ feature, invocationId, state, consumed })) });
    const damageButtons = [...root.querySelectorAll('button[data-action="strike-damage"]')];
    damageButtons.forEach((button) => {
        if (button.dataset.olegsQolNextStrikeBound === "true") return;
        button.dataset.olegsQolNextStrikeBound = "true";
        button.addEventListener("click", async (event) => {
            const current = [getRehgogDamageReservation(message), getMarssylDamageReservation(message)]
                .filter((reservation) => reservation?.invocationId && reservation.attackMessageId === message.id &&
                    !reservation.consumed && !["consumed", "expired"].includes(reservation.state));
            if (!current.length) return;
            const attack = message._attack;
            if (!attack) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            rehgogDebug("damage-button-intercepted", { authority: "client-socketlib-request", messageId: message.id, reservations: current.map(({ feature, invocationId, state }) => ({ feature, invocationId, state })) });
            if (current.some((reservation) => reservation.state === "processing")) return;
            damageButtons.forEach((candidate) => { candidate.disabled = true; });
            const preparedContributions = [];
            try {
                const method = current.some((reservation) => reservation.outcome === "criticalSuccess") ? "critical" : "damage";
                const rollDamage = async () => await attack[method]?.({
                    event,
                    altUsage: context.altUsage ?? null,
                    mapIncreases: [0, 1, 2].includes(context.mapIncreases) ? context.mapIncreases : null,
                    checkContext: context,
                    target: message.target?.token?.object ?? null,
                });
                for (const contribution of current) {
                    const prepared = await executeAuthorityAsGM("prepareRehgogDamageReservation", {
                        messageId: message.id, invocationId: contribution.invocationId,
                    }, { notify: false });
                    if (prepared?.ok && prepared.temporaryEffectId) {
                        preparedContributions.push({ ...contribution, temporaryEffectId: prepared.temporaryEffectId });
                    }
                }
                const bearerActor = fromUuidSync(current[0].bearerActorUuid);
                bearerActor?.reset?.();
                rehgogDebug("damage-button-pf2e-call", { authority: "client-direct", messageId: message.id, method, contributions: preparedContributions.map(({ feature, invocationId }) => ({ feature, invocationId })) });
                await rollDamage();
            } finally {
                for (const contribution of preparedContributions) await executeAuthorityAsGM("finalizeRehgogDamageReservation", {
                    messageId: message.id, invocationId: contribution.invocationId, temporaryEffectId: contribution.temporaryEffectId,
                }, { notify: false });
                damageButtons.filter((candidate) => candidate.isConnected).forEach((candidate) => { candidate.disabled = false; });
                message.render?.(true);
            }
        }, { capture: true });
    });
}

function handleNextStrikeEffectAttackMessage(message, _options, userId) {
    void processNextStrikeEffectAttackMessage(message, userId).catch((error) =>
        console.error("Oleg's QoL | Next-Strike effect attack processing failed.", error));
}

async function reconcileNextStrikeEffects(combat = game.combat) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user) return;
    const actors = new Map([...(game.actors ?? [])].map((actor) => [actor.uuid, actor]));
    for (const token of canvas?.scene?.tokens ?? []) if (token.actor) actors.set(token.actor.uuid, token.actor);
    for (const combatant of combat?.combatants ?? []) if (combatant.actor) actors.set(combatant.actor.uuid, combatant.actor);
    for (const actor of actors.values()) for (const effect of getNextStrikeEffects(actor)) {
        const data = getNextStrikeEffectData(effect);
        const lifecycle = data?.lifecycle;
        const sourceCombatant = lifecycle?.combatId === combat?.id ? combat.combatants?.get?.(lifecycle.sourceCombatantId) : null;
        const expired = data.feature === MARSSYL_CONTENT_ID
            ? (!lifecycle || !sourceCombatant || combat.active === false || !combat.started)
            : (!lifecycle || !sourceCombatant || combat.active === false || !combat.started ||
            (combat.combatant?.id === lifecycle.sourceCombatantId &&
                (Number(combat.round) !== lifecycle.createdRound || Number(combat.turn) !== lifecycle.createdTurn)));
        if (expired) await effect.delete();
    }
    for (const message of game.messages?.contents ?? []) {
        for (const feature of [REHGOG_CONTENT_ID, MARSSYL_CONTENT_ID]) {
            const reservation = getDamageReservation(message, feature);
            if (reservation?.state !== "processing" || typeof reservation.temporaryEffectId !== "string") continue;
            const bearerActor = await fromUuid(reservation.bearerActorUuid);
            const temporaryEffect = bearerActor?.items?.get?.(reservation.temporaryEffectId) ?? null;
            if (getTemporaryDamageData(temporaryEffect)?.invocationId === reservation.invocationId) {
                await temporaryEffect.delete();
            }
            const reservationFlag = getDamageReservationFlag(feature);
            await message.update({
                [`flags.${MODULE_ID}.${reservationFlag}.consumed`]: true,
                [`flags.${MODULE_ID}.${reservationFlag}.state`]: "consumed",
                [`flags.${MODULE_ID}.${reservationFlag}.-=temporaryEffectId`]: null,
                [`flags.${MODULE_ID}.${reservationFlag}.-=processingUserId`]: null,
            });
        }
    }
}

async function invokeThullaxAuthority({ sourceActorUuid, runeUuid, contentId, applicationId, placement, requestingUserId, tiDamageType = null }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || contentId !== THULLAX_CONTENT_ID || !["etched", "traced"].includes(placement) || ![sourceActorUuid, runeUuid, applicationId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-thullax-invocation" };
    const lockKey = `${sourceActorUuid}:${placement}:${applicationId}`;
    if (pendingThullaxInvocations.has(lockKey)) return { ok: false, code: "thullax-invocation-busy" };
    pendingThullaxInvocations.add(lockKey);
    try {
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !getThullaxInvocationData(sourceActor)) return { ok: false, code: "invalid-thullax-invocation" };
        await runeRegistry.initialize();
        const record = getThullaxRecord(runeUuid);
        const applications = sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications) ? applications.find((entry) => entry?.applicationId === applicationId && entry?.contentId === THULLAX_CONTENT_ID) : null;
        const normalized = (await getAvailableRunicApplications(sourceActor)).find((entry) => entry.applicationId === applicationId && entry.placement === placement && entry.rune?.uuid === record?.uuid);
        if (!record || !application || !normalized) return { ok: false, code: "thullax-application-unavailable" };
        const diacriticModifier = getAuthorityInvocationDiacriticModifier({ application, baseRune: record, applications, sourceActor, tiDamageType });
        if (requiresInvocationDiacriticModifier(application) && !diacriticModifier) return { ok: false, code: "thullax-application-unavailable" };
        const bearer = typeof application.bearerActorUuid === "string" ? await fromUuid(application.bearerActorUuid) : null;
        const targetActor = bearer?.documentName === "Actor" ? bearer : null;
        const targetCanSave = Boolean(targetActor?.getStatistic?.("fortitude")?.roll);
        if (targetActor) {
            const linkedEffect = [...(targetActor.items ?? [])].some((item) => placement === "etched"
                ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId && item.flags[MODULE_ID].passiveRuneEffect.contentId === THULLAX_CONTENT_ID && item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid
                : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId && item.flags[MODULE_ID].tracedRunePlaceholder.contentId === THULLAX_CONTENT_ID && item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid);
            if (!linkedEffect) return { ok: false, code: "thullax-application-unavailable" };
        }
        let effectRemoved = false;
        if (placement === "etched") {
            const removal = await removeEtchedRunesmithApplicationAndEffect({ actor: sourceActor, applicationId, force: true });
            effectRemoved = Boolean(removal?.ok && !(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((entry) => entry?.applicationId === applicationId));
        } else {
            const nextFlags = foundry.utils.deepClone(sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
            nextFlags.applications = { ...(nextFlags.applications && typeof nextFlags.applications === "object" ? nextFlags.applications : {}), traced: applications.filter((entry) => entry?.applicationId !== applicationId) };
            await sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, { olegsQolRunesmithInvocation: "thullax", olegsQolOperationId: foundry.utils.randomID() });
            effectRemoved = !targetActor || Boolean((await removeTracedRunePlaceholderAuthority({ sourceActorUuid: sourceActor.uuid, targetActorUuid: targetActor.uuid, applicationId }))?.ok);
        }
        if (!effectRemoved) return { ok: false, code: "thullax-effect-removal-failed" };
        const invocationId = foundry.utils.randomID();
        await createThullaxInvocationMessage({ sourceActor, record: getInvocationPresentationRecord(record, application), invocation: { invocationId, sourceActorUuid: sourceActor.uuid, targetActorUuid: targetCanSave ? targetActor.uuid : null, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, controllerUserId: requestingUserId, diacriticModifier }, placement });
        return { ok: true, invocationId };
    } catch (error) {
        console.error("Oleg's QoL | Thullax invocation authority failed.", { sourceActorUuid, applicationId, placement, error });
        return { ok: false, code: "thullax-invocation-failed" };
    } finally { pendingThullaxInvocations.delete(lockKey); }
}

async function applyThullaxPersistentAcid({ sourceActor, targetActor, invocationId, value, damageType = "acid", runeName = "Thullax" }) {
    if (targetActor?.documentName !== "Actor" || typeof invocationId !== "string" || !Number.isInteger(value) || value < 1) return false;
    if ([...(targetActor.items ?? [])].some((item) => item?.flags?.[MODULE_ID]?.thullaxPersistentAcid?.invocationId === invocationId)) return true;
    const DamageRollClass = game.pf2e?.DamageRoll ?? CONFIG.Dice?.rolls?.find?.((RollClass) => RollClass.name === "DamageRoll") ?? null;
    if (typeof DamageRollClass !== "function") return false;
    const roll = await new DamageRollClass(`${value}[persistent,${damageType}]`).evaluate();
    await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), flavor: localizeModule("Runesmith.thullaxPersistentDamage", { name: runeName, value }), flags: { pf2e: { suppressDamageButtons: true }, [MODULE_ID]: { thullaxPersistentAcid: { invocationId, sourceActorUuid: sourceActor.uuid, targetActorUuid: targetActor.uuid, value, damageType } } } });
    const existingIds = new Set([...(targetActor.items ?? [])].map((item) => item.id));
    const damageData = { damage: roll, token: null, item: null, rollOptions: new Set(["item:type:spell", "item:slug:thullax", "item:magical", "origin:action:slug:thullax"]), skipIWR: false, shieldBlockRequest: false, breakdown: ["Thullax persistent acid"], notes: [], outcome: null, final: false };
    if (typeof originalApplyDamage === "function") await originalApplyDamage.call(targetActor, damageData);
    else if (typeof targetActor.applyDamage === "function") await targetActor.applyDamage(damageData);
    else return false;
    const created = [...(targetActor.items ?? [])].filter((item) => !existingIds.has(item.id) && item?.type === "condition" && item?.system?.persistent?.damageType === damageType);
    if (created.length) await targetActor.updateEmbeddedDocuments("Item", created.map((item) => ({ _id: item.id, [`flags.${MODULE_ID}.thullaxPersistentAcid`]: { invocationId, sourceActorUuid: sourceActor.uuid, value } })));
    return true;
}

async function resolveThullaxInvocationSaveAuthority({ invocationId, saveMessageId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || ![invocationId, saveMessageId].every((value) => typeof value === "string" && value)) return { ok: false, code: "invalid-thullax-save-result" };
    if (pendingThullaxSaveResolutions.has(invocationId)) return { ok: true, alreadyProcessed: true };
    pendingThullaxSaveResolutions.add(invocationId);
    try {
    const message = game.messages?.get(saveMessageId) ?? null;
    const invocationMessage = game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[THULLAX_INVOCATION_FLAG]?.invocationId === invocationId) ?? null;
    const invocation = invocationMessage?.flags?.[MODULE_ID]?.[THULLAX_INVOCATION_FLAG];
    const context = message?.flags?.pf2e?.context ?? null;
    const isFortitude = collectEsvadirStructuredStrings(context).some((value) => value === "fortitude" || value.endsWith(":fortitude"));
    if (!invocation || invocation.processed || invocation.contentId !== THULLAX_CONTENT_ID || !["etched", "traced"].includes(invocation.placement) || typeof invocation.sourceActorUuid !== "string" || typeof invocation.targetActorUuid !== "string") return { ok: false, code: "invalid-thullax-save-result" };
    const sourceActor = await fromUuid(invocation.sourceActorUuid);
    const targetActor = await fromUuid(invocation.targetActorUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !getThullaxInvocationData(sourceActor) || !targetActor?.getStatistic?.("fortitude")?.roll || getThullaxInvocationIdFromSave(message) !== invocationId || context?.type !== "saving-throw" || !isFortitude || getMessageSpeakerActor(message)?.uuid !== invocation.targetActorUuid) return { ok: false, code: "invalid-thullax-save-result" };
    const outcome = degreeOfSuccessStringFromRoll(message?.rolls?.[0]);
    if (!outcome) return { ok: false, code: "invalid-thullax-save-result" };
    const data = getThullaxInvocationData(sourceActor);
    const damageType = isInvocationDiacriticModifier(invocation.diacriticModifier) && invocation.diacriticModifier.damageType
        ? invocation.diacriticModifier.damageType : "acid";
    if (outcome === "criticalFailure" && !await applyThullaxPersistentAcid({ sourceActor, targetActor, invocationId, value: data.scaling, damageType, runeName: invocation.runeName ?? "Thullax" })) return { ok: false, code: "thullax-persistent-acid-failed" };
    await invocationMessage.update({ [`flags.${MODULE_ID}.${THULLAX_INVOCATION_FLAG}.processed`]: true, [`flags.${MODULE_ID}.${THULLAX_INVOCATION_FLAG}.outcome`]: outcome, ...(outcome === "criticalFailure" ? { [`flags.${MODULE_ID}.${THULLAX_INVOCATION_FLAG}.persistentDamageState`]: "applied" } : {}) });
    return { ok: true, outcome };
    } catch (error) {
        console.error("Oleg's QoL | Failed to resolve Thullax invocation save.", { invocationId, saveMessageId, error });
        return { ok: false, code: "thullax-save-resolution-failed" };
    } finally { pendingThullaxSaveResolutions.delete(invocationId); }
}

async function postRanshuTurnReminderAuthority({ sourceActorUuid, applicationId, combatId, round, turn, combatantId, reminderKey, requestingUserId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || !isActiveGameMasterUser(requestingUserId) ||
        ![sourceActorUuid, applicationId, combatId, combatantId, reminderKey].every((value) => typeof value === "string" && value) || !Number.isInteger(round) || !Number.isInteger(turn)) {
        return { ok: false, code: "invalid-ranshu-reminder" };
    }
    const combat = game.combats?.get(combatId);
    const combatant = combat?.combatant ?? combat?.turns?.[combat?.turn] ?? null;
    if (!combat?.started || combat.active === false || combat?.round !== round || combat?.turn !== turn || combatant?.id !== combatantId) return { ok: false, code: "stale-ranshu-reminder" };
    if (game.messages?.contents?.some((message) => message?.flags?.[MODULE_ID]?.[RANSHU_REMINDER_FLAG]?.reminderKey === reminderKey)) return { ok: true, duplicate: true };
    const sourceActor = await fromUuid(sourceActorUuid);
    const applications = ["etched", "traced"].flatMap((placement) => (sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).map((application) => ({ application, placement })));
    const current = applications.find(({ application }) => application?.applicationId === applicationId && application?.contentId === RANSHU_CONTENT_ID);
    if (!getRunesmithPrimaryClass(sourceActor) || !current || current.application.bearerActorUuid !== combatant.actor?.uuid) return { ok: false, code: "ranshu-reminder-unavailable" };
    const record = getRanshuRecord();
    const damage = getRanshuPassiveDamage(sourceActor);
    if (!record || !Number.isInteger(damage) || damage < 1) return { ok: false, code: "ranshu-reminder-unavailable" };
    const formula = `${damage}[electricity]`;
    const content = `<article class="olegs-qol-esvadir-invocation"><p>${escapeHtml(localizeModule("Runesmith.ranshuTurnReminder", { value: damage }))}</p><div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--chat olegs-qol-ranshu-actions olegs-qol-ranshu-reminder-actions"><button type="button" class="blue olegs-qol-esvadir-action" data-olegs-qol-ranshu-action="damage" data-olegs-qol-ranshu-damage-formula="${escapeHtml(formula)}" data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}">${escapeHtml(localizeModule("Runesmith.ranshuPassiveDamage", { value: damage }))}</button></div></article>`;
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content,
        flags: { [MODULE_ID]: { [RANSHU_REMINDER_FLAG]: { reminderKey, sourceActorUuid, applicationId, combatId, round, turn, combatantId } } },
    });
    return { ok: true };
}

async function postCamonicaTurnReminderAuthority({ sourceActorUuid, applicationId, combatId, round, turn, combatantId, reminderKey, requestingUserId }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!game.user?.isGM || game.users?.activeGM !== game.user || !isActiveGameMasterUser(requestingUserId) ||
        ![sourceActorUuid, applicationId, combatId, combatantId, reminderKey].every((value) => typeof value === "string" && value) || !Number.isInteger(round) || !Number.isInteger(turn)) {
        return { ok: false, code: "invalid-camonica-reminder" };
    }
    const combat = game.combats?.get(combatId);
    const combatant = combat?.combatant ?? combat?.turns?.[combat?.turn] ?? null;
    if (!combat?.started || combat.active === false || combat?.round !== round || combat?.turn !== turn || combatant?.id !== combatantId) return { ok: false, code: "stale-camonica-reminder" };
    if (game.messages?.contents?.some((message) => message?.flags?.[MODULE_ID]?.[CAMONICA_REMINDER_FLAG]?.reminderKey === reminderKey)) return { ok: true, duplicate: true };
    const sourceActor = await fromUuid(sourceActorUuid);
    const applications = ["etched", "traced"].flatMap((placement) => (sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).map((application) => ({ application, placement })));
    const current = applications.find(({ application }) => application?.applicationId === applicationId && application?.contentId === CAMONICA_CONTENT_ID);
    if (!getRunesmithPrimaryClass(sourceActor) || !current || current.application.bearerActorUuid !== combatant.actor?.uuid) return { ok: false, code: "camonica-reminder-unavailable" };
    const bearerActor = await fromUuid(current.application.bearerActorUuid);
    const hasLinkedEffect = bearerActor?.documentName === "Actor" && [...(bearerActor.items ?? [])].some((item) => current.placement === "etched"
        ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId && item.flags[MODULE_ID].passiveRuneEffect.contentId === CAMONICA_CONTENT_ID && item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid
        : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId && item.flags[MODULE_ID].tracedRunePlaceholder.contentId === CAMONICA_CONTENT_ID && item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid
    );
    if (!hasLinkedEffect) return { ok: false, code: "camonica-reminder-unavailable" };
    const record = getCamonicaRecord();
    const damage = getCamonicaPassiveDamage(sourceActor);
    if (!record || !Number.isInteger(damage) || damage < 1) return { ok: false, code: "camonica-reminder-unavailable" };
    const formula = `${damage}[mental]`;
    const content = `<article class="olegs-qol-esvadir-invocation"><p>${escapeHtml(localizeModule("Runesmith.camonicaTurnReminder", { value: damage }))}</p><div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--chat olegs-qol-ranshu-actions olegs-qol-ranshu-reminder-actions"><button type="button" class="blue olegs-qol-esvadir-action" data-olegs-qol-camonica-action="damage" data-olegs-qol-camonica-damage-formula="${escapeHtml(formula)}" data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}">${escapeHtml(localizeModule("Runesmith.camonicaPassiveDamage", { value: damage }))}</button></div></article>`;
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content,
        flags: { [MODULE_ID]: { [CAMONICA_REMINDER_FLAG]: { reminderKey, sourceActorUuid, applicationId, combatId, round, turn, combatantId, type: "turn-start" } } },
    });
    return { ok: true };
}

async function postLyskelTurnReminderAuthority({ sourceActorUuid, applicationId, combatId, round, turn, combatantId, reminderKey, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || !isActiveGameMasterUser(requestingUserId) ||
        ![sourceActorUuid, applicationId, combatId, combatantId, reminderKey].every((value) => typeof value === "string" && value) || !Number.isInteger(round) || !Number.isInteger(turn)) return { ok: false, code: "invalid-lyskel-reminder" };
    const combat = game.combats?.get(combatId);
    const combatant = combat?.combatant ?? combat?.turns?.[combat?.turn] ?? null;
    if (!combat?.started || combat.active === false || combat.round !== round || combat.turn !== turn || combatant?.id !== combatantId) return { ok: false, code: "stale-lyskel-reminder" };
    if (game.messages?.contents?.some((message) => message?.flags?.[MODULE_ID]?.[LYSKEL_REMINDER_FLAG]?.reminderKey === reminderKey)) return { ok: true, duplicate: true };
    const sourceActor = await fromUuid(sourceActorUuid);
    const applications = ["etched", "traced"].flatMap((placement) => (sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).map((application) => ({ application, placement })));
    const current = applications.find(({ application }) => application?.applicationId === applicationId && application?.contentId === LYSKEL_CONTENT_ID);
    if (!getRunesmithPrimaryClass(sourceActor) || !current || current.application.bearerActorUuid !== combatant.actor?.uuid) return { ok: false, code: "lyskel-reminder-unavailable" };
    const bearerActor = await fromUuid(current.application.bearerActorUuid);
    const linkedEffect = [...(bearerActor?.items ?? [])].some((item) => current.placement === "etched"
        ? item?.flags?.[MODULE_ID]?.passiveRuneEffect?.applicationId === applicationId && item.flags[MODULE_ID].passiveRuneEffect.contentId === LYSKEL_CONTENT_ID && item.flags[MODULE_ID].passiveRuneEffect.sourceActorUuid === sourceActor.uuid
        : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder?.applicationId === applicationId && item.flags[MODULE_ID].tracedRunePlaceholder.contentId === LYSKEL_CONTENT_ID && item.flags[MODULE_ID].tracedRunePlaceholder.sourceActorUuid === sourceActor.uuid
    );
    if (!linkedEffect) return { ok: false, code: "lyskel-reminder-unavailable" };
    const reminder = await getLyskelTurnReminder(sourceActor);
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><p>${reminder}</p></article>`,
        flags: { [MODULE_ID]: { [LYSKEL_REMINDER_FLAG]: { reminderKey, sourceActorUuid, applicationId, combatId, round, turn, combatantId, clumsyEffectUuid: LYSKEL_CLUMSY_EFFECT_UUID } } },
    });
    return { ok: true };
}

async function postZohkTurnReminderAuthority({ sourceActorUuid, applicationId, combatId, round, turn, combatantId, reminderKey, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || !isActiveGameMasterUser(requestingUserId) ||
        ![sourceActorUuid, applicationId, combatId, combatantId, reminderKey].every((value) => typeof value === "string" && value) || !Number.isInteger(round) || !Number.isInteger(turn)) return { ok: false, code: "invalid-zohk-reminder" };
    const combat = game.combats?.get(combatId);
    const combatant = combat?.combatant ?? combat?.turns?.[combat?.turn] ?? null;
    if (!combat?.started || combat.active === false || combat.round !== round || combat.turn !== turn || combatant?.id !== combatantId) return { ok: false, code: "stale-zohk-reminder" };
    if (game.messages?.contents?.some((message) => message?.flags?.[MODULE_ID]?.[ZOHK_REMINDER_FLAG]?.reminderKey === reminderKey)) return { ok: true, duplicate: true };
    const sourceActor = await fromUuid(sourceActorUuid);
    const applications = ["etched", "traced"].flatMap((placement) => (sourceActor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).map((application) => ({ application, placement })));
    const current = applications.find(({ application }) => application?.applicationId === applicationId && application?.contentId === ZOHK_CONTENT_ID);
    const bearerActor = await fromUuid(current?.application?.bearerActorUuid ?? "");
    const linkedEffect = [...(bearerActor?.items ?? [])].some((item) => {
        const flags = current?.placement === "etched" ? item?.flags?.[MODULE_ID]?.passiveRuneEffect : item?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
        return flags?.applicationId === applicationId && flags?.contentId === ZOHK_CONTENT_ID && flags.sourceActorUuid === sourceActor?.uuid;
    });
    if (!getRunesmithPrimaryClass(sourceActor) || !current || current.application.bearerActorUuid !== combatant.actor?.uuid || !linkedEffect) return { ok: false, code: "zohk-reminder-unavailable" };
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><p>${escapeHtml(localizeModule("Runesmith.zohkTurnReminder"))}</p></article>`,
        flags: { [MODULE_ID]: { [ZOHK_REMINDER_FLAG]: { reminderKey, sourceActorUuid, applicationId, combatId, round, turn, combatantId } } },
    });
    return { ok: true };
}

async function postOljinexTurnReminderAuthority({ targetActorUuid, combatId, round, turn, combatantId, reminderKey, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user || !isActiveGameMasterUser(requestingUserId) ||
        ![targetActorUuid, combatId, combatantId, reminderKey].every((value) => typeof value === "string" && value) || !Number.isInteger(round) || !Number.isInteger(turn)) {
        return { ok: false, code: "invalid-oljinex-reminder" };
    }
    const combat = game.combats?.get(combatId);
    const combatant = combat?.combatant ?? combat?.turns?.[combat?.turn] ?? null;
    if (!combat?.started || combat.active === false || combat.round !== round || combat.turn !== turn || combatant?.id !== combatantId || combatant.actor?.uuid !== targetActorUuid) {
        return { ok: false, code: "stale-oljinex-reminder" };
    }
    if (game.messages?.contents?.some((message) => message?.flags?.[MODULE_ID]?.[OLJINEX_REMINDER_FLAG]?.reminderKey === reminderKey)) return { ok: true, duplicate: true };
    const targetActor = await fromUuid(targetActorUuid);
    const effects = getOljinexInvocationEffects(targetActor);
    const validEffects = [];
    for (const effect of effects) {
        const invocation = effect.flags[MODULE_ID][OLJINEX_INVOCATION_FLAG];
        const [sourceActor, bearerActor] = await Promise.all([fromUuid(invocation.sourceActorUuid), fromUuid(invocation.bearerActorUuid)]);
        if (getRunesmithPrimaryClass(sourceActor) && bearerActor?.documentName === "Actor") validEffects.push({ invocation, sourceActor });
    }
    if (!validEffects.length) return { ok: false, code: "oljinex-reminder-unavailable" };
    const sourceActor = validEffects[0].sourceActor;
    const reminder = await getOljinexInvocationDescription("Runesmith.oljinexTurnReminder", { sourceActor });
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><p>${reminder}</p></article>`,
        flags: { [MODULE_ID]: { [OLJINEX_REMINDER_FLAG]: {
            reminderKey,
            targetActorUuid,
            combatId,
            round,
            turn,
            combatantId,
            invocationIds: validEffects.map(({ invocation }) => invocation.invocationId),
        } } },
    });
    return { ok: true };
}

async function requestPassiveRuneEffectsSynchronization(actor, applicationId = null) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    if (!getRunesmithPrimaryClass(actor)) return { ok: false, code: "invalid-source" };
    try {
        const direct = await synchronizePassiveRuneEffects({
            sourceActor: actor,
            applicationId,
            localize: localizeModule,
        });
        if (direct.ok) return direct;
        if (direct.code !== "authority-required") {
            ui.notifications.error(localizeModule("Runesmith.passiveEffects.syncFailed"));
            return direct;
        }
        const remote = await executeAuthorityAsGM(
            "synchronizePassiveRuneEffects",
            { sourceActorUuid: actor.uuid, applicationId },
            { notify: false }
        );
        if (!remote?.ok) ui.notifications.error(localizeModule("Runesmith.passiveEffects.syncFailed"));
        return remote;
    } catch (error) {
        console.error(`${MODULE_TITLE} | Failed to synchronize passive rune Effects.`, error);
        ui.notifications.error(localizeModule("Runesmith.passiveEffects.syncFailed"));
        return { ok: false, code: "sync-failed" };
    }
}

async function requestPreparedResistanceRuneTracedEffectSynchronization(actor) {
    if (!isRunesmithChangesEnabled()) return;
    const applicationIds = (actor?.flags?.[MODULE_ID]?.runesmith?.applications?.traced ?? [])
        .filter((application) => [ATRYL_CONTENT_ID, THULLAX_CONTENT_ID, KOJASTRI_CONTENT_ID].includes(application?.contentId) && typeof application.applicationId === "string")
        .map((application) => application.applicationId);
    for (const applicationId of applicationIds) {
        await executeAuthorityAsGM("synchronizeTracedRunePlaceholder", {
            sourceActorUuid: actor.uuid,
            applicationId,
        }, { notify: false });
    }
}

async function requestPassiveRuneEffectRemoval(actor, application) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    const applicationId = application?.applicationId;
    if (!getRunesmithPrimaryClass(actor) || typeof applicationId !== "string" || !applicationId) return { ok: false, code: "invalid-source" };
    const direct = await removePassiveRuneEffects({ sourceActor: actor, application, applicationId });
    if (direct.ok || direct.code !== "authority-required") return direct;
    return executeAuthorityAsGM("removePassiveRuneEffects", { sourceActorUuid: actor.uuid, applicationId }, { notify: false });
}

async function removeEtchedRunesmithApplicationAndEffect({ actor, applicationId, onChanged, onBeforeUpdate, updateOptions = {}, force = false }) {
    if (!isRunesmithChangesEnabled()) return { ok: false, code: "runesmith-disabled" };
    const current = (actor?.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).find((entry) => entry?.applicationId === applicationId) ?? null;
    const application = current ? foundry.utils.deepClone(current) : null;
    if (!application) return { ok: false, code: "application-not-found" };
    const effectRemoval = force
        ? await removePassiveRuneEffects({ sourceActor: actor, application, applicationId, force: true })
        : await requestPassiveRuneEffectRemoval(actor, application);
    if (!effectRemoval?.ok) return { ok: false, code: "effect-removal-failed" };
    const removed = await removeEtchedRunesmithApplication({
        actor,
        applicationId,
        onBeforeUpdate,
        updateOptions: { ...updateOptions, olegsQolSkipPassiveRuneSync: true },
    });
    if (!removed) return { ok: false, code: "application-removal-failed" };
    await onChanged?.(actor);
    return { ok: true, changed: effectRemoval.changed ?? 0 };
}

function hasEtchedApplicationChange(changes) {
    if (foundry.utils.hasProperty(changes, `flags.${MODULE_ID}.runesmith.applications.etched`)) return true;
    const runesmith = foundry.utils.getProperty(changes, `flags.${MODULE_ID}.runesmith`);
    return Array.isArray(runesmith?.applications?.etched);
}

function hasRunesmithLevelChange(changes) {
    return foundry.utils.hasProperty(changes, "system.details.level.value") ||
        foundry.utils.hasProperty(changes, "system.details.level");
}

function handlePassiveRuneEffectsActorUpdate(actor, changes, options, userId) {
    if (!isRunesmithChangesEnabled()) return;
    if (options?.olegsQolSkipPassiveRuneSync) return;
    if (!getRunesmithPrimaryClass(actor) || (!hasEtchedApplicationChange(changes) && !hasRunesmithLevelChange(changes))) return;
    if (userId !== game.user?.id) return;
    if (!game.user?.isGM && !actor.isOwner) return;
    requestPassiveRuneEffectsSynchronization(actor).catch((error) => {
        console.error(`${MODULE_TITLE} | Passive rune Effect update hook failed.`, error);
    });
    if (hasRunesmithLevelChange(changes)) {
        requestPreparedResistanceRuneTracedEffectSynchronization(actor).catch((error) => {
            console.error(`${MODULE_TITLE} | Prepared resistance rune traced Effect update hook failed.`, error);
        });
        requestFeikrisTracedEffectSynchronization(actor).catch((error) => {
            console.error(`${MODULE_TITLE} | Feikris traced Effect update hook failed.`, error);
        });
    }
}

function getRunesmithSourcesReferencingItem(item) {
    const loreActorUuid = item?.type === "lore" ? item.actor?.uuid : null;
    return [...(game.actors ?? [])].filter((actor) =>
        getRunesmithPrimaryClass(actor) &&
        (actor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []).some((application) =>
            (application?.targetKind === "item" && application.targetUuid === item?.uuid) ||
            (loreActorUuid && ["runesmith.rune.sertum", "runesmith.rune.tilus"].includes(application?.contentId) && application.bearerActorUuid === loreActorUuid)
        )
    );
}

function handlePassiveRuneEffectsItemChange(item, _changes, optionsOrUserId, maybeUserId) {
    if (!isRunesmithChangesEnabled()) return;
    const userId = maybeUserId ?? optionsOrUserId;
    const activeGM = game.user?.isGM && game.users?.activeGM === game.user;
    if (!activeGM && userId !== game.user?.id) return;
    const initiatingUser = game.users?.get(userId) ?? null;
    for (const sourceActor of getRunesmithSourcesReferencingItem(item)) {
        const initiatorOwnsSource = Boolean(initiatingUser && sourceActor.testUserPermission?.(
            initiatingUser,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        ));
        if (activeGM && userId !== game.user?.id && initiatorOwnsSource) continue;
        if (!activeGM && !sourceActor.isOwner) continue;
        requestPassiveRuneEffectsSynchronization(sourceActor).catch((error) => {
            console.error(`${MODULE_TITLE} | Passive rune Effect item hook failed.`, error);
        });
    }
}

function getApplicationElement(html) {
    if (html instanceof HTMLElement) return html;
    if (html?.[0] instanceof HTMLElement) return html[0];
    return null;
}

function getRunesmithPrimaryClass(actor) {
    if (actor?.type !== "character") return null;

    const primaryClass = actor.class;
    if (
        primaryClass?.type !== "class" ||
        primaryClass.actor !== actor ||
        !actor.itemTypes?.class?.includes(primaryClass)
    ) {
        return null;
    }

    return primaryClass.slug === RUNESMITH_CLASS_SLUG
        ? primaryClass
        : null;
}

function getTracedCombatSnapshot(combat) {
    return {
        round: Number.isInteger(combat?.round) ? combat.round : null,
        turn: Number.isInteger(combat?.turn) ? combat.turn : null,
        combatantId: combat?.combatant?.id ?? null,
    };
}

function isForwardTracedCombatTransition(previous, current) {
    if (!previous?.combatantId || !Number.isInteger(previous.round) || !Number.isInteger(previous.turn) ||
        !Number.isInteger(current?.round) || !Number.isInteger(current?.turn)) return false;
    if (current.round > previous.round) return true;
    return current.round === previous.round && current.turn > previous.turn;
}

function isTracedCombatLifecycle(application, combatId) {
    return application?.lifecycle?.mode === "combat" && application.lifecycle.combatId === combatId;
}

function getTracedCombatApplications(actor, combatId) {
    const traced = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.traced;
    return Array.isArray(traced) ? traced.filter((application) => isTracedCombatLifecycle(application, combatId)) : [];
}

function captureTracedRuneCombatSnapshot(combat) {
    if (!isRunesmithChangesEnabled()) return;
    if (combat?.id) tracedRuneCombatSnapshots.set(combat.id, getTracedCombatSnapshot(combat));
}

async function requestTracedRuneCombatReconciliation(combatId = null) {
    if (!isRunesmithChangesEnabled()) return;
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    const result = await executeAuthorityAsGM(
        "reconcileTracedRunePlaceholders",
        combatId ? { combatId } : {},
        { notify: false }
    );
    if (!result?.ok) console.warn(`${MODULE_TITLE} | Traced rune placeholder reconciliation was rejected.`, result);
}

async function handleTracedRuneCombatUpdate(combat, changes) {
    if (!isRunesmithChangesEnabled()) return;
    const previous = tracedRuneCombatSnapshots.get(combat?.id) ?? null;
    const current = getTracedCombatSnapshot(combat);
    if (combat?.id) tracedRuneCombatSnapshots.set(combat.id, current);
    const advanced = Object.hasOwn(changes ?? {}, "turn") || Object.hasOwn(changes ?? {}, "round");
    if (advanced && isForwardTracedCombatTransition(previous, current) && game.user?.isGM && game.users?.activeGM === game.user) {
        const turnKey = getTracedRuneCombatTurnKey(combat.id, previous.round, previous.combatantId);
        if (turnKey) {
            const result = await executeAuthorityAsGM("processTracedRuneCombatTurn", {
                combatId: combat.id,
                sourceCombatantId: previous.combatantId,
                turnKey,
            }, { notify: false });
            if (!result?.ok && result?.code !== "invalid-combat-turn") {
                console.warn(`${MODULE_TITLE} | Traced rune combat expiry was rejected.`, result);
            }
        }
    }
    await requestTracedRuneCombatReconciliation(combat?.id);
    await handleRunesmithTurnStartReminders(combat);
    if (changes?.active === false || changes?.started === false) {
        presentTracedRuneCombatEndDialogs(combat?.id);
    }
}

function handleTracedRuneCombatantUpdate(combatant) {
    if (!isRunesmithChangesEnabled()) return;
    void requestTracedRuneCombatReconciliation(combatant?.combat?.id);
}

function selectTracedRuneCombatOwner(actor) {
    const ownerLevel = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
    return [...(game.users ?? [])]
        .filter((user) => user.active && !user.isGM && actor?.testUserPermission?.(user, ownerLevel))
        .sort((left, right) => left.id.localeCompare(right.id))[0] ?? null;
}

function presentTracedRuneCombatEndDialogs(combatId) {
    if (!isRunesmithChangesEnabled()) return;
    if (typeof combatId !== "string" || !combatId) return;
    for (const actor of game.actors ?? []) {
        if (!getRunesmithPrimaryClass(actor)) continue;
        const applications = getTracedCombatApplications(actor, combatId);
        if (!applications.length) continue;
        const owner = selectTracedRuneCombatOwner(actor);
        if (owner?.id !== game.user?.id) continue;
        const dialogKey = `${combatId}:${actor.uuid}`;
        if (tracedRuneCombatEndDialogs.has(dialogKey)) continue;
        tracedRuneCombatEndDialogs.add(dialogKey);
        openTracedRuneCombatEndDialog(actor, combatId, applications.map((application) => application.applicationId));
    }
}

function openTracedRuneCombatEndDialog(actor, combatId, applicationIds) {
    const Dialog = globalThis.Dialog;
    if (!Dialog) return;
    let decided = false;
    const resolve = async (operation) => {
        if (decided) return;
        decided = true;
        const result = await executeAuthorityAsGM(operation, {
            sourceActorUuid: actor.uuid,
            combatId,
            applicationIds,
        }, { notify: false });
        if (!result?.ok) console.warn(`${MODULE_TITLE} | Traced rune combat cleanup was rejected.`, result);
    };
    new Dialog({
        title: localizeModule("Runesmith.combatEnd.title"),
        content: `<p>${foundry.utils.escapeHTML(localizeModule("Runesmith.combatEnd.body", { name: actor.name }))}</p>`,
        buttons: {
            clear: {
                label: localizeModule("Runesmith.combatEnd.clear"),
                callback: () => { void resolve("clearTracedRunesAfterCombat"); },
            },
            keep: {
                label: localizeModule("Runesmith.combatEnd.keep"),
                callback: () => { void resolve("keepTracedRunesAfterCombat"); },
            },
        },
        default: "keep",
        close: () => { void resolve("keepTracedRunesAfterCombat"); },
    }).render(true);
}

function handleTracedRuneCombatDeleted(combat) {
    tracedRuneCombatSnapshots.delete(combat?.id);
    presentTracedRuneCombatEndDialogs(combat?.id);
}

function getRunicEntryInsertionPoint(root) {
    const spellcastingSelector = '[data-group="primary"][data-tab="spellcasting"]';
    const rootMatchesSpellcasting = Boolean(root.matches?.(spellcastingSelector));
    const descendantSpellcasting = root.querySelector(spellcastingSelector);
    const spellcastingTab = rootMatchesSpellcasting
        ? root
        : descendantSpellcasting;
    const knownSpellsPanel = spellcastingTab?.querySelector(
        ':scope > [data-panels] > [data-group="spell-collections"][data-tab="known-spells"]'
    ) ?? root.querySelector(
        '[data-group="primary"][data-tab="spellcasting"] [data-panels] > [data-group="spell-collections"][data-tab="known-spells"]'
    );
    if (!knownSpellsPanel) {
        debugRunicEntry("Insertion point lookup completed.", {
            rootMatchesSpellcasting,
            foundSpellcastingDescendant: Boolean(descendantSpellcasting),
            insertionPoint: null,
        });
        return null;
    }

    const addSpellcastingEntry = knownSpellsPanel.querySelector(
        'button[data-action="spellcasting-create"]'
    );
    if (!addSpellcastingEntry) {
        debugRunicEntry("Insertion point lookup completed.", {
            rootMatchesSpellcasting,
            foundSpellcastingDescendant: Boolean(descendantSpellcasting),
            insertionPoint: "known-spells-panel-without-create-button",
        });
        return null;
    }

    const spellcastingEntryList = knownSpellsPanel.querySelector(
        ':scope > ol.spellcastingEntry-list[data-foundry-list]'
    );

    debugRunicEntry("Insertion point lookup completed.", {
        rootMatchesSpellcasting,
        foundSpellcastingDescendant: Boolean(descendantSpellcasting),
        insertionPoint: spellcastingEntryList
            ? "known-spells-list"
            : "spellcasting-create-button",
    });
    return { knownSpellsPanel, addSpellcastingEntry, spellcastingEntryList };
}

function isRunicEntryEnabled(actor) {
    if (!isRunesmithChangesEnabled()) return false;
    return actor?.flags?.[MODULE_ID]?.runesmith?.entry?.enabled !== false;
}

function canManageRunicEntry(actor) {
    return Boolean(isRunesmithChangesEnabled() && getRunesmithPrimaryClass(actor) && actor?.isOwner);
}

function getRunicEntryFlagUpdate(enabled) {
    return {
        [`flags.${MODULE_ID}.runesmith.entry.enabled`]: enabled,
    };
}

function getRunicEntryClassDC(actor) {
    const classDC = actor?.system?.attributes?.classDC;
    const value = Number(classDC?.value);
    const rank = Number(classDC?.rank);
    const hasValue = Number.isFinite(value) && value > 0;
    const hasRank = Number.isInteger(rank) && rank >= 0 && rank <= 4;
    const proficiencySlug = ["untrained", "trained", "expert", "master", "legendary"][rank] ?? "untrained";

    if (!hasValue) {
        warnRunicEntryOnce("MissingClassDC", actor, "primary-class-dc");
    }

    return {
        value: hasValue ? value : null,
        hasValue,
        className: getRunesmithPrimaryClass(actor)?.name ?? "",
        proficiency: game.i18n.localize(
            `PF2E.ProficiencyLevel${hasRank ? rank : 0}`
        ),
        proficiencySlug,
    };
}

function getHideEmptyRunicLevels() {
    try {
        return Boolean(
            game.settings.get(MODULE_ID, RUNESMITH_HIDE_EMPTY_LEVELS_SETTING)
        );
    } catch {
        return false;
    }
}

function applyRunicEntryEmptyLevelVisibility(root, hideEmptyLevels) {
    root.classList.toggle(
        "olegs-qol-runic-entry--hide-empty-levels",
        hideEmptyLevels
    );

    const toggle = root.querySelector(
        `[data-olegs-qol-action="${RUNIC_ENTRY_ACTIONS.TOGGLE_EMPTY_LEVELS}"]`
    );
    if (!toggle) return;

    const label = localizeModule(
        hideEmptyLevels
            ? "Runesmith.showEmptyLevels"
            : "Runesmith.hideEmptyLevels"
    );
    toggle.setAttribute("aria-pressed", String(hideEmptyLevels));
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("title", label);

    const icon = toggle.querySelector("i");
    icon?.classList.toggle("fa-eye", !hideEmptyLevels);
    icon?.classList.toggle("fa-eye-slash", hideEmptyLevels);
}

function warnRunicEntryOnce(kind, actor, contentId, details = {}) {
    const actorId = actor?.id ?? "unknown";
    const key = `${kind}:${actorId}:${contentId}`;
    if (runicEntryWarnings.has(key)) return;

    if (runicEntryWarnings.size >= 500) {
        runicEntryWarnings.delete(runicEntryWarnings.values().next().value);
    }
    runicEntryWarnings.add(key);
    console.warn(`Oleg's QoL | ${kind} Runesmith repertoire content.`, {
        actorId,
        contentId,
        ...details,
    });
}

function getKnownRunicEntryGroups(actor, viewModel) {
    if (!viewModel?.registryAvailable) {
        console.error(
            "Oleg's QoL | Runesmith rune registry is unavailable for Runic Entry."
        );
        return {
            groups: RUNESMITH_LEVELS.map((level) => ({
                level,
                label: localizeModule(`Runesmith.level${level}`),
                records: [],
                count: 0,
                empty: true,
            })),
            current: 0,
            maximum:
                viewModel?.repertoire?.maximum ??
                getRunicRepertoireMaximum(actor) ??
                0,
            overLimit: false,
        };
    }

    for (const warning of viewModel.warnings) {
        if (warning.code === "known-rune-not-found") {
            warnRunicEntryOnce("Unknown", actor, warning.contentId);
        }
    }

    const groups = viewModel.repertoire.groups.map((group) => ({
        level: group.level,
        records: group.runes.map((viewRecord) => {
            const record = runeRegistry.get(viewRecord.contentId);
            const unavailable = !viewRecord.status.available;
            if (unavailable) {
                warnRunicEntryOnce("Unavailable", actor, record.contentId, {
                    actorLevel: viewModel.actorLevel,
                    runeLevel: record.level,
                });
            }
            const actions = new Map(
                viewRecord.actions.map((action) => [action.type, action])
            );
            const cooldown = viewRecord.status.reason === "diacritic-cooldown";
            return {
                ...record,
                viewModel: viewRecord,
                placement: viewRecord.placement,
                status: viewRecord.status,
                warnings: viewRecord.warnings,
                actions: viewRecord.actions,
                unavailable,
                isDiacritic: record.kind === "diacritic",
                traitsText: record.traits.join(", "),
                openSheetAria: localizeModule("Runesmith.openRuneSheetAria", {
                    name: record.name,
                }),
                sendCardAria: localizeModule("Runesmith.sendRuneToChatName", {
                    name: record.name,
                }),
                unavailableTitle: cooldown
                    ? localizeModule(`Runesmith.${viewRecord.status.cooldownUnavailableKey ?? "sunCooldownUnavailable"}`)
                    : localizeModule("Runesmith.runeUnavailableCurrentLevel"),
                unavailableAria: cooldown
                    ? localizeModule(`Runesmith.${viewRecord.status.cooldownUnavailableKey ?? "sunCooldownUnavailable"}`)
                    : localizeModule("Runesmith.lockedRuneAria", { level: record.level }),
                canEtch: actions.get(RUNIC_ENTRY_ACTIONS.ETCH)?.enabled ?? false,
                canTrace: actions.get(RUNIC_ENTRY_ACTIONS.TRACE)?.enabled ?? false,
                canClearCooldown: actions.get(RUNIC_ENTRY_ACTIONS.CLEAR_COOLDOWN)?.enabled ?? false,
                clearCooldownApplicationId: actions.get(RUNIC_ENTRY_ACTIONS.CLEAR_COOLDOWN)?.applicationId ?? null,
                isRuneSpecificControlsPilot: RUNE_SPECIFIC_ACTIONS_CONTENT_IDS.has(
                    record.contentId
                ),
                runeSpecificActions: getRunicEntryDescriptionActions(
                    actor,
                    record,
                    viewRecord.contentId
                ),
                etchUnavailableTitle: isRunesmithInActiveCombat(actor)
                    ? localizeModule("Runesmith.combatUnavailable")
                    : localizeModule("Runesmith.runeUnavailableCurrentLevel"),
                descriptionId: `olegs-qol-rune-description-${record.documentId}`,
            };
        }),
    })).map((group) => {
        const count = group.records.length;
        return {
            ...group,
            empty: count === 0,
            label: localizeModule(`Runesmith.level${group.level}`),
            count,
        };
    });
    return {
        groups,
        current: viewModel.repertoire.current,
        maximum: viewModel.repertoire.maximum,
        overLimit: viewModel.repertoire.overLimit,
    };
}

function updateRunicEntryEtchAvailability(actor) {
    const sheet = runicEntrySheets.get(actor?.uuid);
    const root = getApplicationElement(sheet?.element)?.querySelector?.(".olegs-qol-runic-entry");
    if (!root) return;
    root.querySelectorAll("[data-olegs-qol-etch-rune]").forEach((button) => {
        const record = runeRegistry.get(button.dataset.olegsQolContentId);
        const enabled = canEtchRunesmithRune(actor, record);
        button.disabled = !enabled;
        button.title = enabled ? "" : localizeModule(
            isRunesmithInActiveCombat(actor)
                ? "Runesmith.combatUnavailable"
                : "Runesmith.runeUnavailableCurrentLevel"
        );
    });
}

function decorateNeshInvocationButtons(root, applications) {
    const neshApplicationIds = new Set(applications
        .filter((application) => application?.isNeshReaction)
        .map((application) => application.applicationId));
    if (!neshApplicationIds.size) return;
    for (const row of root.querySelectorAll("[data-rune-application]")) {
        if (!neshApplicationIds.has(row.dataset.runeApplication)) continue;
        const invoke = row.querySelector("[data-olegs-qol-invoke-rune]");
        if (!(invoke instanceof HTMLElement) || invoke.querySelector(".action-glyph")) continue;
        const glyph = document.createElement("span");
        glyph.className = "action-glyph";
        glyph.setAttribute("aria-hidden", "true");
        glyph.textContent = "R";
        invoke.prepend(glyph);
    }
}

async function refreshRunicEntryForActor(actor) {
    if (!isRunesmithChangesEnabled()) return;
    const sheet = runicEntrySheets.get(actor?.uuid);
    const sheetRoot = getApplicationElement(sheet?.element);
    if (!sheet || !sheetRoot) return;
    await injectRunicEntry(sheet, sheetRoot);
}

function confirmRunicEntryRemoval() {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) return Promise.resolve(false);

    return new Promise((resolve) => {
        let completed = false;
        const finish = (confirmed) => {
            if (completed) return;
            completed = true;
            resolve(confirmed);
        };
        new DialogClass({
            title: localizeModule("Runesmith.removeRunicEntryConfirmTitle"),
            content: `<p>${escapeHtml(localizeModule("Runesmith.removeRunicEntryConfirmText"))}</p>`,
            buttons: {
                remove: {
                    icon: '<i class="fa-solid fa-trash"></i>',
                    label: localizeModule("Runesmith.removeRunicEntry"),
                    callback: () => finish(true),
                },
                cancel: {
                    label: localizeModule("common.cancel"),
                    callback: () => finish(false),
                },
            },
            default: "cancel",
            close: () => finish(false),
        }).render(true);
    });
}

function refreshRunicEntryCombatState() {
    if (!isRunesmithChangesEnabled()) return;
    for (const [actorUuid, sheet] of runicEntrySheets) {
        const actor = sheet?.actor;
        if (!actor || actor.uuid !== actorUuid || !getApplicationElement(sheet.element)?.isConnected) {
            runicEntrySheets.delete(actorUuid);
            continue;
        }
        updateRunicEntryEtchAvailability(actor);
    }
}

async function handleRunesmithTurnStartReminders(combat) {
    if (!isRunesmithChangesEnabled()) return;
    if (!game.user?.isGM || game.users?.activeGM !== game.user || !combat?.started || combat.active === false) return;
    const combatant = combat.combatant ?? combat.turns?.[combat.turn] ?? null;
    const round = Number(combat.round);
    const turn = Number(combat.turn);
    if (!combatant?.actor?.uuid || !Number.isInteger(round) || !Number.isInteger(turn) || turn < 0) return;
    const oljinexEffects = getOljinexInvocationEffects(combatant.actor);
    if (oljinexEffects.length) {
        // One key per actor turn intentionally coalesces multiple Oljinex
        // Effects on the same creature into one reminder.
        const reminderKey = `${combat.id}:${round}:${turn}:${combatant.id}:oljinex:turn-start`;
        if (!pendingOljinexTurnReminders.has(reminderKey)) {
            pendingOljinexTurnReminders.add(reminderKey);
            try {
                await executeAuthorityAsGM("postOljinexTurnReminder", {
                    targetActorUuid: combatant.actor.uuid,
                    combatId: combat.id,
                    round,
                    turn,
                    combatantId: combatant.id,
                    reminderKey,
                }, { notify: false });
            } catch (error) {
                console.error("Oleg's QoL | Failed to post Oljinex turn reminder.", { reminderKey, error });
            } finally {
                pendingOljinexTurnReminders.delete(reminderKey);
            }
        }
    }
    for (const sourceActor of game.actors ?? []) {
        if (!getRunesmithPrimaryClass(sourceActor)) continue;
        for (const placement of ["etched", "traced"]) {
            const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
            for (const application of Array.isArray(applications) ? applications : []) {
                if (application?.contentId === RANSHU_CONTENT_ID && application?.bearerActorUuid === combatant.actor.uuid && typeof application.applicationId === "string") {
                    const reminderKey = `${combat.id}:${round}:${turn}:${combatant.id}:${application.applicationId}:turn-start`;
                    if (pendingRanshuTurnReminders.has(reminderKey)) continue;
                    pendingRanshuTurnReminders.add(reminderKey);
                    try {
                        await executeAuthorityAsGM("postRanshuTurnReminder", {
                            sourceActorUuid: sourceActor.uuid,
                            applicationId: application.applicationId,
                            combatId: combat.id,
                            round,
                            turn,
                            combatantId: combatant.id,
                            reminderKey,
                        }, { notify: false });
                    } catch (error) {
                        console.error("Oleg's QoL | Failed to post Ranshu turn reminder.", { reminderKey, error });
                    } finally { pendingRanshuTurnReminders.delete(reminderKey); }
                }
                if (application?.contentId === LYSKEL_CONTENT_ID && application?.bearerActorUuid === combatant.actor.uuid && typeof application.applicationId === "string") {
                    const reminderKey = `${combat.id}:${round}:${turn}:${combatant.id}:${application.applicationId}:turn-start`;
                    if (!pendingLyskelTurnReminders.has(reminderKey)) {
                        pendingLyskelTurnReminders.add(reminderKey);
                        try {
                            await executeAuthorityAsGM("postLyskelTurnReminder", {
                                sourceActorUuid: sourceActor.uuid,
                                applicationId: application.applicationId,
                                combatId: combat.id,
                                round,
                                turn,
                                combatantId: combatant.id,
                                reminderKey,
                            }, { notify: false });
                        } catch (error) {
                            console.error("Oleg's QoL | Failed to post Lyskel turn reminder.", { reminderKey, error });
                        } finally { pendingLyskelTurnReminders.delete(reminderKey); }
                    }
                }
                if (application?.contentId === ZOHK_CONTENT_ID && application?.bearerActorUuid === combatant.actor.uuid && typeof application.applicationId === "string") {
                    // A bearer may carry more than one Zohk application, but
                    // the conditional movement reminder belongs to its turn,
                    // not to each individual rune application.
                    const reminderKey = `${combat.id}:${round}:${turn}:${combatant.id}:zohk:turn-start`;
                    if (!pendingZohkTurnReminders.has(reminderKey)) {
                        pendingZohkTurnReminders.add(reminderKey);
                        try {
                            await executeAuthorityAsGM("postZohkTurnReminder", {
                                sourceActorUuid: sourceActor.uuid, applicationId: application.applicationId,
                                combatId: combat.id, round, turn, combatantId: combatant.id, reminderKey,
                            }, { notify: false });
                        } catch (error) {
                            console.error("Oleg's QoL | Failed to post Zohk turn reminder.", { reminderKey, error });
                        } finally { pendingZohkTurnReminders.delete(reminderKey); }
                    }
                }
                if (application?.contentId !== CAMONICA_CONTENT_ID || application?.bearerActorUuid !== combatant.actor.uuid || typeof application.applicationId !== "string") continue;
                // Deliberately omit turn and combatant from this key: a bearer
                // with an additional turn still receives only one reminder for
                // this application in the current round.
                const camonicaReminderKey = `${combat.id}:${round}:${application.applicationId}:turn-start`;
                if (pendingCamonicaTurnReminders.has(camonicaReminderKey)) continue;
                pendingCamonicaTurnReminders.add(camonicaReminderKey);
                try {
                    await executeAuthorityAsGM("postCamonicaTurnReminder", {
                        sourceActorUuid: sourceActor.uuid,
                        applicationId: application.applicationId,
                        combatId: combat.id,
                        round,
                        turn,
                        combatantId: combatant.id,
                        reminderKey: camonicaReminderKey,
                    }, { notify: false });
                } catch (error) {
                    console.error("Oleg's QoL | Failed to post Camonica turn reminder.", { reminderKey: camonicaReminderKey, error });
                } finally { pendingCamonicaTurnReminders.delete(camonicaReminderKey); }
            }
        }
    }
}

function getEsvadirInvocationData(sourceActor) {
    const level = Number(getRunesmithCharacterLevel(sourceActor));
    const dc = getRunicEntryClassDC(sourceActor).value;
    if (!Number.isInteger(level) || level < 1 || level > 20 || !Number.isInteger(dc) || dc < 1) return null;
    const dice = Math.ceil(level / 2);
    return { dc, dice, formula: `${dice}d8[slashing]`, displayFormula: `${dice}d8` };
}

function getEsvadirRecord(runeUuid = null) {
    const record = runeRegistry.get(ESVADIR_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getRehgogRecord(runeUuid = null) {
    const record = runeRegistry.get(REHGOG_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getMarssylRecord(runeUuid = null) {
    const record = runeRegistry.get(MARSSYL_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getMarssylInvocationData(sourceActor) {
    const dc = Number(getRunicEntryClassDC(sourceActor)?.value);
    return Number.isInteger(dc) && dc > 0 ? { dc } : null;
}

function getMarssylRepertoireSaveButton({ sourceActor, record }) {
    const data = getMarssylInvocationData(sourceActor);
    if (!data) throw new Error("Marssyl invocation data is unavailable.");
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"`;
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--repertoire"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} ${attributes}>${escapeHtml(localizeModule("Runesmith.marssylFortitudeSaveButton", { dc: data.dc }))}</button></div>`;
}

async function runMarssylRepertoireSaveAction({ sourceActorUuid, runeUuid }) {
    if (!isRunesmithChangesEnabled() || typeof sourceActorUuid !== "string") return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    if (!getRunesmithPrimaryClass(sourceActor) || !getMarssylRecord(runeUuid) || !getMarssylInvocationData(sourceActor)) {
        ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable"));
        return;
    }
    await postManualSavingThrowLink({ sourceActor, data: getMarssylInvocationData(sourceActor), type: "fortitude", basic: false });
}

async function createMarssylInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    const marssylDescription = await TextEditor.enrichHTML(localizeModule("Runesmith.marssylInvocationDescription"), {
        relativeTo: sourceActor, rollData: sourceActor?.getRollData?.() ?? {},
    });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${marssylDescription}${placement === "repertoire" ? getMarssylRepertoireSaveButton({ sourceActor, record }) : ""}</article>`,
        flags: { [MODULE_ID]: {
            [MARSSYL_INVOCATION_FLAG]: invocation ? { ...invocation, runeUuid: record.uuid, contentId: record.contentId } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null },
        } },
    });
}

async function getRehgogInvocationDescription(sourceActor) {
    return await TextEditor.enrichHTML(localizeModule("Runesmith.rehgogInvocationDescription"), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
}

async function createRehgogInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${await getRehgogInvocationDescription(sourceActor)}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content,
        flags: { [MODULE_ID]: {
            [REHGOG_INVOCATION_FLAG]: invocation ? { ...invocation, runeUuid: record.uuid, contentId: record.contentId } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null },
        } },
    });
}

function getRanshuInvocationData(sourceActor) {
    const level = Number(getRunesmithCharacterLevel(sourceActor));
    const dc = getRunicEntryClassDC(sourceActor).value;
    if (!Number.isInteger(level) || level < 1 || level > 20 || !Number.isInteger(dc) || dc < 1) return null;
    const dice = Math.ceil(level / 2);
    return { dc, dice, formula: `${dice}d8[electricity]`, displayFormula: `${dice}d8` };
}

function getRanshuRecord(runeUuid = null) {
    const record = runeRegistry.get(RANSHU_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getAstilluRecord(runeUuid = null) {
    const record = runeRegistry.get(ASTILLU_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getFeikrisInvocationData(sourceActor) {
    const dc = Number(getRunicEntryClassDC(sourceActor)?.value);
    return Number.isInteger(dc) && dc > 0 ? { dc } : null;
}

function getFeikrisRecord(runeUuid = null) {
    const record = runeRegistry.get(FEIKRIS_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function captureJurrozCombatSnapshot(combat) {
    if (combat?.id) jurrozCombatSnapshots.set(combat.id, getTracedCombatSnapshot(combat));
}

function getJurrozInvocationEffects() {
    const actors = new Map([...(game.actors ?? [])].map((actor) => [actor.uuid, actor]));
    for (const scene of game.scenes ?? []) for (const token of scene.tokens ?? []) if (token.actor) actors.set(token.actor.uuid, token.actor);
    for (const combat of game.combats ?? []) for (const combatant of combat.combatants ?? []) if (combatant.actor) actors.set(combatant.actor.uuid, combatant.actor);
    return [...actors.values()].flatMap((actor) => [...(actor.items ?? [])].filter((effect) =>
        effect?.type === "effect" && effect.flags?.[MODULE_ID]?.[JURROZ_INVOCATION_EFFECT_FLAG]?.state === "applied"));
}

async function handleJurrozInvocationEffectCombatUpdate(combat, changes) {
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    const previous = jurrozCombatSnapshots.get(combat?.id) ?? null;
    const current = getTracedCombatSnapshot(combat);
    if (combat?.id) jurrozCombatSnapshots.set(combat.id, current);
    if (changes?.active === false || changes?.started === false) {
        for (const effect of getJurrozInvocationEffects()) {
            const lifecycle = effect.flags?.[MODULE_ID]?.[JURROZ_INVOCATION_EFFECT_FLAG]?.lifecycle;
            if (lifecycle?.combatId === combat.id) await effect.delete();
        }
        return;
    }
    if (!(Object.hasOwn(changes ?? {}, "turn") || Object.hasOwn(changes ?? {}, "round")) || !isForwardTracedCombatTransition(previous, current)) return;
    for (const effect of getJurrozInvocationEffects()) {
        const data = effect.flags?.[MODULE_ID]?.[JURROZ_INVOCATION_EFFECT_FLAG];
        const lifecycle = data?.lifecycle;
        if (lifecycle?.combatId !== combat.id || lifecycle.sourceCombatantId !== previous.combatantId) continue;
        const remainingTurnEnds = Math.max(0, Number(lifecycle.remainingTurnEnds) - 1);
        if (remainingTurnEnds === 0) await effect.delete();
        else await effect.update({ [`flags.${MODULE_ID}.${JURROZ_INVOCATION_EFFECT_FLAG}.lifecycle.remainingTurnEnds`]: remainingTurnEnds });
    }
}

function handleJurrozAttackMessage(message, _options, userId) {
    const context = message?.flags?.pf2e?.context;
    if (context?.type !== "attack-roll" || context?.action !== "strike" || userId !== game.user?.id ||
        message?.author?.id !== game.user?.id || pendingJurrozAttackMessages.has(message?.id)) return;
    pendingJurrozAttackMessages.add(message.id);
    void executeAuthorityAsGM("applyJurrozOffGuard", { messageId: message.id }, { notify: false })
        .catch((error) => console.error("Oleg's QoL | Jurroz Strike response failed.", error))
        .finally(() => pendingJurrozAttackMessages.delete(message.id));
}

function handleJurrozInvocationEffectCreated(effect, _options, userId) {
    const data = effect?.flags?.[MODULE_ID]?.[JURROZ_INVOCATION_EFFECT_FLAG];
    if (!effect?.isEmbedded || effect.parent?.documentName !== "Actor" || data?.state !== "template" ||
        effect.parent.uuid === data?.bearerActorUuid || userId !== game.user?.id) return;
    void executeAuthorityAsGM("configureJurrozInvocationEffect", { effectUuid: effect.uuid }, { notify: false })
        .catch((error) => console.error("Oleg's QoL | Jurroz invocation Effect configuration failed.", error));
}

function getJurrozRecord(runeUuid = null) {
    const record = runeRegistry.get(JURROZ_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getSertumRecord(runeUuid = null) {
    const record = runeRegistry.get(SERTUM_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getTilusRecord(runeUuid = null) {
    const record = runeRegistry.get(TILUS_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getPluunaRecord(runeUuid = null) {
    const record = runeRegistry.get(PLUUNA_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getLedriaRecord(runeUuid = null) {
    const record = runeRegistry.get(LEDRIA_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getIchelsuRecord(runeUuid = null) {
    const record = runeRegistry.get(ICHELSU_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

async function getSertumInvocationDescription(sourceActor) {
    return TextEditor.enrichHTML(localizeModule("Runesmith.sertumInvocationDescription"), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
}

async function createAstilluInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    const description = await TextEditor.enrichHTML(localizeModule("Runesmith.astilluInvocationDescription"), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}</article>`,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

function getRunicSpecificActionAttributes(record, action) {
    const type = {
        save: RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        damage: RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
        template: RUNIC_ENTRY_ACTIONS.RUNE_TEMPLATE,
        effect: RUNIC_ENTRY_ACTIONS.RUNE_EFFECT,
    }[action];
    if (!type || typeof record?.contentId !== "string") return "";
    return `data-olegs-qol-action="${type}" data-olegs-qol-content-id="${escapeHtml(record.contentId)}" data-olegs-qol-placement="repertoire"`;
}

function getRunicActionDescriptorPresentation({ layout, data, saveActionLabel, damageActionLabel, damageType, fallbackSaveLabel, fallbackDamageLabel, baseDamageType = null, modifier = null, includeDamageTypeInValue = true }) {
    const damagePresentation = typeof baseDamageType === "string"
        ? getInvocationDamagePresentation({ formula: data.formula, displayFormula: data.displayFormula, damageType: baseDamageType, modifier })
        : null;
    const resolvedData = damagePresentation ? { ...data, displayFormula: damagePresentation.displayFormula } : data;
    const resolvedDamageType = damagePresentation ? localizeInvocationDamageType(damagePresentation.damageType) : damageType;
    const resolvedFallbackDamageLabel = damagePresentation
        ? getInvocationDamageButtonLabel({ data, baseDamageType, fallbackLabel: fallbackDamageLabel, modifier })
        : fallbackDamageLabel;
    if (!(["repertoire", "rune-card"].includes(layout))) {
        return { saveLabel: fallbackSaveLabel, damageLabel: resolvedFallbackDamageLabel };
    }
    const format = (label, value) => localizeModule("Runesmith.runicActionWithValue", { label, value });
    return {
        saveLabel: format(saveActionLabel, localizeModule("Runesmith.runicActionSaveDC", { dc: data.dc })),
        damageLabel: format(damageActionLabel, includeDamageTypeInValue
            ? localizeModule("Runesmith.runicActionDamageFormula", {
                formula: resolvedData.displayFormula,
                damageType: resolvedDamageType,
            })
            : resolvedData.displayFormula),
    };
}

function getRunesmithDocumentLink(uuid, label) {
    if (typeof uuid !== "string" || !uuid.startsWith("Compendium.") || typeof label !== "string" || !label) {
        throw new Error("Runesmith document link is unavailable.");
    }
    return `@UUID[${uuid}]{${label}}`;
}

function getFeikrisActionButtons({ sourceActor, bearerActor = sourceActor, record, saveMode = "dialog", layout = "repertoire" }) {
    const data = getFeikrisInvocationData(sourceActor);
    if (!data) throw new Error("Feikris invocation data is unavailable.");
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-template-actor-uuid="${escapeHtml(bearerActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"`;
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-feikris-save-mode="${escapeHtml(saveMode)}" ${attributes}>${escapeHtml(localizeModule("Runesmith.feikrisFortitudeSaveButton", { dc: data.dc }))}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "template")} ${attributes}>${escapeHtml(localizeModule("Runesmith.feikrisEmanationButton"))}</button></div>`;
}

async function createFeikrisInvocationMessage({ sourceActor, bearerActor = sourceActor, record, placement = "repertoire", applicationId = null }) {
    if (!getFeikrisInvocationData(sourceActor)) throw new Error("Feikris invocation data is unavailable.");
    const description = await TextEditor.enrichHTML(localizeModule("Runesmith.feikrisInvocationDescription"), {
        relativeTo: bearerActor,
        rollData: bearerActor?.getRollData?.() ?? {},
    });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}${getFeikrisActionButtons({ sourceActor, bearerActor, record })}</article>`,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

async function getJurrozInvocationDescription({ sourceActor, templateEffect = null }) {
    // Application-backed Invokes point to their bearer-linked copy. A free
    // repertoire Invoke remains informational but still exposes the pack
    // Effect through the same clickable/drag-enabled presentation.
    const effectUuid = templateEffect?.uuid ?? JURROZ_INVOCATION_EFFECT_TEMPLATE_UUID;
    const effectLink = getRunesmithDocumentLink(effectUuid, localizeModule("Runesmith.jurrozInvocationEffectName"));
    return TextEditor.enrichHTML(localizeModule("Runesmith.jurrozInvocationDescription")
        .replace("[[jurroz-invocation-effect-link]]", effectLink), {
        relativeTo: sourceActor, rollData: sourceActor?.getRollData?.() ?? {},
    });
}

async function createJurrozInvocationMessage({ sourceActor, bearerActor = sourceActor, record, placement = "repertoire", applicationId = null, templateEffect = null }) {
    const description = await getJurrozInvocationDescription({ sourceActor, templateEffect });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}</article>`,
        flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId } } },
    });
}

async function rollFeikrisFortitudeSave({ sourceActor }) {
    const data = getFeikrisInvocationData(sourceActor);
    if (!data) throw new Error("Feikris invocation data is unavailable.");
    const actors = getRanshuManualSaveActors();
    if (!actors.length) {
        ui.notifications.info(game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected"));
        return;
    }
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("fortitude") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) {
            ui.notifications.info(localizeModule("Runesmith.feikrisSaveUnavailable"));
            continue;
        }
        await statistic.roll({
            dc: { value: data.dc, label: localizeModule("Runesmith.feikrisFortitudeSaveButton", { dc: data.dc }) },
            origin: sourceActor,
            skipDialog: false,
        });
    }
}

async function postFeikrisManualSaveLink({ sourceActor }) {
    const data = getFeikrisInvocationData(sourceActor);
    if (!data) throw new Error("Feikris invocation data is unavailable.");
    return postManualSavingThrowLink({ sourceActor, data, type: "fortitude", basic: false });
}

async function placeRunesmithEmanation({ bearerActor, name, bearerTokenRequiredKey }) {
    if (bearerActor?.documentName !== "Actor") throw new Error("Runesmith template bearer is unavailable.");
    const bearerToken = canvas.tokens?.placeables?.find((token) => token.actor?.uuid === bearerActor.uuid) ?? null;
    const scene = bearerToken?.document?.parent ?? canvas.scene ?? null;
    const gridSize = Number(scene?.grid?.size ?? canvas.grid?.size);
    const gridDistance = Number(scene?.grid?.distance ?? canvas.grid?.distance);
    if (!bearerToken || scene?.documentName !== "Scene" || !Number.isFinite(gridSize) || gridSize <= 0 ||
        !Number.isFinite(gridDistance) || gridDistance <= 0 ||
        typeof canvas.regions?.placeRegion !== "function") {
        ui.notifications.error(localizeModule(bearerTokenRequiredKey));
        return;
    }
    const source = {
        name: localizeModule(name),
        color: game.user?.color?.toString() ?? "#000000",
        // Foundry V14 stores the UI's "True Shapes" setting as "shapes".
        highlightMode: "shapes",
        displayMeasurements: true,
        ownership: { [game.user.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER },
        visibility: CONST.REGION_VISIBILITY.ALWAYS,
        shapes: [{
            type: "emanation",
            // Keep the area source at one grid space, even for a Large bearer.
            base: { type: "token", x: bearerToken.x, y: bearerToken.y, width: 1, height: 1, shape: 4, hole: false },
            // Region data stores the radius in pixels; the Region UI derives
            // its linked Grid Units field from the scene grid.
            radius: (15 * gridSize) / gridDistance,
            hole: false,
            gridBased: true,
            x: bearerToken.center.x,
            y: bearerToken.center.y,
        }],
        flags: { pf2e: { areaShape: "emanation", origin: { actor: bearerActor.uuid, traits: [] } } },
    };
    return canvas.regions.placeRegion(source);
}

function placeFeikrisEmanation({ bearerActor }) {
    return placeRunesmithEmanation({
        bearerActor,
        name: "Runesmith.feikrisEmanationButton",
        bearerTokenRequiredKey: "Runesmith.feikrisBearerTokenRequired",
    });
}

async function runEnManualEmanation({ messageId, sourceActorUuid, bearerActorUuid, contentId, placement, applicationId }) {
    if (!isRunesmithChangesEnabled() || !isEnCompatibleDamageRuneContentId(contentId) ||
        !["etched", "traced"].includes(placement) ||
        ![messageId, sourceActorUuid, bearerActorUuid, applicationId].every((value) => typeof value === "string" && value)) {
        throw new Error("En emanation is unavailable.");
    }
    const message = game.messages?.get(messageId) ?? null;
    const invocation = message?.flags?.[MODULE_ID]?.runesmithInvoke ?? null;
    if (invocation?.en !== true || invocation.sourceActorUuid !== sourceActorUuid ||
        invocation.enBearerActorUuid !== bearerActorUuid || invocation.contentId !== contentId ||
        invocation.placement !== placement || invocation.applicationId !== applicationId) {
        throw new Error("En emanation is unavailable.");
    }
    const [sourceActor, bearerActor] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(bearerActorUuid)]);
    if (!getRunesmithPrimaryClass(sourceActor) || bearerActor?.documentName !== "Actor" ||
        !(game.user?.isGM || sourceActor?.isOwner)) {
        throw new Error("En emanation is unavailable.");
    }
    return placeRunesmithEmanation({
        bearerActor,
        name: "Runesmith.enEmanationButton",
        bearerTokenRequiredKey: "Runesmith.enBearerTokenRequired",
    });
}

async function runFeikrisManualAction({ sourceActorUuid, bearerActorUuid, runeUuid, action, saveMode = null }) {
    if (!isRunesmithChangesEnabled() || !["save", "template"].includes(action) ||
        ![sourceActorUuid, bearerActorUuid, runeUuid].every((value) => typeof value === "string" && value)) return;
    const [sourceActor, bearerActor] = await Promise.all([fromUuid(sourceActorUuid), fromUuid(bearerActorUuid)]);
    if (!getRunesmithPrimaryClass(sourceActor) || bearerActor?.documentName !== "Actor" || !(game.user?.isGM || sourceActor?.isOwner)) {
        ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable"));
        return;
    }
    await runeRegistry.initialize();
    if (!getFeikrisRecord(runeUuid) || !getFeikrisInvocationData(sourceActor)) {
        ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable"));
        return;
    }
    try {
        if (action === "save") {
            if (saveMode === "inline") await postFeikrisManualSaveLink({ sourceActor });
            else await rollFeikrisFortitudeSave({ sourceActor });
        } else await placeFeikrisEmanation({ bearerActor });
    } catch (error) {
        console.error("Oleg's QoL | Failed to run Feikris invocation action.", error);
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

async function requestFeikrisTracedEffectSynchronization(actor) {
    if (!isRunesmithChangesEnabled()) return;
    const applicationIds = (actor?.flags?.[MODULE_ID]?.runesmith?.applications?.traced ?? [])
        .filter((application) => application?.contentId === FEIKRIS_CONTENT_ID && typeof application.applicationId === "string")
        .map((application) => application.applicationId);
    for (const applicationId of applicationIds) {
        await executeAuthorityAsGM("synchronizeTracedRunePlaceholder", {
            sourceActorUuid: actor.uuid,
            applicationId,
        }, { notify: false });
    }
}

async function createSertumInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${await getSertumInvocationDescription(sourceActor)}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

async function getTilusInvocationDescription(sourceActor) {
    return TextEditor.enrichHTML(localizeModule("Runesmith.tilusInvocationDescription"), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
}

async function createTilusInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${await getTilusInvocationDescription(sourceActor)}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

function getPluunaInvocationData(sourceActor) {
    const dc = Number(getRunicEntryClassDC(sourceActor)?.value);
    return Number.isInteger(dc) && dc > 0 ? { dc } : null;
}

async function getPluunaInvocationDescription(sourceActor) {
    const effectLink = getRunesmithDocumentLink(PLUUNA_DAZZLED_EFFECT_UUID, localizeModule("Runesmith.pluunaDazzledName"));
    const description = localizeModule("Runesmith.pluunaInvocationDescription")
        .replace("[[pluuna-dazzled-effect-link]]", effectLink);
    return TextEditor.enrichHTML(description, {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
}

async function createPluunaInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    if (!getPluunaInvocationData(sourceActor)) throw new Error("Pluuna invocation data is unavailable.");
    const description = await getPluunaInvocationDescription(sourceActor);
    const actions = getAtrylActionButtons({
        sourceActor,
        record,
        saveMode: "dialog",
        layout: "repertoire",
        includeDamage: false,
        saveLabelKey: "Runesmith.pluunaFortitudeSaveButton",
        saveLabelMultiline: true,
    });
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}${actions}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

async function createLedriaInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    const description = await TextEditor.enrichHTML(localizeModule("Runesmith.ledriaInvocationDescription"), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

async function createIchelsuInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    const description = await TextEditor.enrichHTML(localizeModule("Runesmith.ichelsuInvocationDescription"), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}</article>`,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

function confirmIchelsuFobSelfEffect() {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) {
        ui.notifications.error(localizeModule("common.dialogUnavailable"));
        return Promise.resolve(false);
    }
    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };
        new DialogClass({
            title: localizeModule("Runesmith.fobIchelsuConfirmTitle"),
            content: `<p>${escapeHtml(localizeModule("Runesmith.fobIchelsuConfirm"))}</p>`,
            buttons: {
                yes: { icon: '<i class="fa-solid fa-check"></i>', label: localizeModule("common.yes"), callback: () => finish(true) },
                no: { icon: '<i class="fa-solid fa-xmark"></i>', label: localizeModule("common.no"), callback: () => finish(false) },
            },
            default: "no",
            close: () => finish(false),
        }).render(true);
    });
}

async function createUlgatusInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    const resistance = getUlgatusResistance(sourceActor);
    const effectLink = getRunesmithDocumentLink(getUlgatusInvocationEffectTemplateUuid(sourceActor), localizeModule("Runesmith.ulgatusInvocationEffectName"));
    const rawDescription = localizeModule("Runesmith.ulgatusInvocationDescription", { resistance })
        .replace("[[ulgatus-invocation-effect-link]]", effectLink);
    const description = await TextEditor.enrichHTML(rawDescription, {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}</article>`,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId },
        } },
    });
}

async function createHoltrikInvocationMessage({ sourceActor, record, placement = "repertoire" }) {
    const description = await TextEditor.enrichHTML(localizeModule("Runesmith.holtrikInvocationDescription"), {
        relativeTo: sourceActor,
        rollData: sourceActor?.getRollData?.() ?? {},
    });
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: null },
        } },
    });
}

async function createOljinexInvocationMessage({ sourceActor, record, placement = "repertoire" }) {
    const description = await getOljinexInvocationDescription("Runesmith.oljinexInvocationDescription", { sourceActor });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}</article>`,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: null },
        } },
    });
}

function ranshuInvocationMarker(invocationId) {
    return `${RANSHU_INVOCATION_OPTION_PREFIX}${invocationId}`;
}

async function getRuneInvocationExcerpt(record, sourceActor) {
    const document = await fromUuid(record?.uuid);
    const rawDescription = document?.system?.description?.value;
    if (document?.documentName !== "Item" || typeof rawDescription !== "string") return "";
    const container = globalThis.document?.createElement?.("div");
    if (!container) return "";
    container.innerHTML = rawDescription;
    const paragraphs = [...container.querySelectorAll("p")];
    const label = localizeModule("Runesmith.invocation").trim().toLocaleLowerCase();
    const start = paragraphs.findIndex((paragraph) => paragraph.querySelector("strong")?.textContent?.trim().toLocaleLowerCase() === label);
    if (start < 0) return "";
    const excerpt = paragraphs.slice(start, start + 2).map((paragraph) => paragraph.outerHTML).join("");
    return TextEditor.enrichHTML(excerpt, {
        relativeTo: document,
        rollData: sourceActor?.getRollData?.() ?? document.getRollData?.() ?? {},
    });
}

function getRanshuActionButtons({ sourceActor, record, invocationId = null, saveMode, targetCanSave = true, layout = "chat", modifier = null }) {
    const data = getRanshuInvocationData(sourceActor);
    if (!data) throw new Error("Ranshu invocation data is unavailable.");
    const invocationAttribute = typeof invocationId === "string" && invocationId ? ` data-olegs-qol-ranshu-invocation-id="${escapeHtml(invocationId)}"` : "";
    const saveLabel = localizeModule("Runesmith.ranshuFortitudeSaveButton", { dc: data.dc });
    const damageLabel = getInvocationDamageButtonLabel({ data, baseDamageType: "electricity", fallbackLabel: localizeModule("Runesmith.ranshuInvokeDamage", { formula: data.displayFormula }), modifier });
    const disabled = targetCanSave ? "" : " disabled";
    const dataAttributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${invocationAttribute}`;
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)} olegs-qol-ranshu-actions"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-ranshu-save-mode="${escapeHtml(saveMode)}" ${dataAttributes}${disabled}>${escapeHtml(saveLabel)}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${dataAttributes}>${escapeHtml(damageLabel)}</button></div>`;
}

async function createRanshuInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    const data = getRanshuInvocationData(sourceActor);
    if (!data) throw new Error("Ranshu invocation data is unavailable.");
    const targetCanSave = !invocation || Boolean(invocation.targetActorUuid);
    const unavailable = invocation && !targetCanSave ? `<p class="hint">${escapeHtml(localizeModule("Runesmith.ranshuSaveUnavailable"))}</p>` : "";
    const invocationExcerpt = await getRuneInvocationExcerpt(record, sourceActor);
    const fallback = `<p><strong>${escapeHtml(localizeModule("Runesmith.invocation"))}</strong></p><p>${escapeHtml(localizeModule("Runesmith.ranshuInvocationLevel"))}</p>`;
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${invocationExcerpt || fallback}${unavailable}${getRanshuActionButtons({ sourceActor, record, invocationId: invocation?.invocationId ?? null, saveMode: "dialog", targetCanSave, modifier: invocation?.diacriticModifier ?? null })}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content,
        flags: { [MODULE_ID]: {
            [RANSHU_INVOCATION_FLAG]: invocation ? { ...invocation, runeUuid: record.uuid, contentId: record.contentId, processed: false } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null, diacriticModifier: invocation?.diacriticModifier ?? null },
        } },
    });
}

async function postRanshuManualSaveLink({ sourceActor }) {
    const data = getRanshuInvocationData(sourceActor);
    if (!data) throw new Error("Ranshu invocation data is unavailable.");
    const content = await TextEditor.enrichHTML(`@Check[type:fortitude|dc:${data.dc}|basic:true]`, { rollData: sourceActor.getRollData?.() ?? {} });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content });
}

function getRanshuManualSaveActors() {
    const actors = new Map();
    for (const token of canvas?.tokens?.controlled ?? []) {
        const actor = token?.actor ?? null;
        if (actor && (game.user?.isGM || actor.isOwner)) actors.set(actor.uuid, actor);
    }
    return [...actors.values()];
}

async function openRanshuSaveDialog({ sourceActor, targetActor = null, invocationId = null, modifier = null }) {
    const data = getRanshuInvocationData(sourceActor);
    const actors = targetActor ? [targetActor] : getRanshuManualSaveActors();
    if (!data || !actors.length) {
        ui.notifications.info(targetActor ? localizeModule("Runesmith.ranshuSaveUnavailable") : game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected"));
        return;
    }
    const options = ["basic", invocationId ? ranshuInvocationMarker(invocationId) : null].filter(Boolean);
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("fortitude") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) {
            ui.notifications.info(localizeModule("Runesmith.ranshuSaveUnavailable"));
            continue;
        }
        await statistic.roll({
            dc: { value: data.dc, label: localizeModule("Runesmith.ranshuFortitudeSaveButton", { dc: data.dc }) },
            origin: sourceActor,
            modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }), extraRollOptions: options,
            skipDialog: false,
        });
    }
}

async function openRanshuDamageDialog({ sourceActor, root, formula = null, modifier = null }) {
    const data = getRanshuInvocationData(sourceActor);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Ranshu damage dialog is unavailable.");
    const damageFormula = typeof formula === "string" && /^\d+\[electricity\]$/.test(formula) ? formula : data.formula;
    return openInvocationDamageRoll({ sourceActor, root, formula: damageFormula, modifier });
}

async function runRanshuManualAction({ sourceActorUuid, runeUuid, action, saveMode = null, invocationId = null, damageFormula = null, root = null }) {
    if (!isRunesmithChangesEnabled()) return;
    if (!['save', 'damage'].includes(action) || typeof sourceActorUuid !== 'string') return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = getRanshuRecord(runeUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !record || !getRanshuInvocationData(sourceActor)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        const message = invocationId ? game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[RANSHU_INVOCATION_FLAG]?.invocationId === invocationId) : null;
        const invocation = message?.flags?.[MODULE_ID]?.[RANSHU_INVOCATION_FLAG] ?? null;
        if (invocation && (invocation.sourceActorUuid !== sourceActor.uuid || invocation.runeUuid !== record.uuid)) throw new Error("Ranshu invocation is unavailable.");
        if (action === "damage") await openRanshuDamageDialog({ sourceActor, root, formula: damageFormula, modifier });
        else if (saveMode === "inline") await postRanshuManualSaveLink({ sourceActor });
        else await openRanshuSaveDialog({ sourceActor, targetActor: invocation?.targetActorUuid ? await fromUuid(invocation.targetActorUuid) : null, invocationId, modifier });
    } catch (error) {
        console.error("Oleg's QoL | Failed to run Ranshu invocation action.", error);
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

function bindRanshuTurnReminderActions(root) {
    root.querySelectorAll(".olegs-qol-ranshu-reminder-actions [data-olegs-qol-ranshu-action]").forEach((button) => {
        if (button.dataset.olegsQolBound === "true") return;
        button.dataset.olegsQolBound = "true";
        button.addEventListener("click", (event) => {
            event.preventDefault(); event.stopPropagation();
            const actionRoot = button.closest("li.chat-message, .sheet") ?? button.parentElement;
            void runRanshuManualAction({ sourceActorUuid: button.dataset.olegsQolSourceActorUuid, runeUuid: button.dataset.olegsQolRuneUuid, action: button.dataset.olegsQolRanshuAction, saveMode: button.dataset.olegsQolRanshuSaveMode, invocationId: button.dataset.olegsQolRanshuInvocationId, damageFormula: button.dataset.olegsQolRanshuDamageFormula, root: actionRoot });
        });
    });
}

function getCamonicaInvocationData(sourceActor) {
    const level = Number(getRunesmithCharacterLevel(sourceActor));
    const dc = getRunicEntryClassDC(sourceActor).value;
    if (!Number.isInteger(level) || level < 1 || level > 20 || !Number.isInteger(dc) || dc < 1) return null;
    const dice = Math.ceil(level / 2);
    return { dc, dice, formula: `${dice}d4[mental]`, displayFormula: `${dice}d4` };
}

function getCamonicaRecord(runeUuid = null) {
    const record = runeRegistry.get(CAMONICA_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function camonicaInvocationMarker(invocationId) { return `${CAMONICA_INVOCATION_OPTION_PREFIX}${invocationId}`; }

function getCamonicaActionButtons({ sourceActor, record, invocationId = null, saveMode, targetCanSave = true, layout = "chat", modifier = null }) {
    const data = getCamonicaInvocationData(sourceActor);
    if (!data) throw new Error("Camonica invocation data is unavailable.");
    const invocationAttribute = typeof invocationId === "string" && invocationId ? ` data-olegs-qol-camonica-invocation-id="${escapeHtml(invocationId)}"` : "";
    const disabled = targetCanSave ? "" : " disabled";
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${invocationAttribute}`;
    const damageLabel = getInvocationDamageButtonLabel({ data, baseDamageType: "mental", fallbackLabel: localizeModule("Runesmith.camonicaInvokeDamage", { formula: data.displayFormula }), modifier });
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-camonica-save-mode="${escapeHtml(saveMode)}" ${attributes}${disabled}>${escapeHtml(localizeModule("Runesmith.camonicaWillSaveButton", { dc: data.dc }))}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${attributes}>${escapeHtml(damageLabel)}</button></div>`;
}

async function createCamonicaInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    const data = getCamonicaInvocationData(sourceActor);
    if (!data) throw new Error("Camonica invocation data is unavailable.");
    const targetCanSave = !invocation || Boolean(invocation.targetActorUuid);
    const unavailable = invocation && !targetCanSave ? `<p class="hint">${escapeHtml(localizeModule("Runesmith.camonicaSaveUnavailable"))}</p>` : "";
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${localizeModule("Runesmith.camonicaInvocationDescription")}${unavailable}${getCamonicaActionButtons({ sourceActor, record, invocationId: invocation?.invocationId ?? null, saveMode: "dialog", targetCanSave, modifier: invocation?.diacriticModifier ?? null })}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content,
        flags: { [MODULE_ID]: {
            [CAMONICA_INVOCATION_FLAG]: invocation ? { ...invocation, runeUuid: record.uuid, contentId: record.contentId, processed: false } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null, diacriticModifier: invocation?.diacriticModifier ?? null },
        } },
    });
}

async function postCamonicaManualSaveLink({ sourceActor }) {
    const data = getCamonicaInvocationData(sourceActor);
    if (!data) throw new Error("Camonica invocation data is unavailable.");
    const content = await TextEditor.enrichHTML(`@Check[type:will|dc:${data.dc}|basic:true]`, { rollData: sourceActor.getRollData?.() ?? {} });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content });
}

async function openCamonicaSaveDialog({ sourceActor, targetActor = null, invocationId = null, modifier = null }) {
    const data = getCamonicaInvocationData(sourceActor);
    const actors = targetActor ? [targetActor] : getRanshuManualSaveActors();
    if (!data || !actors.length) { ui.notifications.info(targetActor ? localizeModule("Runesmith.camonicaSaveUnavailable") : game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected")); return; }
    const options = ["basic", invocationId ? camonicaInvocationMarker(invocationId) : null].filter(Boolean);
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("will") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) { ui.notifications.info(localizeModule("Runesmith.camonicaSaveUnavailable")); continue; }
        await statistic.roll({ dc: { value: data.dc, label: localizeModule("Runesmith.camonicaWillSaveButton", { dc: data.dc }) }, origin: sourceActor, modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }), extraRollOptions: options, skipDialog: false });
    }
}

async function openCamonicaDamageDialog({ sourceActor, root, formula = null, modifier = null }) {
    const data = getCamonicaInvocationData(sourceActor);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Camonica damage dialog is unavailable.");
    const damageFormula = typeof formula === "string" && /^\d+\[mental\]$/.test(formula) ? formula : data.formula;
    return openInvocationDamageRoll({ sourceActor, root, formula: damageFormula, modifier });
}

async function runCamonicaManualAction({ sourceActorUuid, runeUuid, action, saveMode = null, invocationId = null, damageFormula = null, root = null }) {
    if (!isRunesmithChangesEnabled()) return;
    if (!["save", "damage"].includes(action) || typeof sourceActorUuid !== "string") return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = getCamonicaRecord(runeUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !record || !getCamonicaInvocationData(sourceActor)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        const message = invocationId ? game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[CAMONICA_INVOCATION_FLAG]?.invocationId === invocationId) : null;
        const invocation = message?.flags?.[MODULE_ID]?.[CAMONICA_INVOCATION_FLAG] ?? null;
        if (invocation && (invocation.sourceActorUuid !== sourceActor.uuid || invocation.runeUuid !== record.uuid)) throw new Error("Camonica invocation is unavailable.");
        if (action === "damage") await openCamonicaDamageDialog({ sourceActor, root, formula: damageFormula, modifier });
        else if (saveMode === "inline") await postCamonicaManualSaveLink({ sourceActor });
        else await openCamonicaSaveDialog({ sourceActor, targetActor: invocation?.targetActorUuid ? await fromUuid(invocation.targetActorUuid) : null, invocationId, modifier });
    } catch (error) { console.error("Oleg's QoL | Failed to run Camonica invocation action.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
}

function bindCamonicaTurnReminderActions(root) {
    root.querySelectorAll(".olegs-qol-ranshu-reminder-actions [data-olegs-qol-camonica-action]").forEach((button) => {
        if (button.dataset.olegsQolBound === "true") return;
        button.dataset.olegsQolBound = "true";
        button.addEventListener("click", (event) => {
            event.preventDefault(); event.stopPropagation();
            const actionRoot = button.closest("li.chat-message, .sheet") ?? button.parentElement;
            void runCamonicaManualAction({ sourceActorUuid: button.dataset.olegsQolSourceActorUuid, runeUuid: button.dataset.olegsQolRuneUuid, action: button.dataset.olegsQolCamonicaAction, saveMode: button.dataset.olegsQolCamonicaSaveMode, invocationId: button.dataset.olegsQolCamonicaInvocationId, damageFormula: button.dataset.olegsQolCamonicaDamageFormula, root: actionRoot });
        });
    });
}

function getAtrylInvocationData(sourceActor) {
    const level = Number(getRunesmithCharacterLevel(sourceActor));
    const dc = getRunicEntryClassDC(sourceActor).value;
    if (!Number.isInteger(level) || level < 1 || level > 20 || !Number.isInteger(dc) || dc < 1) return null;
    const dice = Math.ceil(level / 2);
    return { dc, dice, formula: `${dice}d8[fire]`, displayFormula: `${dice}d8`, reduction: getAtrylResistanceReduction(sourceActor) };
}

function getOraloqInvocationData(sourceActor) {
    const level = Number(getRunesmithCharacterLevel(sourceActor));
    const dc = getRunicEntryClassDC(sourceActor).value;
    if (!Number.isInteger(level) || level < 1 || level > 20 || !Number.isInteger(dc) || dc < 1) return null;
    const damage = 20 + (5 * Math.max(0, Math.floor((level - 9) / 2)));
    return { dc, damage, formula: `${damage}[mental]`, displayFormula: String(damage) };
}

function getOraloqRecord(runeUuid = null) {
    const record = runeRegistry.get(ORALOQ_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

async function getOraloqInvocationDescription(sourceActor, modifier = null) {
    const data = getOraloqInvocationData(sourceActor);
    if (!data) throw new Error("Oraloq invocation data is unavailable.");
    const saveLink = `@Check[type:will|dc:${data.dc}]{${localizeModule("Runesmith.oraloqWillSaveButton", { dc: data.dc })}}`;
    const damageLink = `@Damage[${data.formula}|baseFormula:${data.formula}|immutable:true${getInvocationDamageTraitSuffix(modifier)}]{${localizeModule("Runesmith.oraloqInvokeDamage", { formula: data.displayFormula })}}`;
    return TextEditor.enrichHTML(localizeModule("Runesmith.oraloqInvocationDescription", { saveLink, damageLink }), {
        relativeTo: sourceActor,
        rollData: sourceActor.getRollData?.() ?? {},
    });
}

function getOraloqActionButtons({ sourceActor, record, bearerActor = null, saveMode = "dialog", layout = "chat", modifier = null }) {
    const data = getOraloqInvocationData(sourceActor);
    if (!data) throw new Error("Oraloq invocation data is unavailable.");
    const bearerAttribute = bearerActor?.uuid ? ` data-olegs-qol-oraloq-bearer-actor-uuid="${escapeHtml(bearerActor.uuid)}"` : "";
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${bearerAttribute}`;
    const damageLabel = getInvocationDamageButtonLabel({ data, baseDamageType: "mental", fallbackLabel: localizeModule("Runesmith.oraloqInvokeDamage", { formula: data.displayFormula }), modifier });
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)} olegs-qol-oraloq-actions"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-oraloq-save-mode="${escapeHtml(saveMode)}" ${attributes}>${escapeHtml(localizeModule("Runesmith.oraloqWillSaveButton", { dc: data.dc }))}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${attributes}>${escapeHtml(damageLabel)}</button></div>`;
}

async function createOraloqInvocationEffect({ sourceActor, bearerActor, record, placement, applicationId, diacriticModifier = null }) {
    const description = await getOraloqInvocationDescription(sourceActor, diacriticModifier);
    const [effect] = await bearerActor.createEmbeddedDocuments("Item", [{
        name: localizeModule("Runesmith.oraloqInvocationEffectName"), type: "effect", img: record.img,
        system: {
            description: { value: description, gm: "" }, rules: [], slug: "effect-oraloq-invocation",
            level: { value: 1 }, traits: { value: ["mental"], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-end", sustained: false }, tokenIcon: { show: true },
            unidentified: false, fromSpell: false, badge: null,
            context: { origin: { actor: sourceActor.uuid, token: null, item: null, spellcasting: null, rollOptions: [] } },
        },
        flags: { [MODULE_ID]: { [ORALOQ_INVOCATION_FLAG]: {
            sourceActorUuid: sourceActor.uuid, bearerActorUuid: bearerActor.uuid, placement, applicationId,
        } } },
    }]);
    if (!effect) throw new Error("Oraloq invocation Effect creation failed.");
    return effect;
}

async function createOraloqInvocationMessage({ sourceActor, bearerActor = null, record, placement = "repertoire", applicationId = null, diacriticModifier = null }) {
    const description = await getOraloqInvocationDescription(sourceActor, diacriticModifier);
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}${getOraloqActionButtons({ sourceActor, bearerActor, record, saveMode: placement === "repertoire" ? "inline" : "dialog", layout: placement === "repertoire" ? "repertoire" : "chat", modifier: diacriticModifier })}</article>`,
        flags: { [MODULE_ID]: {
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, diacriticModifier },
        } },
    });
}

async function openOraloqSaveDialog({ sourceActor, bearerActor = null, modifier = null }) {
    const data = getOraloqInvocationData(sourceActor);
    const actors = bearerActor ? [bearerActor] : getRanshuManualSaveActors();
    if (!data || !actors.length) { ui.notifications.info(game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected")); return; }
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("will") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) continue;
        await statistic.roll({
            dc: { value: data.dc, label: localizeModule("Runesmith.oraloqWillSaveButton", { dc: data.dc }) },
            origin: sourceActor,
            modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }),
            skipDialog: false,
        });
    }
}

async function postOraloqManualSaveLink({ sourceActor }) {
    const data = getOraloqInvocationData(sourceActor);
    if (!data) throw new Error("Oraloq invocation data is unavailable.");
    return postManualSavingThrowLink({ sourceActor, data, type: "will", basic: false });
}

async function openOraloqDamageDialog({ sourceActor, root, modifier = null }) {
    const data = getOraloqInvocationData(sourceActor);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Oraloq damage dialog is unavailable.");
    return openManualDamageRoll({ sourceActor, root, formula: data.formula, modifier });
}

async function runOraloqManualAction({ sourceActorUuid, bearerActorUuid = null, runeUuid, action, saveMode = null, root = null }) {
    if (!isRunesmithChangesEnabled() || !["save", "damage"].includes(action) || typeof sourceActorUuid !== "string") return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = getOraloqRecord(runeUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !record || !getOraloqInvocationData(sourceActor)) {
        ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return;
    }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        if (action === "damage") await openOraloqDamageDialog({ sourceActor, root, modifier });
        else if (saveMode === "inline") await postOraloqManualSaveLink({ sourceActor });
        else await openOraloqSaveDialog({ sourceActor, bearerActor: typeof bearerActorUuid === "string" ? await fromUuid(bearerActorUuid) : null, modifier });
    } catch (error) {
        console.error("Oleg's QoL | Failed to run Oraloq invocation action.", error);
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

function getAtrylRecord(runeUuid = null) {
    const record = runeRegistry.get(ATRYL_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function atrylInvocationMarker(invocationId) { return `${ATRYL_INVOCATION_OPTION_PREFIX}${invocationId}`; }

function getAtrylActionButtons({ sourceActor, record, invocationId = null, saveMode, targetCanSave = true, layout = "chat", includeDamage = true, saveLabelKey = "Runesmith.atrylFortitudeSaveButton", saveLabelMultiline = false, modifier = null }) {
    const data = record?.contentId === PLUUNA_CONTENT_ID ? getPluunaInvocationData(sourceActor) : getAtrylInvocationData(sourceActor);
    if (!data) throw new Error("Atryl invocation data is unavailable.");
    const invocationAttribute = typeof invocationId === "string" && invocationId ? ` data-olegs-qol-atryl-invocation-id="${escapeHtml(invocationId)}"` : "";
    const disabled = targetCanSave ? "" : " disabled";
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${invocationAttribute}`;
    const saveLabel = escapeHtml(localizeModule(saveLabelKey, { dc: data.dc })).replaceAll("\n", "<br>");
    const damageLabel = getInvocationDamageButtonLabel({ data, baseDamageType: "fire", fallbackLabel: localizeModule("Runesmith.atrylInvokeDamage", { formula: data.displayFormula }), modifier });
    const damage = includeDamage ? `<button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${attributes}>${escapeHtml(damageLabel)}</button>` : "";
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-atryl-save-mode="${escapeHtml(saveMode)}" ${attributes}${disabled}>${saveLabelMultiline ? saveLabel : escapeHtml(localizeModule(saveLabelKey, { dc: data.dc }))}</button>${damage}</div>`;
}

async function createAtrylInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    const data = getAtrylInvocationData(sourceActor);
    if (!data) throw new Error("Atryl invocation data is unavailable.");
    const targetCanSave = !invocation || Boolean(invocation.targetActorUuid);
    const unavailable = invocation && !targetCanSave ? `<p class="hint">${escapeHtml(localizeModule("Runesmith.ranshuSaveUnavailable"))}</p>` : "";
    const excerpt = await getRuneInvocationExcerpt(record, sourceActor);
    const fallback = `<p><strong>${escapeHtml(localizeModule("Runesmith.invocation"))}</strong></p><p>${escapeHtml(localizeModule("Runesmith.atrylInvocationLevel", { value: data.reduction }))}</p>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${excerpt || fallback}${unavailable}${getAtrylActionButtons({ sourceActor, record, invocationId: invocation?.invocationId ?? null, saveMode: "dialog", targetCanSave, modifier: invocation?.diacriticModifier ?? null })}</article>`,
        flags: { [MODULE_ID]: {
            [ATRYL_INVOCATION_FLAG]: invocation ? { ...invocation, runeUuid: record.uuid, contentId: record.contentId, processed: false } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null, diacriticModifier: invocation?.diacriticModifier ?? null },
        } },
    });
}

async function postAtrylManualSaveLink({ sourceActor }) {
    const data = getAtrylInvocationData(sourceActor);
    if (!data) throw new Error("Atryl invocation data is unavailable.");
    return postManualSavingThrowLink({ sourceActor, data, type: "fortitude", basic: true });
}

async function postManualSavingThrowLink({ sourceActor, data, type, basic }) {
    const content = await TextEditor.enrichHTML(`@Check[type:${type}|dc:${data.dc}${basic ? "|basic:true" : ""}]`, {
        rollData: sourceActor.getRollData?.() ?? {},
    });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content });
}

async function openManualDamageRoll({ sourceActor, root, formula, modifier = null }) {
    return openInvocationDamageRoll({ sourceActor, root, formula, modifier });
}

async function openAtrylSaveDialog({ sourceActor, targetActor = null, invocationId = null, data = getAtrylInvocationData(sourceActor), saveLabelKey = "Runesmith.atrylFortitudeSaveButton", modifier = null }) {
    const actors = targetActor ? [targetActor] : getRanshuManualSaveActors();
    if (!data || !actors.length) { ui.notifications.info(targetActor ? localizeModule("Runesmith.ranshuSaveUnavailable") : game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected")); return; }
    const options = ["basic", invocationId ? atrylInvocationMarker(invocationId) : null].filter(Boolean);
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("fortitude") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) { ui.notifications.info(localizeModule("Runesmith.ranshuSaveUnavailable")); continue; }
        await statistic.roll({ dc: { value: data.dc, label: localizeModule(saveLabelKey, { dc: data.dc }) }, origin: sourceActor, modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }), extraRollOptions: options, skipDialog: false });
    }
}

async function openAtrylDamageDialog({ sourceActor, root, modifier = null }) {
    const data = getAtrylInvocationData(sourceActor);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Atryl damage dialog is unavailable.");
    return openManualDamageRoll({ sourceActor, root, formula: data.formula, modifier });
}

async function runAtrylManualAction({ sourceActorUuid, runeUuid, action, saveMode = null, invocationId = null, root = null }) {
    if (!isRunesmithChangesEnabled()) return;
    if (!["save", "damage"].includes(action) || typeof sourceActorUuid !== "string") return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = runeRegistry.getAll().find((candidate) => candidate.uuid === runeUuid && candidate.kind === "rune") ?? null;
    const isAtryl = record?.contentId === ATRYL_CONTENT_ID;
    const isPluuna = record?.contentId === PLUUNA_CONTENT_ID;
    const data = isPluuna ? getPluunaInvocationData(sourceActor) : getAtrylInvocationData(sourceActor);
    if (!getRunesmithPrimaryClass(sourceActor) || (!isAtryl && !isPluuna) || !data) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        if (isPluuna) {
            if (action !== "save") throw new Error("Pluuna invocation action is unavailable.");
            if (saveMode === "inline") {
                await postManualSavingThrowLink({ sourceActor, data, type: "fortitude", basic: false });
            } else {
                await openAtrylSaveDialog({ sourceActor, data, saveLabelKey: "Runesmith.pluunaFortitudeSaveButton" });
            }
            return;
        }
        const message = invocationId ? game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[ATRYL_INVOCATION_FLAG]?.invocationId === invocationId) : null;
        const invocation = message?.flags?.[MODULE_ID]?.[ATRYL_INVOCATION_FLAG] ?? null;
        if (invocation && (invocation.sourceActorUuid !== sourceActor.uuid || invocation.runeUuid !== record.uuid)) throw new Error("Atryl invocation is unavailable.");
        if (action === "damage") await openAtrylDamageDialog({ sourceActor, root, modifier });
        else if (saveMode === "inline") await postAtrylManualSaveLink({ sourceActor });
        else await openAtrylSaveDialog({ sourceActor, targetActor: invocation?.targetActorUuid ? await fromUuid(invocation.targetActorUuid) : null, invocationId, modifier });
    } catch (error) { console.error("Oleg's QoL | Failed to run Atryl invocation action.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
}

function isKojastriEnergyType(energyType) {
    return ["cold", "electricity", "fire"].includes(energyType);
}

function getKojastriRecord(runeUuid = null) {
    const record = runeRegistry.get(KOJASTRI_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function localizeKojastriEnergy(energyType) {
    return localizeModule(`Runesmith.kojastriEnergy${energyType[0].toUpperCase()}${energyType.slice(1)}`);
}

function getKojastriBaseInvocationData(sourceActor) {
    const dc = Number(getRunicEntryClassDC(sourceActor)?.value);
    if (!Number.isInteger(dc) || dc < 1) return null;
    const scaling = getKojastriScaling(sourceActor);
    return { dc, displayFormula: `${scaling.invocationDice}d4`, scaling };
}

function getKojastriInvocationData(sourceActor, energyType) {
    const base = getKojastriBaseInvocationData(sourceActor);
    if (!base || !isTiDamageType(energyType)) return null;
    return { ...base, energyType, formula: `${base.displayFormula}[${energyType}]` };
}

function getKojastriActionButtons({ sourceActor, record, energyType = null, saveMode = "dialog", layout = "chat", modifier = null }) {
    const data = getKojastriInvocationData(sourceActor, energyType) ?? getKojastriBaseInvocationData(sourceActor);
    if (!data) throw new Error("Kojastri invocation data is unavailable.");
    const energyAttribute = isTiDamageType(energyType) ? ` data-olegs-qol-kojastri-energy="${escapeHtml(energyType)}"` : "";
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${energyAttribute}`;
    const damageLabel = isTiDamageType(energyType)
        ? localizeModule("Runesmith.kojastriInvokeDamage", { formula: data.displayFormula, energy: localizeKojastriEnergy(energyType) })
        : localizeModule("Runesmith.kojastriRepertoireDamage", { formula: data.displayFormula });
    const resolvedDamageLabel = isTiDamageType(energyType)
        ? getInvocationDamageButtonLabel({ data, baseDamageType: energyType, fallbackLabel: damageLabel, modifier })
        : damageLabel;
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-kojastri-save-mode="${escapeHtml(saveMode)}" ${attributes}>${escapeHtml(localizeModule("Runesmith.kojastriReflexSaveButton", { dc: data.dc }))}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${attributes}>${escapeHtml(resolvedDamageLabel)}</button></div>`;
}

async function createKojastriInvocationMessage({ sourceActor, record, energyType, placement = "repertoire", applicationId = null, diacriticModifier = null }) {
    const data = getKojastriInvocationData(sourceActor, energyType);
    if (!data) throw new Error("Kojastri invocation data is unavailable.");
    const description = await TextEditor.enrichHTML(localizeModule("Runesmith.kojastriInvocationDescription", {
        formula: data.displayFormula,
        energy: localizeKojastriEnergy(energyType),
    }), { relativeTo: sourceActor, rollData: sourceActor.getRollData?.() ?? {} });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}${getKojastriActionButtons({ sourceActor, record, energyType, layout: "repertoire", modifier: diacriticModifier })}</article>`,
        flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, diacriticModifier } } },
    });
}

async function openKojastriSaveDialog({ sourceActor, modifier = null }) {
    const data = getKojastriBaseInvocationData(sourceActor);
    const actors = getRanshuManualSaveActors();
    if (!data || !actors.length) { ui.notifications.info(game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected")); return; }
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("reflex") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) continue;
        await statistic.roll({ dc: { value: data.dc, label: localizeModule("Runesmith.kojastriReflexSaveButton", { dc: data.dc }) }, origin: sourceActor, modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }), extraRollOptions: ["basic"], skipDialog: false });
    }
}

async function postKojastriManualSaveLink({ sourceActor }) {
    const data = getKojastriBaseInvocationData(sourceActor);
    if (!data) throw new Error("Kojastri invocation data is unavailable.");
    const content = await TextEditor.enrichHTML(`@Check[type:reflex|dc:${data.dc}|basic:true]`, { rollData: sourceActor.getRollData?.() ?? {} });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content });
}

async function openKojastriDamageDialog({ sourceActor, energyType, root, modifier = null }) {
    const data = getKojastriInvocationData(sourceActor, energyType);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Kojastri damage dialog is unavailable.");
    return openInvocationDamageRoll({ sourceActor, root, formula: data.formula, modifier });
}

async function runKojastriManualAction({ sourceActorUuid, runeUuid, energyType = null, action, saveMode = null, root = null }) {
    if (!isRunesmithChangesEnabled() || !["save", "damage"].includes(action)) return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = getKojastriRecord(runeUuid);
    if (!record || !getRunesmithPrimaryClass(sourceActor) || !getKojastriBaseInvocationData(sourceActor)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        if (action === "save") {
            if (saveMode === "inline") await postKojastriManualSaveLink({ sourceActor });
            else await openKojastriSaveDialog({ sourceActor, modifier });
        }
        else {
            const selectedEnergy = isTiDamageType(energyType) ? energyType : await chooseKojastriEnergyType();
            if (selectedEnergy) await openKojastriDamageDialog({ sourceActor, energyType: selectedEnergy, root, modifier });
        }
    } catch (error) { console.error("Oleg's QoL | Failed to run Kojastri invocation action.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
}

function chooseKojastriEnergyType() {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) return Promise.resolve(null);
    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => { if (!settled) { settled = true; resolve(value); } };
        new DialogClass({
            title: localizeModule("Runesmith.kojastriChooseEnergy"),
            content: `<p>${escapeHtml(localizeModule("Runesmith.kojastriEnergyType"))}</p>`,
            buttons: Object.fromEntries(["cold", "electricity", "fire"].map((energyType) => [energyType, { label: localizeKojastriEnergy(energyType), callback: () => finish(energyType) }])),
            close: () => finish(null),
        }).render(true);
    });
}

async function chooseTiDamageTypeForApplication({ sourceActor, applicationId, placement }) {
    if (!sourceActor || !["etched", "traced"].includes(placement) || typeof applicationId !== "string") return null;
    const application = (sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? [])
        .find((entry) => entry?.applicationId === applicationId) ?? null;
    return application?.diacritic?.contentId === "runesmith.diacritic.ti" ? chooseTiDamageType() : null;
}

function chooseTiDamageType() {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) return Promise.resolve(null);
    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => { if (!settled) { settled = true; resolve(value); } };
        new DialogClass({
            title: localizeModule("Runesmith.diacriticTiChooseDamageType"),
            content: `<p>${escapeHtml(localizeModule("Runesmith.diacriticTiDamageType"))}</p>`,
            buttons: Object.fromEntries(TI_DAMAGE_TYPES.map((damageType) => [damageType, {
                label: localizeKojastriEnergy(damageType), callback: () => finish(damageType),
            }])),
            close: () => finish(null),
        }).render(true);
    });
}

function getLyskelInvocationData(sourceActor) {
    const level = Number(getRunesmithCharacterLevel(sourceActor));
    const dc = getRunicEntryClassDC(sourceActor).value;
    if (!Number.isInteger(level) || level < 1 || level > 20 || !Number.isInteger(dc) || dc < 1) return null;
    const dice = Math.ceil(level / 2);
    return { dc, dice, formula: `${dice}d4[cold]`, displayFormula: `${dice}d4` };
}

async function getLyskelTurnReminder(sourceActor) {
    const effectLink = getRunesmithDocumentLink(
        LYSKEL_CLUMSY_EFFECT_UUID,
        localizeModule("Runesmith.lyskelClumsyEffectLink"),
    );
    return TextEditor.enrichHTML(
        localizeModule("Runesmith.lyskelTurnReminder")
            .replace("[[lyskel-clumsy-effect-link]]", effectLink),
        { relativeTo: sourceActor, rollData: sourceActor.getRollData?.() ?? {} },
    );
}

function getLyskelRecord(runeUuid = null) {
    const record = runeRegistry.get(LYSKEL_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function lyskelInvocationMarker(invocationId) { return `${LYSKEL_INVOCATION_OPTION_PREFIX}${invocationId}`; }

function getLyskelActionButtons({ sourceActor, record, invocationId = null, saveMode, targetCanSave = true, layout = "chat", modifier = null }) {
    const data = getLyskelInvocationData(sourceActor);
    if (!data) throw new Error("Lyskel invocation data is unavailable.");
    const invocationAttribute = typeof invocationId === "string" && invocationId ? ` data-olegs-qol-lyskel-invocation-id="${escapeHtml(invocationId)}"` : "";
    const disabled = targetCanSave ? "" : " disabled";
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${invocationAttribute}`;
    const { saveLabel, damageLabel } = getRunicActionDescriptorPresentation({
        layout,
        data,
        saveActionLabel: localizeModule("Runesmith.lyskelBasicFortitudeSave"),
        damageActionLabel: localizeModule("Runesmith.lyskelColdDamage"),
        damageType: localizeModule("Runesmith.runicDamageTypeCold"),
        fallbackSaveLabel: localizeModule("Runesmith.lyskelFortitudeSaveButton", { dc: data.dc }),
        fallbackDamageLabel: localizeModule("Runesmith.lyskelInvokeDamage", { formula: data.displayFormula }),
        baseDamageType: "cold",
        modifier,
    });
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-lyskel-save-mode="${escapeHtml(saveMode)}" ${attributes}${disabled}>${escapeHtml(saveLabel)}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${attributes}>${escapeHtml(damageLabel)}</button></div>`;
}

async function createLyskelInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    const data = getLyskelInvocationData(sourceActor);
    if (!data) throw new Error("Lyskel invocation data is unavailable.");
    const targetCanSave = !invocation || Boolean(invocation.targetActorUuid);
    const unavailable = invocation && !targetCanSave ? `<p class="hint">${escapeHtml(localizeModule("Runesmith.ranshuSaveUnavailable"))}</p>` : "";
    const excerpt = await getRuneInvocationExcerpt(record, sourceActor);
    const fallback = `<p><strong>${escapeHtml(localizeModule("Runesmith.invocation"))}</strong></p><p>${escapeHtml(localizeModule("Runesmith.lyskelInvocationLevel"))}</p>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${excerpt || fallback}${unavailable}${getLyskelActionButtons({ sourceActor, record, invocationId: invocation?.invocationId ?? null, saveMode: "dialog", targetCanSave, modifier: invocation?.diacriticModifier ?? null })}</article>`,
        flags: { [MODULE_ID]: {
            [LYSKEL_INVOCATION_FLAG]: invocation ? { ...invocation, runeUuid: record.uuid, contentId: record.contentId, processed: false } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null, diacriticModifier: invocation?.diacriticModifier ?? null },
        } },
    });
}

async function postLyskelManualSaveLink({ sourceActor }) {
    const data = getLyskelInvocationData(sourceActor);
    if (!data) throw new Error("Lyskel invocation data is unavailable.");
    const content = await TextEditor.enrichHTML(`@Check[type:fortitude|dc:${data.dc}|basic:true]`, { rollData: sourceActor.getRollData?.() ?? {} });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content });
}

async function openLyskelSaveDialog({ sourceActor, targetActor = null, invocationId = null, modifier = null }) {
    const data = getLyskelInvocationData(sourceActor);
    const actors = targetActor ? [targetActor] : getRanshuManualSaveActors();
    if (!data || !actors.length) { ui.notifications.info(targetActor ? localizeModule("Runesmith.ranshuSaveUnavailable") : game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected")); return; }
    const options = ["basic", invocationId ? lyskelInvocationMarker(invocationId) : null].filter(Boolean);
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("fortitude") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) { ui.notifications.info(localizeModule("Runesmith.ranshuSaveUnavailable")); continue; }
        await statistic.roll({ dc: { value: data.dc, label: localizeModule("Runesmith.lyskelFortitudeSaveButton", { dc: data.dc }) }, origin: sourceActor, modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }), extraRollOptions: options, skipDialog: false });
    }
}

async function openLyskelDamageDialog({ sourceActor, root, modifier = null }) {
    const data = getLyskelInvocationData(sourceActor);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Lyskel damage dialog is unavailable.");
    return openManualDamageRoll({ sourceActor, root, formula: data.formula, modifier });
}

async function runLyskelManualAction({ sourceActorUuid, runeUuid, action, saveMode = null, invocationId = null, root = null }) {
    if (!isRunesmithChangesEnabled() || !["save", "damage"].includes(action) || typeof sourceActorUuid !== "string") return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = runeRegistry.getAll().find((candidate) => candidate.uuid === runeUuid && candidate.kind === "rune") ?? null;
    if (record?.contentId !== LYSKEL_CONTENT_ID || !getRunesmithPrimaryClass(sourceActor) || !getLyskelInvocationData(sourceActor)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        const message = invocationId ? game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[LYSKEL_INVOCATION_FLAG]?.invocationId === invocationId) : null;
        const invocation = message?.flags?.[MODULE_ID]?.[LYSKEL_INVOCATION_FLAG] ?? null;
        if (invocation && (invocation.sourceActorUuid !== sourceActor.uuid || invocation.runeUuid !== record.uuid)) throw new Error("Lyskel invocation is unavailable.");
        if (action === "damage") await openLyskelDamageDialog({ sourceActor, root, modifier });
        else if (saveMode === "inline") await postLyskelManualSaveLink({ sourceActor });
        else await openLyskelSaveDialog({ sourceActor, targetActor: invocation?.targetActorUuid ? await fromUuid(invocation.targetActorUuid) : null, invocationId, modifier });
    } catch (error) { console.error("Oleg's QoL | Failed to run Lyskel invocation action.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
}

function getZohkInvocationData(sourceActor) {
    const dc = Number(getRunicEntryClassDC(sourceActor)?.value);
    return Number.isInteger(dc) && dc > 0 ? { dc } : null;
}

function getZohkRecord(runeUuid = null) {
    const record = runeRegistry.get(ZOHK_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getZohkActionButtons({ sourceActor, record, saveMode = "dialog", layout = "chat" }) {
    const data = getZohkInvocationData(sourceActor);
    if (!data) throw new Error("Zohk invocation data is unavailable.");
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"`;
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-zohk-save-mode="${escapeHtml(saveMode)}" ${attributes}>${escapeHtml(localizeModule("Runesmith.zohkWillSaveButton", { dc: data.dc }))}</button></div>`;
}

async function createZohkInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    if (!getZohkInvocationData(sourceActor)) throw new Error("Zohk invocation data is unavailable.");
    const fallbackDescription = await TextEditor.enrichHTML(localizeModule("Runesmith.zohkInvocationDescription"), {
        relativeTo: sourceActor, rollData: sourceActor.getRollData?.() ?? {},
    });
    const description = await getRuneInvocationExcerpt(record, sourceActor) || fallbackDescription;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}${getZohkActionButtons({ sourceActor, record, saveMode: "dialog" })}</article>`,
        flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId } } },
    });
}

async function postZohkManualSaveLink({ sourceActor }) {
    const data = getZohkInvocationData(sourceActor);
    if (!data) throw new Error("Zohk invocation data is unavailable.");
    return postManualSavingThrowLink({ sourceActor, data, type: "will", basic: false });
}

async function rollZohkWillSave({ sourceActor }) {
    const data = getZohkInvocationData(sourceActor);
    if (!data) throw new Error("Zohk invocation data is unavailable.");
    const actors = getRanshuManualSaveActors();
    if (!actors.length) { ui.notifications.info(game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected")); return; }
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("will") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) continue;
        await statistic.roll({ dc: { value: data.dc, label: localizeModule("Runesmith.zohkWillSaveButton", { dc: data.dc }) }, origin: sourceActor, skipDialog: false });
    }
}

async function runZohkSaveAction({ sourceActorUuid, runeUuid, saveMode = null }) {
    if (!isRunesmithChangesEnabled() || typeof sourceActorUuid !== "string") return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = runeRegistry.getAll().find((candidate) => candidate.uuid === runeUuid && candidate.kind === "rune") ?? null;
    if (record?.contentId !== ZOHK_CONTENT_ID || !getRunesmithPrimaryClass(sourceActor) || !getZohkInvocationData(sourceActor)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        if (saveMode === "inline") await postZohkManualSaveLink({ sourceActor });
        else await rollZohkWillSave({ sourceActor });
    } catch (error) {
        console.error("Oleg's QoL | Failed to run Zohk save action.", error);
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

function getThullaxInvocationData(sourceActor) {
    const level = Number(getRunesmithCharacterLevel(sourceActor));
    const dc = getRunicEntryClassDC(sourceActor).value;
    if (!Number.isInteger(level) || level < 1 || level > 20 || !Number.isInteger(dc) || dc < 1) return null;
    const scaling = Math.ceil(level / 2);
    return { dc, scaling, formula: `${scaling}d6[acid]`, displayFormula: `${scaling}d6`, persistentFormula: `${scaling}[persistent,acid]`, reduction: getThullaxResistanceReduction(sourceActor) };
}

function getThullaxRecord(runeUuid = null) {
    const record = runeRegistry.get(THULLAX_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function thullaxInvocationMarker(invocationId) { return `${THULLAX_INVOCATION_OPTION_PREFIX}${invocationId}`; }

function getThullaxActionButtons({ sourceActor, record, invocationId = null, saveMode, targetCanSave = true, layout = "chat", modifier = null }) {
    const data = getThullaxInvocationData(sourceActor);
    if (!data) throw new Error("Thullax invocation data is unavailable.");
    const invocationAttribute = typeof invocationId === "string" && invocationId ? ` data-olegs-qol-thullax-invocation-id="${escapeHtml(invocationId)}"` : "";
    const disabled = targetCanSave ? "" : " disabled";
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${invocationAttribute}`;
    const damageLabel = getInvocationDamageButtonLabel({ data, baseDamageType: "acid", fallbackLabel: localizeModule("Runesmith.thullaxInvokeDamage", { formula: data.displayFormula }), modifier });
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-thullax-save-mode="${escapeHtml(saveMode)}" ${attributes}${disabled}>${escapeHtml(localizeModule("Runesmith.thullaxFortitudeSaveButton", { dc: data.dc }))}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${attributes}>${escapeHtml(damageLabel)}</button></div>`;
}

async function createThullaxInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    const data = getThullaxInvocationData(sourceActor);
    if (!data) throw new Error("Thullax invocation data is unavailable.");
    const targetCanSave = !invocation || Boolean(invocation.targetActorUuid);
    const unavailable = invocation && !targetCanSave ? `<p class="hint">${escapeHtml(localizeModule("Runesmith.ranshuSaveUnavailable"))}</p>` : "";
    const excerpt = await getRuneInvocationExcerpt(record, sourceActor);
    const fallback = `<p><strong>${escapeHtml(localizeModule("Runesmith.invocation"))}</strong></p><p>${escapeHtml(localizeModule("Runesmith.thullaxInvocationLevel", { value: data.reduction }))}</p>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${excerpt || fallback}${unavailable}${getThullaxActionButtons({ sourceActor, record, invocationId: invocation?.invocationId ?? null, saveMode: "dialog", targetCanSave, modifier: invocation?.diacriticModifier ?? null })}</article>`,
        flags: { [MODULE_ID]: {
            [THULLAX_INVOCATION_FLAG]: invocation ? { ...invocation, runeName: record.name, runeUuid: record.uuid, contentId: record.contentId, processed: false } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null, diacriticModifier: invocation?.diacriticModifier ?? null, runeName: record.name },
        } },
    });
}

async function postThullaxManualSaveLink({ sourceActor }) {
    const data = getThullaxInvocationData(sourceActor);
    if (!data) throw new Error("Thullax invocation data is unavailable.");
    const content = await TextEditor.enrichHTML(`@Check[type:fortitude|dc:${data.dc}|basic:true]`, { rollData: sourceActor.getRollData?.() ?? {} });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content });
}

async function openThullaxSaveDialog({ sourceActor, targetActor = null, invocationId = null, modifier = null }) {
    const data = getThullaxInvocationData(sourceActor);
    const actors = targetActor ? [targetActor] : getRanshuManualSaveActors();
    if (!data || !actors.length) { ui.notifications.info(targetActor ? localizeModule("Runesmith.ranshuSaveUnavailable") : game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected")); return; }
    const options = ["basic", invocationId ? thullaxInvocationMarker(invocationId) : null].filter(Boolean);
    for (const actor of actors) {
        const statistic = actor?.getStatistic?.("fortitude") ?? null;
        if (!statistic?.roll || (!game.user?.isGM && !actor.isOwner)) { ui.notifications.info(localizeModule("Runesmith.ranshuSaveUnavailable")); continue; }
        await statistic.roll({ dc: { value: data.dc, label: localizeModule("Runesmith.thullaxFortitudeSaveButton", { dc: data.dc }) }, origin: sourceActor, modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }), extraRollOptions: options, skipDialog: false });
    }
}

async function addThullaxPersistentAcidToDamageDialog({ existingWindows, data, runeName = "Thullax" }) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve));
        const dialog = Object.values(ui.windows ?? {}).find((application) => !existingWindows.has(application) && application?.formulaData?.base && application?.context?.type === "damage-roll");
        if (!dialog) continue;
        dialog.formulaData.modifiers.push(new game.pf2e.Modifier({
            label: localizeModule("Runesmith.thullaxPersistentDamage", { name: runeName, value: data.scaling }),
            slug: "thullax-persistent-acid",
            modifier: data.scaling,
            type: "untyped",
            damageType: "acid",
            damageCategory: "persistent",
            enabled: false,
            ignored: true,
        }));
        dialog.render(false);
        return;
    }
}

async function openThullaxDamageDialog({ sourceActor, root, includePersistent = false, modifier = null }) {
    const data = getThullaxInvocationData(sourceActor);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Thullax damage dialog is unavailable.");
    const formula = getInvocationDamagePresentation({ formula: data.formula, displayFormula: data.displayFormula, damageType: "acid", modifier }).formula;
    const traits = getInvocationDamageTraitSuffix(modifier);
    const enriched = await TextEditor.enrichHTML(`@Damage[${formula}|baseFormula:${formula}|immutable:true${traits}]`, { relativeTo: sourceActor, rollData: sourceActor.getRollData?.() ?? {} });
    const container = document.createElement("div"); container.innerHTML = enriched;
    const link = container.querySelector("a[data-damage-roll]");
    if (!(link instanceof HTMLElement)) throw new Error("PF2e damage link is unavailable.");
    link.classList.add("olegs-qol-esvadir-hidden-roll"); root.append(link);
    try {
        const existingWindows = new Set(Object.values(ui.windows ?? {}));
        const roll = TextEditor._onClickInlineRoll({ target: link, ctrlKey: false, metaKey: false, shiftKey: modifier?.damageStatusBonus > 0 ? false : !game.user?.settings?.showDamageDialogs });
        await addInvocationDamageStatusBonus({ existingWindows, modifier });
        if (includePersistent) await addThullaxPersistentAcidToDamageDialog({ existingWindows, data, runeName: getChatMessageInvocationRuneName(root, "Thullax") });
        await roll;
    }
    finally { link.remove(); }
}

async function runThullaxManualAction({ sourceActorUuid, runeUuid, action, saveMode = null, invocationId = null, root = null }) {
    if (!isRunesmithChangesEnabled() || !["save", "damage"].includes(action) || typeof sourceActorUuid !== "string") return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = getThullaxRecord(runeUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !record || !getThullaxInvocationData(sourceActor)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        const message = invocationId ? game.messages?.contents?.find((entry) => entry?.flags?.[MODULE_ID]?.[THULLAX_INVOCATION_FLAG]?.invocationId === invocationId) : null;
        const invocation = message?.flags?.[MODULE_ID]?.[THULLAX_INVOCATION_FLAG] ?? null;
        if (invocation && (invocation.sourceActorUuid !== sourceActor.uuid || invocation.runeUuid !== record.uuid)) throw new Error("Thullax invocation is unavailable.");
        if (action === "damage") await openThullaxDamageDialog({ sourceActor, root, includePersistent: !invocationId, modifier });
        else if (saveMode === "inline") await postThullaxManualSaveLink({ sourceActor });
        else await openThullaxSaveDialog({ sourceActor, targetActor: invocation?.targetActorUuid ? await fromUuid(invocation.targetActorUuid) : null, invocationId, modifier });
    } catch (error) { console.error("Oleg's QoL | Failed to run Thullax invocation action.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
}

function esvadirInvocationMarker(invocationId) {
    return `${ESVADIR_INVOCATION_OPTION_PREFIX}${invocationId}`;
}

function getEsvadirInvocationDescription() {
    return localizeModule("Runesmith.esvadirInvocationDescription");
}

function getEsvadirActionButtons({ sourceActor, record, invocationId = null, saveMode, layout = "chat", modifier = null }) {
    const data = getEsvadirInvocationData(sourceActor);
    if (!data) throw new Error("Esvadir invocation data is unavailable.");
    const invocationAttribute = typeof invocationId === "string" && invocationId
        ? ` data-olegs-qol-esvadir-invocation-id="${escapeHtml(invocationId)}"`
        : "";
    const { saveLabel, damageLabel } = getRunicActionDescriptorPresentation({
        layout,
        data,
        saveActionLabel: localizeModule("Runesmith.esvadirBasicReflexSave"),
        damageActionLabel: localizeModule("Runesmith.esvadirSlashingDamage"),
        damageType: localizeModule("Runesmith.runicDamageTypeSlashing"),
        fallbackSaveLabel: localizeModule("Runesmith.esvadirReflexSaveButton", { dc: data.dc }),
        fallbackDamageLabel: localizeModule("Runesmith.esvadirInvokeDamage", { formula: data.displayFormula }),
        baseDamageType: "slashing",
        modifier,
    });
    const dataAttributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"${invocationAttribute}`;
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-esvadir-save-mode="${escapeHtml(saveMode)}" ${dataAttributes}>${escapeHtml(saveLabel)}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${dataAttributes}>${escapeHtml(damageLabel)}</button></div>`;
}

async function createEsvadirInvocationMessage({ sourceActor, record, invocation = null, placement = "repertoire" }) {
    if (!getEsvadirInvocationData(sourceActor)) throw new Error("Esvadir invocation data is unavailable.");
    const content = `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${getEsvadirInvocationDescription()}${getEsvadirActionButtons({ sourceActor, record, invocationId: invocation?.invocationId ?? null, saveMode: "dialog", modifier: invocation?.diacriticModifier ?? null })}</article>`;
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content,
        flags: {
            [MODULE_ID]: {
                [ESVADIR_INVOCATION_FLAG]: invocation ? { ...invocation, runeUuid: record.uuid, contentId: record.contentId, processed: false } : undefined,
            runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: invocation?.applicationId ?? null, diacriticModifier: invocation?.diacriticModifier ?? null },
            },
        },
    });
}

async function postEsvadirManualSaveLink({ sourceActor }) {
    const data = getEsvadirInvocationData(sourceActor);
    if (!data) throw new Error("Esvadir invocation data is unavailable.");
    const content = await TextEditor.enrichHTML(`@Check[type:reflex|dc:${data.dc}|basic:true]`, {
        rollData: sourceActor.getRollData?.() ?? {},
    });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: sourceActor }), content });
}

function getEsvadirManualSaveActors() {
    const actors = new Map();
    for (const token of canvas?.tokens?.controlled ?? []) {
        const actor = token?.actor ?? null;
        if (actor && (game.user?.isGM || actor.isOwner)) actors.set(actor.uuid, actor);
    }
    return [...actors.values()];
}

async function openEsvadirSaveDialog({ sourceActor, targetActor = null, invocationId = null, modifier = null }) {
    const data = getEsvadirInvocationData(sourceActor);
    if (!data) throw new Error("Esvadir invocation data is unavailable.");
    const actors = targetActor ? [targetActor] : getEsvadirManualSaveActors();
    if (!actors.length) {
        ui.notifications.error(game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected"));
        return;
    }
    const options = ["basic", invocationId ? esvadirInvocationMarker(invocationId) : null].filter(Boolean);
    const dc = { value: data.dc, label: localizeModule("Runesmith.esvadirReflexSaveButton", { dc: data.dc }) };
    for (const actor of actors) {
        if (!game.user?.isGM && !actor.isOwner) {
            ui.notifications.error(game.i18n.localize("PF2E.ErrorMessage.NoTokenSelected"));
            continue;
        }
        const statistic = actor.getStatistic?.("reflex") ?? null;
        if (!statistic?.roll) throw new Error("PF2e Reflex save statistic is unavailable.");
        await statistic.roll({ dc, origin: sourceActor, modifiers: getInvocationSaveModifiers({ targetActor: actor, modifier }), extraRollOptions: options, skipDialog: false });
    }
}

async function openEsvadirDamageDialog({ sourceActor, root, modifier = null }) {
    const data = getEsvadirInvocationData(sourceActor);
    if (!data || !(root instanceof HTMLElement)) throw new Error("Esvadir damage dialog is unavailable.");
    return openManualDamageRoll({ sourceActor, root, formula: data.formula, modifier });
}

async function runEsvadirManualAction({ sourceActorUuid, runeUuid, action, saveMode = null, invocationId = null, root = null }) {
    if (!isRunesmithChangesEnabled()) return;
    if (!["save", "damage"].includes(action) || typeof sourceActorUuid !== "string") { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    const sourceActor = await fromUuid(sourceActorUuid);
    if (!getRunesmithPrimaryClass(sourceActor) || !(game.user?.isGM || sourceActor?.isOwner)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    await runeRegistry.initialize();
    const record = getEsvadirRecord(runeUuid);
    if (!record || !getEsvadirInvocationData(sourceActor)) { ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable")); return; }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        const invocationMessage = typeof invocationId === "string" && invocationId
            ? game.messages?.contents?.find((message) => message?.flags?.[MODULE_ID]?.[ESVADIR_INVOCATION_FLAG]?.invocationId === invocationId) ?? null
            : null;
        const invocation = invocationMessage?.flags?.[MODULE_ID]?.[ESVADIR_INVOCATION_FLAG] ?? null;
        if (invocation && (invocation.sourceActorUuid !== sourceActor.uuid || invocation.runeUuid !== record.uuid)) {
            throw new Error("Esvadir invocation is unavailable.");
        }
        if (action === "save") {
            if (saveMode === "inline") await postEsvadirManualSaveLink({ sourceActor });
            else {
                const targetActor = invocation?.targetActorUuid ? await fromUuid(invocation.targetActorUuid) : null;
                await openEsvadirSaveDialog({ sourceActor, targetActor, invocationId, modifier });
            }
        } else await openEsvadirDamageDialog({ sourceActor, root, modifier });
    } catch (error) {
        console.error("Oleg's QoL | Failed to post Esvadir manual invocation action.", error);
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

function bindRunicEntryChatActions(root) {
    const registry = getRunicEntryActionRegistry();
    const actionElements = [
        ...(root.matches?.("[data-olegs-qol-action]") ? [root] : []),
        ...root.querySelectorAll("[data-olegs-qol-action]"),
    ];
    for (const button of actionElements) {
        const intent = normalizeRunicEntryActionIntent({ dataset: button.dataset });
        if (intent && getRunicSpecificActionName(intent.type) && registry.resolve(intent)) {
            button.dataset.olegsQolRunicActionBound = "true";
        }
    }
    mountRunicEntryController({
        root,
        registry,
        acceptAction: (intent) => Boolean(getRunicSpecificActionName(intent.type)),
        onActionError: (error, { intent }) => {
            console.error("Oleg's QoL | Failed to run Runesmith chat action.", { intent, error });
            ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        },
    });
}

function getCruonignRecord(runeUuid = null) {
    const record = runeRegistry.get(CRUONIGN_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getCruonignInvocationData(sourceActor) {
    const dc = Number(getRunicEntryClassDC(sourceActor)?.value);
    const scaling = getCruonignScaling(sourceActor);
    return Number.isInteger(dc) && dc > 0 ? {
        dc, ...scaling, formula: `${scaling.invocationDice}d10[void]`, displayFormula: `${scaling.invocationDice}d10`,
    } : null;
}

function getCruonignActionButtons({ sourceActor, record, saveMode, layout = "chat", includeHealing = false, modifier = null }) {
    const data = getCruonignInvocationData(sourceActor);
    if (!data) throw new Error("Cruonign invocation data is unavailable.");
    const damageType = modifier?.damageType === "spirit" ? "spirit" : "void";
    const damageTypeLabel = localizeModule(damageType === "spirit" ? "Runesmith.runicDamageTypeSpirit" : "Runesmith.runicDamageTypeVoid");
    const { saveLabel, damageLabel } = getRunicActionDescriptorPresentation({
        layout, data, saveActionLabel: localizeModule("Runesmith.cruonignBasicFortitudeSave"),
        damageActionLabel: localizeModule("Runesmith.runicActionInvokeDamage"),
        damageType: damageTypeLabel,
        fallbackSaveLabel: localizeModule("Runesmith.cruonignFortitudeSaveButton", { dc: data.dc }),
        fallbackDamageLabel: localizeModule("Runesmith.cruonignInvokeDamage", { formula: data.displayFormula, damageType: damageTypeLabel }),
        baseDamageType: "void", modifier,
    });
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"`;
    const healing = includeHealing ? `<button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "effect")} ${attributes}>${escapeHtml(localizeModule("Runesmith.cruonignHealingButton", { value: data.healing }))}</button>` : "";
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "save")} data-olegs-qol-cruonign-save-mode="${escapeHtml(saveMode)}" ${attributes}>${escapeHtml(saveLabel)}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "damage")} ${attributes}>${escapeHtml(damageLabel)}</button><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "template")} ${attributes}>${escapeHtml(localizeModule("Runesmith.cruonignConeButton"))}</button>${healing}</div>`;
}

async function placeCruonignCone({ sourceActor }) {
    const scene = canvas.scene ?? null;
    const gridSize = Number(scene?.grid?.size ?? canvas.grid?.size);
    const gridDistance = Number(scene?.grid?.distance ?? canvas.grid?.distance);
    if (scene?.documentName !== "Scene" || !Number.isFinite(gridSize) || gridSize <= 0 ||
        !Number.isFinite(gridDistance) || gridDistance <= 0 || typeof canvas.regions?.placeRegion !== "function") {
        throw new Error("Cruonign cone placement is unavailable.");
    }
    // `placeRegion` starts V14's placement preview. Its fixed cone radius
    // means pointer movement chooses position and orientation only.
    return canvas.regions.placeRegion({
        name: localizeModule("Runesmith.cruonignConeButton"),
        color: game.user?.color?.toString() ?? "#000000",
        visibility: CONST.REGION_VISIBILITY.ALWAYS,
        highlightMode: "coverage",
        displayMeasurements: true,
        ownership: { [game.user.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER },
        shapes: [{
            type: "cone",
            x: 0,
            y: 0,
            radius: (30 * gridSize) / gridDistance,
            angle: 90,
            rotation: 0,
            hole: false,
            gridBased: true,
        }],
        flags: { pf2e: { areaShape: "cone", origin: { actor: sourceActor.uuid, traits: [] } } },
    });
}

async function runCruonignManualAction({ sourceActorUuid, runeUuid, action, saveMode = null, root = null }) {
    if (!isRunesmithChangesEnabled() || !["save", "damage", "template", "effect"].includes(action)) return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = getCruonignRecord(runeUuid);
    const data = getCruonignInvocationData(sourceActor);
    if (!getRunesmithPrimaryClass(sourceActor) || !record || !data || !(game.user?.isGM || sourceActor?.isOwner)) {
        ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable"));
        return;
    }
    try {
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        if (action === "save") {
            if (saveMode === "inline") await postManualSavingThrowLink({ sourceActor, data, type: "fortitude", basic: true });
            else await openAtrylSaveDialog({ sourceActor, data, saveLabelKey: "Runesmith.cruonignFortitudeSaveButton", modifier });
        } else if (action === "damage") {
            await openInvocationDamageRoll({ sourceActor, root, formula: data.formula, modifier });
        } else if (action === "template") {
            await placeCruonignCone({ sourceActor });
        } else {
            await openInvocationDamageRoll({ sourceActor, root, formula: `${data.healing}[healing]` });
        }
    } catch (error) {
        console.error("Oleg's QoL | Failed to run Cruonign invocation action.", error);
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

async function createCruonignInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null, diacriticModifier = null }) {
    const data = getCruonignInvocationData(sourceActor);
    if (!data) throw new Error("Cruonign invocation data is unavailable.");
    const damageType = diacriticModifier?.damageType ?? "void";
    const formula = `${data.invocationDice}d10[${damageType}]`;
    const damageLink = `@Damage[${formula}|baseFormula:${formula}|immutable:true${getInvocationDamageTraitSuffix(diacriticModifier)}]{${localizeModule("Runesmith.cruonignInvokeDamage", { formula: data.displayFormula, damageType: localizeModule(damageType === "spirit" ? "Runesmith.runicDamageTypeSpirit" : "Runesmith.runicDamageTypeVoid") })}}`;
    const description = await TextEditor.enrichHTML(localizeModule("Runesmith.cruonignInvocationDescription", { healing: data.healing, damageLink }), {
        relativeTo: sourceActor, rollData: sourceActor.getRollData?.() ?? {},
    });
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${description}${getCruonignActionButtons({ sourceActor, record, saveMode: placement === "repertoire" ? "inline" : "dialog", layout: "chat", includeHealing: true, modifier: diacriticModifier })}</article>`,
        flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId, diacriticModifier } } },
    });
}

function getGermantriaRecord(runeUuid = null) {
    const record = runeRegistry.get(GERMANTRIA_CONTENT_ID);
    return record?.kind === "rune" && (!runeUuid || record.uuid === runeUuid) ? record : null;
}

function getGermantriaInvocationData(sourceActor) {
    if (!getRunesmithPrimaryClass(sourceActor)) return null;
    const healing = getGermantriaHealing(sourceActor);
    return Number.isInteger(healing) && healing > 0 ? { healing } : null;
}

function getGermantriaActionButtons({ sourceActor, record, layout = "chat" }) {
    const data = getGermantriaInvocationData(sourceActor);
    if (!data) throw new Error("Germantria invocation data is unavailable.");
    const attributes = `data-olegs-qol-source-actor-uuid="${escapeHtml(sourceActor.uuid)}" data-olegs-qol-rune-uuid="${escapeHtml(record.uuid)}"`;
    return `<div class="olegs-qol-esvadir-actions olegs-qol-esvadir-actions--${escapeHtml(layout)}"><button type="button" class="blue olegs-qol-esvadir-action" ${getRunicSpecificActionAttributes(record, "effect")} ${attributes}>${escapeHtml(localizeModule("Runesmith.germantriaHealingButton", { value: data.healing }))}</button></div>`;
}

async function runGermantriaHealingAction({ sourceActorUuid, runeUuid, root = null }) {
    if (!isRunesmithChangesEnabled()) return;
    const sourceActor = await fromUuid(sourceActorUuid);
    await runeRegistry.initialize();
    const record = getGermantriaRecord(runeUuid);
    const data = getGermantriaInvocationData(sourceActor);
    if (!record || !data || !(game.user?.isGM || sourceActor?.isOwner)) {
        ui.notifications.error(localizeModule("Runesmith.error.invokeUnavailable"));
        return;
    }
    try {
        await openInvocationDamageRoll({ sourceActor, root, formula: `${data.healing}[healing]` });
    } catch (error) {
        console.error("Oleg's QoL | Failed to roll Germantria healing.", error);
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

async function createGermantriaInvocationMessage({ sourceActor, record, placement = "repertoire", applicationId = null }) {
    if (!getGermantriaInvocationData(sourceActor)) throw new Error("Germantria invocation data is unavailable.");
    return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
        content: `<article class="olegs-qol-esvadir-invocation"><h2>${escapeHtml(record.name)}</h2>${getGermantriaActionButtons({ sourceActor, record, layout: "chat" })}</article>`,
        flags: { [MODULE_ID]: { runesmithInvoke: {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId,
        } } },
    });
}

async function decorateSanctifiedInvocationChatCard(message, root) {
    const invocation = message?.flags?.[MODULE_ID]?.runesmithInvoke ?? null;
    const modifier = invocation?.diacriticModifier;
    if (!(root instanceof HTMLElement) || !isInvocationDiacriticModifier(modifier) ||
        ![ECK_DIACRITIC_CONTENT_ID, "runesmith.diacritic.inth", "runesmith.diacritic.sar"].includes(modifier.contentId)) return;
    const card = root.querySelector(".olegs-qol-esvadir-invocation");
    if (!(card instanceof HTMLElement)) return;

    if (modifier.contentId === ECK_DIACRITIC_CONTENT_ID &&
        !card.querySelector("[data-olegs-qol-eck-persistent-spirit]")) {
        const sourceActor = typeof invocation.sourceActorUuid === "string"
            ? await fromUuid(invocation.sourceActorUuid)
            : null;
        const dice = modifier.persistentSpiritDice;
        const formula = `${dice}d8[persistent,spirit]`;
        const damageLink = `@Damage[${formula}|baseFormula:${formula}|immutable:true]{${localizeModule("Runesmith.eckPersistentSpiritDamageLink", { dice })}}`;
        const description = document.createElement("p");
        description.dataset.olegsQolEckPersistentSpirit = "true";
        description.innerHTML = await TextEditor.enrichHTML(localizeModule("Runesmith.eckInvocationPersistentSpiritDamage", {
            damage: damageLink,
        }), {
            relativeTo: sourceActor,
            rollData: sourceActor?.getRollData?.() ?? {},
        });
        if (!card.querySelector("[data-olegs-qol-eck-persistent-spirit]")) {
            const actions = card.querySelector(".olegs-qol-esvadir-actions");
            if (actions) card.insertBefore(description, actions);
            else card.append(description);
        }
    }

    if (modifier.contentId === "runesmith.diacritic.inth" &&
        !card.querySelector("[data-olegs-qol-inth-persistent-fire]")) {
        const actions = card.querySelector(".olegs-qol-esvadir-actions") ?? card.appendChild(document.createElement("div"));
        actions.classList.add("olegs-qol-esvadir-actions", "olegs-qol-esvadir-actions--chat");
        const button = document.createElement("button");
        button.type = "button";
        button.classList.add("blue", "olegs-qol-esvadir-action");
        button.dataset.olegsQolAction = RUNIC_ENTRY_ACTIONS.RUNE_DIACRITIC_DAMAGE;
        button.dataset.olegsQolContentId = invocation.contentId;
        button.dataset.olegsQolPlacement = invocation.placement;
        button.dataset.olegsQolSourceActorUuid = invocation.sourceActorUuid;
        button.dataset.olegsQolRuneUuid = invocation.runeUuid;
        button.dataset.olegsQolInthPersistentFire = "true";
        button.textContent = localizeModule("Runesmith.inthPersistentFireDamageButton");
        actions.append(button);
    }

    if (modifier.contentId === "runesmith.diacritic.sar" &&
        !card.querySelector("[data-olegs-qol-sar-drained]")) {
        const description = document.createElement("p");
        description.dataset.olegsQolSarDrained = "true";
        description.textContent = `${localizeModule("Runesmith.sarInvocationEffect")} `;
        const effect = document.createElement("a");
        effect.classList.add("content-link");
        effect.dataset.link = "";
        effect.dataset.uuid = "Compendium.pf2e.conditionitems.Item.4D2KBtexWXa6oUMR";
        effect.dataset.id = "4D2KBtexWXa6oUMR";
        effect.draggable = true;
        effect.textContent = localizeModule("Runesmith.sarDrainedOne");
        description.append(effect);
        card.append(description);
    }
}

function decorateFobInvocationChatCard(message, root) {
    const invocation = message?.flags?.[MODULE_ID]?.runesmithInvoke ?? null;
    if (!(root instanceof HTMLElement) || invocation?.fob !== true ||
        !isFobCompatibleBaseRuneContentId(invocation.contentId) || root.querySelector("[data-olegs-qol-fob-invocation]")) return;
    const description = document.createElement("p");
    description.dataset.olegsQolFobInvocation = "true";
    description.textContent = localizeModule("Runesmith.fobInvocationNote");
    const card = root.querySelector(".olegs-qol-esvadir-invocation");
    if (card) card.append(description);
    else (root.querySelector(".message-content") ?? root).append(description);
}

function decorateEnInvocationChatCard(message, root) {
    const invocation = message?.flags?.[MODULE_ID]?.runesmithInvoke ?? null;
    if (!(root instanceof HTMLElement) || invocation?.en !== true ||
        !isEnCompatibleDamageRuneContentId(invocation.contentId) ||
        typeof invocation.enBearerActorUuid !== "string" || !invocation.enBearerActorUuid ||
        root.querySelector("[data-olegs-qol-en-invocation]")) return;
    const messageId = typeof message.id === "string" ? message.id : null;
    if (!messageId || ![invocation.sourceActorUuid, invocation.runeUuid, invocation.applicationId].every((value) => typeof value === "string" && value)) return;

    const section = document.createElement("section");
    section.dataset.olegsQolEnInvocation = "true";
    const description = document.createElement("p");
    description.textContent = localizeModule("Runesmith.enInvocationNote");
    const actions = document.createElement("div");
    actions.classList.add("olegs-qol-esvadir-actions", "olegs-qol-esvadir-actions--chat");
    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("blue", "olegs-qol-esvadir-action");
    button.dataset.olegsQolAction = RUNIC_ENTRY_ACTIONS.RUNE_DIACRITIC_TEMPLATE;
    button.dataset.olegsQolContentId = invocation.contentId;
    button.dataset.olegsQolPlacement = invocation.placement;
    button.dataset.olegsQolApplicationId = invocation.applicationId;
    button.dataset.olegsQolSourceActorUuid = invocation.sourceActorUuid;
    button.dataset.olegsQolRuneUuid = invocation.runeUuid;
    button.dataset.olegsQolEnMessageId = messageId;
    button.dataset.olegsQolEnBearerActorUuid = invocation.enBearerActorUuid;
    button.textContent = localizeModule("Runesmith.enEmanationButton");
    actions.append(button);
    section.append(description, actions);
    const card = root.querySelector(".olegs-qol-esvadir-invocation");
    if (card) card.append(section);
    else (root.querySelector(".message-content") ?? root).append(section);
}

function decorateNeshInvocationChatCard(message, root) {
    decorateDiacriticInvocationNoteChatCard(message, root, {
        flag: "nesh",
        marker: "olegsQolNeshInvocation",
        localizationKey: "Runesmith.neshInvocationNote",
    });
}

function decorateAvInvocationChatCard(message, root) {
    decorateDiacriticInvocationNoteChatCard(message, root, {
        flag: "av",
        marker: "olegsQolAvInvocation",
        localizationKey: "Runesmith.avInvocationNote",
    });
}

function decoratePerInvocationChatCard(message, root) {
    decorateDiacriticInvocationNoteChatCard(message, root, {
        flag: "per",
        marker: "olegsQolPerInvocation",
        localizationKey: "Runesmith.perInvocationNote",
    });
}

function decorateDiacriticInvocationNoteChatCard(message, root, { flag, marker, localizationKey }) {
    const invocation = message?.flags?.[MODULE_ID]?.runesmithInvoke ?? null;
    const markerAttribute = `data-${marker.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
    if (!(root instanceof HTMLElement) || invocation?.[flag] !== true || root.querySelector(`[${markerAttribute}]`)) return;
    const description = document.createElement("p");
    description.dataset[marker] = "true";
    description.textContent = localizeModule(localizationKey);
    const card = root.querySelector(".olegs-qol-esvadir-invocation");
    if (card) card.append(description);
    else (root.querySelector(".message-content") ?? root).append(description);
}

function bindEsvadirChatActions(message, html) {
    if (!isRunesmithChangesEnabled()) return;
    const root = getApplicationElement(html);
    if (root) {
        decorateFobInvocationChatCard(message, root);
        decorateEnInvocationChatCard(message, root);
        decorateNeshInvocationChatCard(message, root);
        decorateAvInvocationChatCard(message, root);
        decoratePerInvocationChatCard(message, root);
        void decorateSanctifiedInvocationChatCard(message, root).catch((error) => {
            console.error("Oleg's QoL | Failed to decorate Runesmith invocation chat card.", error);
        });
        bindRunicEntryChatActions(root);
        bindRanshuTurnReminderActions(root);
        bindCamonicaTurnReminderActions(root);
        bindNextStrikeEffectDamageActions(message, root);
    }
}

function getSingleEsvadirTarget() {
    const targets = [...(game.user?.targets ?? [])];
    if (targets.length !== 1 || !targets[0]?.actor || !targets[0]?.document?.uuid) return null;
    return { tokenUuid: targets[0].document.uuid, actorUuid: targets[0].actor.uuid };
}

async function invokeRunesmithRune({ sourceActor, runeUuid, applicationId = null, placement }) {
    if (!isRunesmithChangesEnabled()) return;
    const applicationPlacements = new Set(["etched", "traced"]);
    const sourceIsUsable = Boolean(getRunesmithPrimaryClass(sourceActor) && (game.user?.isGM || sourceActor?.isOwner));
    const hasValidRequest = typeof runeUuid === "string" && runeUuid &&
        ((placement === "repertoire" && applicationId === null) ||
            (applicationPlacements.has(placement) && typeof applicationId === "string" && applicationId));
    if (!sourceIsUsable || !hasValidRequest) {
        ui.notifications.warn(localizeModule("Runesmith.error.invokeUnavailable"));
        return;
    }

    await runeRegistry.initialize();
    const record = runeRegistry.getAll().find((candidate) => candidate.uuid === runeUuid && candidate.kind === "rune") ?? null;
    if (!record) {
        ui.notifications.warn(localizeModule("Runesmith.error.invokeUnavailable"));
        return;
    }

    if (placement === "repertoire") {
        if (!getKnownRunesmithContentIds(sourceActor).has(record.contentId)) {
            ui.notifications.warn(localizeModule("Runesmith.error.invokeUnavailable"));
            return;
        }
    } else {
        const applications = sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
        const application = Array.isArray(applications)
            ? applications.find((entry) => entry?.applicationId === applicationId)
            : null;
        if (application?.contentId !== record.contentId) {
            ui.notifications.warn(localizeModule("Runesmith.error.invokeUnavailable"));
            return;
        }
    }

    if (record.contentId === ASTILLU_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createAstilluInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Astillu repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeAstillu", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === FEIKRIS_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createFeikrisInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Feikris repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeFeikris", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === JURROZ_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createJurrozInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Jurroz repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeJurroz", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === MARSSYL_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createMarssylInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Marssyl repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeMarssyl", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === REHGOG_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createRehgogInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Rehgog repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeRehgog", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === CRUONIGN_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createCruonignInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Cruonign repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeCruonign", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === GERMANTRIA_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createGermantriaInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Germantria repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeGermantria", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === ESVADIR_CONTENT_ID) {
        if (placement === "repertoire") {
            try {
                await createEsvadirInvocationMessage({ sourceActor, record, placement });
            } catch (error) {
                console.error("Oleg's QoL | Failed to post Esvadir repertoire invocation.", error);
                ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
            }
            return;
        }
        const target = getSingleEsvadirTarget();
        if (!target) {
            ui.notifications.error(localizeModule("Runesmith.esvadirTargetRequired"));
            return;
        }
        const result = await executeAuthorityAsGM("invokeEsvadir", {
            sourceActorUuid: sourceActor.uuid,
            runeUuid: record.uuid,
            contentId: record.contentId,
            applicationId,
            placement,
            targetTokenUuid: target.tokenUuid,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === RANSHU_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createRanshuInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Ranshu repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const tiDamageType = await chooseTiDamageTypeForApplication({ sourceActor, applicationId, placement });
        if ((sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).some((entry) => entry?.applicationId === applicationId && entry?.diacritic?.contentId === "runesmith.diacritic.ti") && !tiDamageType) return;
        const result = await executeAuthorityAsGM("invokeRanshu", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement, tiDamageType,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === ZOHK_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createZohkInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Zohk repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeZohk", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === PLUUNA_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createPluunaInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Pluuna repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokePluuna", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === SERTUM_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createSertumInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Sertum repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeSertum", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === TILUS_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createTilusInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Tilus repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeTilus", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === LEDRIA_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createLedriaInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Ledria repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeLedria", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === ICHELSU_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createIchelsuInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Ichelsu repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const application = (sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? [])
            .find((entry) => entry?.applicationId === applicationId && entry?.contentId === ICHELSU_CONTENT_ID) ?? null;
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.actor?.uuid === application?.bearerActorUuid) ?? null;
        if (!bearerToken) {
            ui.notifications.error(localizeModule("Runesmith.ichelsuBearerTokenRequired"));
            return;
        }
        const fobSelfEffect = hasFobInvocationApplication(sourceActor, {
            contentId: record.contentId,
            applicationId,
            placement,
        }) ? await confirmIchelsuFobSelfEffect() : false;
        const result = await executeAuthorityAsGM("invokeIchelsu", {
            sourceActorUuid: sourceActor.uuid,
            runeUuid: record.uuid,
            contentId: record.contentId,
            applicationId,
            placement,
            bearerTokenUuid: bearerToken.document.uuid,
            fobSelfEffect,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === YUDICI_CONTENT_ID) {
        if (placement === "repertoire") {
            try {
                await ChatMessage.create({
                    speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
                    content: `<p>${escapeHtml(localizeModule("Runesmith.invokeMessage", { name: record.name }))}</p>`,
                    flags: { [MODULE_ID]: { runesmithInvoke: { sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, placement, applicationId: null } } },
                });
            } catch (error) {
                console.error("Oleg's QoL | Failed to post Yudici repertoire invocation.", error);
                ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
            }
            return;
        }
        const application = (sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? [])
            .find((entry) => entry?.applicationId === applicationId && entry?.contentId === YUDICI_CONTENT_ID) ?? null;
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.actor?.uuid === application?.bearerActorUuid) ?? null;
        if (!bearerToken) {
            ui.notifications.error(localizeModule("Runesmith.yudiciBearerTokenRequired"));
            return;
        }
        const result = await executeAuthorityAsGM("invokeYudici", {
            sourceActorUuid: sourceActor.uuid,
            runeUuid: record.uuid,
            contentId: record.contentId,
            applicationId,
            placement,
            bearerTokenUuid: bearerToken.document.uuid,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === ULGATUS_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createUlgatusInvocationMessage({ sourceActor, record, placement }); }
            catch (error) {
                console.error("Oleg's QoL | Failed to post Ulgatus repertoire invocation.", error);
                ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
            }
            return;
        }
        const result = await executeAuthorityAsGM("invokeUlgatus", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === CAMONICA_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createCamonicaInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Camonica repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeCamonica", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === ATRYL_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createAtrylInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Atryl repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const tiDamageType = await chooseTiDamageTypeForApplication({ sourceActor, applicationId, placement });
        if ((sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).some((entry) => entry?.applicationId === applicationId && entry?.diacritic?.contentId === "runesmith.diacritic.ti") && !tiDamageType) return;
        const result = await executeAuthorityAsGM("invokeAtryl", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement, tiDamageType,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === KOJASTRI_CONTENT_ID) {
        if (placement === "repertoire") {
            const energyType = await chooseKojastriEnergyType();
            if (!energyType) return;
            try { await createKojastriInvocationMessage({ sourceActor, record, energyType, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Kojastri repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const tiDamageType = await chooseTiDamageTypeForApplication({ sourceActor, applicationId, placement });
        if ((sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? [])
            .some((entry) => entry?.applicationId === applicationId && entry?.diacritic?.contentId === "runesmith.diacritic.ti") && !tiDamageType) return;
        const result = await executeAuthorityAsGM("invokeKojastri", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement, tiDamageType,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === ORALOQ_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createOraloqInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Oraloq repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const result = await executeAuthorityAsGM("invokeOraloq", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === THULLAX_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createThullaxInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Thullax repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const tiDamageType = await chooseTiDamageTypeForApplication({ sourceActor, applicationId, placement });
        if ((sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).some((entry) => entry?.applicationId === applicationId && entry?.diacritic?.contentId === "runesmith.diacritic.ti") && !tiDamageType) return;
        const result = await executeAuthorityAsGM("invokeThullax", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement, tiDamageType,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === LYSKEL_CONTENT_ID) {
        if (placement === "repertoire") {
            try { await createLyskelInvocationMessage({ sourceActor, record, placement }); }
            catch (error) { console.error("Oleg's QoL | Failed to post Lyskel repertoire invocation.", error); ui.notifications.error(localizeModule("Runesmith.error.invokeFailed")); }
            return;
        }
        const application = (sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? []).find((entry) => entry?.applicationId === applicationId);
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.actor?.uuid === application?.bearerActorUuid) ?? null;
        if (!bearerToken) { ui.notifications.error(localizeModule("Runesmith.lyskelBearerTokenRequired")); return; }
        const tiDamageType = await chooseTiDamageTypeForApplication({ sourceActor, applicationId, placement });
        if (application?.diacritic?.contentId === "runesmith.diacritic.ti" && !tiDamageType) return;
        const result = await executeAuthorityAsGM("invokeLyskel", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement, bearerTokenUuid: bearerToken.document.uuid, tiDamageType,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === HOLTRIK_CONTENT_ID) {
        if (placement === "repertoire") {
            try {
                await createHoltrikInvocationMessage({ sourceActor, record, placement });
            } catch (error) {
                console.error("Oleg's QoL | Failed to post Holtrik repertoire invocation.", error);
                ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
            }
            return;
        }
        const result = await executeAuthorityAsGM("invokeHoltrik", {
            sourceActorUuid: sourceActor.uuid, runeUuid: record.uuid, contentId: record.contentId, applicationId, placement,
        }, { notify: false });
        if (!result?.ok) {
            ui.notifications.warn(localizeModule(result?.code === "holtrik-shield-cannot-raise"
                ? "Runesmith.error.holtrikShieldCannotRaise"
                : "Runesmith.error.invokeUnavailable"));
        }
        return;
    }

    if (record.contentId === BARUIEL_CONTENT_ID) {
        if (placement === "repertoire") {
            try {
                await createBaruielInvocationMessage({ sourceActor, record, placement });
            } catch (error) {
                console.error("Oleg's QoL | Failed to post Baruiel repertoire invocation.", error);
                ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
            }
            return;
        }
        const application = (sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? [])
            .find((entry) => entry?.applicationId === applicationId && entry?.contentId === BARUIEL_CONTENT_ID) ?? null;
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.actor?.uuid === application?.bearerActorUuid) ?? null;
        if (!bearerToken) {
            ui.notifications.error(localizeModule("Runesmith.baruielBearerTokenRequired"));
            return;
        }
        const result = await executeAuthorityAsGM("invokeBaruiel", {
            sourceActorUuid: sourceActor.uuid,
            runeUuid: record.uuid,
            contentId: record.contentId,
            applicationId,
            placement,
            bearerTokenUuid: bearerToken.document.uuid,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    if (record.contentId === OLJINEX_CONTENT_ID) {
        if (placement === "repertoire") {
            try {
                await createOljinexInvocationMessage({ sourceActor, record, placement });
            } catch (error) {
                console.error("Oleg's QoL | Failed to post Oljinex repertoire invocation.", error);
                ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
            }
            return;
        }
        const application = (sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[placement] ?? [])
            .find((entry) => entry?.applicationId === applicationId && entry?.contentId === OLJINEX_CONTENT_ID) ?? null;
        const bearerToken = canvas.tokens?.placeables?.find((token) => token.actor?.uuid === application?.bearerActorUuid) ?? null;
        if (!bearerToken) {
            ui.notifications.error(localizeModule("Runesmith.oljinexBearerTokenRequired"));
            return;
        }
        const result = await executeAuthorityAsGM("invokeOljinex", {
            sourceActorUuid: sourceActor.uuid,
            runeUuid: record.uuid,
            contentId: record.contentId,
            applicationId,
            placement,
            bearerTokenUuid: bearerToken.document.uuid,
        }, { notify: false });
        if (!result?.ok) ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
        return;
    }

    try {
        const fob = hasFobInvocationApplication(sourceActor, { contentId: record.contentId, applicationId, placement });
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
            content: `<p>${escapeHtml(localizeModule("Runesmith.invokeMessage", { name: record.name }))}</p>`,
            flags: {
                [MODULE_ID]: {
                    runesmithInvoke: {
                        runeUuid: record.uuid,
                        applicationId,
                        placement,
                        sourceActorUuid: sourceActor.uuid,
                        ...(fob ? { fob: true } : {}),
                    },
                },
            },
        });
    } catch (error) {
        console.error("Oleg's QoL | Failed to post Runesmith invocation message.", {
            sourceActorUuid: sourceActor.uuid,
            runeUuid: record.uuid,
            applicationId,
            placement,
            error,
        });
        ui.notifications.error(localizeModule("Runesmith.error.invokeFailed"));
    }
}

function getRunicSpecificActionName(type) {
    return {
        [RUNIC_ENTRY_ACTIONS.RUNE_SAVE]: "save",
        [RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE]: "damage",
        [RUNIC_ENTRY_ACTIONS.RUNE_DIACRITIC_DAMAGE]: "diacritic-damage",
        [RUNIC_ENTRY_ACTIONS.RUNE_TEMPLATE]: "template",
        [RUNIC_ENTRY_ACTIONS.RUNE_DIACRITIC_TEMPLATE]: "diacritic-template",
        [RUNIC_ENTRY_ACTIONS.RUNE_EFFECT]: "effect",
    }[type] ?? null;
}

function getRunicSpecificActionRoot(element) {
    return element?.closest?.("li.chat-message, .sheet") ?? element?.parentElement ?? null;
}

function getRunicSpecificSourceActorUuid(context) {
    return context.actor?.uuid ??
        context.element?.dataset?.olegsQolSourceActorUuid ??
        null;
}

function getRunicSpecificRuneUuid(intent, context) {
    return runeRegistry.get(intent.contentId)?.uuid ??
        context.element?.dataset?.olegsQolRuneUuid ??
        null;
}

function getRunicSpecificDataset(context, key) {
    return context.element?.dataset?.[key];
}

function getRunicSpecificSaveMode(intent, context, key) {
    return getRunicSpecificDataset(context, key) ??
        (intent.placement === "repertoire" ? "inline" : null);
}

async function runRunicEntryVisibilityAction({ enabled, confirm = false, errorKey, context }) {
    const { actor, sheet, root } = context;
    if (!isRunesmithChangesEnabled()) return;
    try {
        if (!canManageRunicEntry(actor) || isRunicEntryEnabled(actor) === enabled) return;
        if (confirm && !(await confirmRunicEntryRemoval())) return;
        if (!canManageRunicEntry(actor) || isRunicEntryEnabled(actor) === enabled) return;

        await actor.update(getRunicEntryFlagUpdate(enabled));
        await injectRunicEntry(sheet, getApplicationElement(sheet.element));
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Failed to ${enabled ? "add" : "remove"} Runic Entry.`,
            { actorId: actor?.id, error }
        );
        ui.notifications.error(localizeModule(errorKey));
    }
}

async function toggleRunicEntryEmptyLevels() {
    if (!isRunesmithChangesEnabled()) return;
    try {
        const hideEmptyLevels = !getHideEmptyRunicLevels();
        await game.settings.set(
            MODULE_ID,
            RUNESMITH_HIDE_EMPTY_LEVELS_SETTING,
            hideEmptyLevels
        );
        document.querySelectorAll(".olegs-qol-runic-entry").forEach((entry) =>
            applyRunicEntryEmptyLevelVisibility(entry, hideEmptyLevels)
        );
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Failed to update empty Runic Entry level visibility.`,
            error
        );
    }
}

function hasRunicSpecificActionData(actor, contentId) {
    return Boolean({
        [FEIKRIS_CONTENT_ID]: getFeikrisInvocationData,
        [RANSHU_CONTENT_ID]: getRanshuInvocationData,
        [CAMONICA_CONTENT_ID]: getCamonicaInvocationData,
        [ORALOQ_CONTENT_ID]: getOraloqInvocationData,
        [ATRYL_CONTENT_ID]: getAtrylInvocationData,
        [PLUUNA_CONTENT_ID]: getPluunaInvocationData,
        [KOJASTRI_CONTENT_ID]: getKojastriBaseInvocationData,
        [LYSKEL_CONTENT_ID]: getLyskelInvocationData,
        [ZOHK_CONTENT_ID]: getZohkInvocationData,
        [THULLAX_CONTENT_ID]: getThullaxInvocationData,
        [ESVADIR_CONTENT_ID]: getEsvadirInvocationData,
        [GERMANTRIA_CONTENT_ID]: getGermantriaInvocationData,
    }[contentId]?.(actor));
}

function registerRunicSpecificActions(registry, contentId, types, execute) {
    const surface = [FEIKRIS_CONTENT_ID, PLUUNA_CONTENT_ID].includes(contentId)
        ? "invoke-result"
        : "description";
    for (const type of types) {
        registry.register({
            type,
            contentId,
            placements: "repertoire",
            surface,
            visible: ({ actor }) => hasRunicSpecificActionData(actor, contentId),
        }, execute);
    }
}

function getRunicEntryActionRegistry() {
    if (runicEntryActionRegistry) return runicEntryActionRegistry;
    const registry = new RunicEntryActionRegistry();

    registry.register({
        type: RUNIC_ENTRY_ACTIONS.ENTRY_ADD,
        expose: false,
        exclusive: true,
        disableWhileRunning: true,
    }, ({ context }) => runRunicEntryVisibilityAction({
        enabled: true,
        errorKey: "Runesmith.error.addRunicEntryFailed",
        context,
    }));
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.ENTRY_REMOVE,
        expose: false,
        exclusive: true,
        disableWhileRunning: true,
    }, ({ context }) => runRunicEntryVisibilityAction({
        enabled: false,
        confirm: true,
        errorKey: "Runesmith.error.removeRunicEntryFailed",
        context,
    }));
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.MANAGE_REPERTOIRE,
        expose: false,
    }, ({ context }) => {
        if (isRunesmithChangesEnabled()) return openRunesmithRepertoire(context.actor);
        return null;
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.TOGGLE_EMPTY_LEVELS,
        expose: false,
        exclusive: true,
    }, () => toggleRunicEntryEmptyLevels());
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.TOGGLE_DESCRIPTION,
        placements: ["repertoire", "etched", "traced"],
        expose: false,
    }, ({ intent, context }) => {
        if (!isRunesmithChangesEnabled()) return null;
        return context.controller.toggleDescription({
            intent,
            element: context.element,
        });
    });

    registry.register({
        type: RUNIC_ENTRY_ACTIONS.CHAT,
        placements: ["repertoire", "etched", "traced"],
        visible: ({ record }) => Boolean(record),
    }, async ({ intent, context }) => {
        if (!isRunesmithChangesEnabled()) return;
        const applicationEntry = intent.applicationId
            ? context.etchedEntries.find((entry) => entry.applicationId === intent.applicationId) ??
                context.tracedEntries.find((entry) => entry.applicationId === intent.applicationId)
            : null;
        if (applicationEntry?.diacritic) {
            return sendRunesmithCompositeRuneCardToChat({
                actor: context.actor,
                baseRune: applicationEntry.baseRune,
                diacritic: applicationEntry.diacritic.record,
                compositeName: applicationEntry.compositeName,
            });
        }
        const record = runeRegistry.get(intent.contentId);
        if (record) {
            const actions = getRunicActionButtons({
                sourceActor: context.actor,
                record,
                presentation: "chat-card",
            });
            return sendRunesmithRuneCardToChat({
                actor: context.actor,
                record,
                event: context.event,
                actions,
            });
        }
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.ETCH,
        placements: "repertoire",
        visible: ({ record }) => Boolean(record),
        enabled: ({ canEtch }) => Boolean(canEtch),
        exclusive: true,
    }, ({ intent, context }) => {
        if (!isRunesmithChangesEnabled()) return null;
        return openEtchRunesmithRune({
            actor: context.actor,
            contentId: intent.contentId,
            onChanged: refreshRunicEntryForActor,
        });
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.TRACE,
        placements: "repertoire",
        visible: ({ record }) => record?.kind === "rune",
        enabled: ({ canTrace }) => Boolean(canTrace),
        exclusive: true,
    }, ({ intent, context }) => {
        if (!isRunesmithChangesEnabled()) return null;
        return openTraceRunesmithRune({
            actor: context.actor,
            contentId: intent.contentId,
            onChanged: refreshRunicEntryForActor,
        });
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.INVOKE,
        placements: ["repertoire", "etched", "traced"],
        visible: ({ record }) => record?.kind === "rune",
        exclusive: true,
    }, ({ intent, context }) => {
        if (!isRunesmithChangesEnabled()) return null;
        return invokeRunesmithRune({
            sourceActor: context.actor,
            runeUuid: intent.runeUuid ?? runeRegistry.get(intent.contentId)?.uuid,
            applicationId: intent.applicationId,
            placement: intent.placement,
        });
    });
    for (const contentId of [ULGATUS_CONTENT_ID, AV_DIACRITIC_CONTENT_ID, PER_DIACRITIC_CONTENT_ID, SUN_DIACRITIC_CONTENT_ID, NESH_DIACRITIC_CONTENT_ID]) {
        registry.register({
            type: RUNIC_ENTRY_ACTIONS.CLEAR_COOLDOWN,
            contentId,
            placements: "repertoire",
            visible: ({ cooldown }) => Boolean(cooldown?.active),
            enabled: ({ actor }) => Boolean(game.user?.isGM || actor?.isOwner),
            exclusive: true,
            disableWhileRunning: true,
        }, async ({ intent, context }) => {
            if (!isRunesmithChangesEnabled()) return null;
            const result = await executeAuthorityAsGM("clearRunesmithCooldown", {
                sourceActorUuid: context.actor?.uuid,
                contentId: intent.contentId,
                applicationId: intent.applicationId,
            }, { notify: false });
            // A stale or repeated click is deliberately a quiet no-op, but the
            // new authoritative snapshot must still replace the stale row.
            await refreshRunicEntryForActor(context.actor);
            return result;
        });
    }
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.CONFIGURE,
        placements: "etched",
        visible: ({ configuration, record }) => Boolean(record && configuration?.required),
        exclusive: true,
        disableWhileRunning: true,
    }, ({ intent, context }) => configureEtchedRunesmithApplication({
        actor: context.actor,
        applicationId: intent.applicationId,
        onChanged: refreshRunicEntryForActor,
    }));
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.ATTACH_DIACRITIC,
        placements: ["etched", "traced"],
        visible: ({ record, hasDiacritic }) => Boolean(record && !hasDiacritic),
        exclusive: true,
        disableWhileRunning: true,
    }, ({ intent, context }) => {
        const options = {
            actor: context.actor,
            baseApplicationId: intent.applicationId,
            onChanged: refreshRunicEntryForActor,
        };
        return intent.placement === "traced"
            ? attachTracedRunesmithDiacritic(options)
            : attachEtchedRunesmithDiacritic(options);
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.REPLACE_DIACRITIC,
        placements: ["etched", "traced"],
        visible: ({ hasDiacritic }) => Boolean(hasDiacritic),
        exclusive: true,
        disableWhileRunning: true,
    }, ({ intent, context }) => {
        const options = {
            actor: context.actor,
            baseApplicationId: intent.applicationId,
            onChanged: refreshRunicEntryForActor,
        };
        return intent.placement === "traced"
            ? replaceTracedRunesmithDiacritic(options)
            : replaceEtchedRunesmithDiacritic(options);
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.REMOVE_DIACRITIC,
        placements: ["etched", "traced"],
        visible: ({ hasDiacritic }) => Boolean(hasDiacritic),
        exclusive: true,
        disableWhileRunning: true,
    }, ({ intent, context }) => {
        const options = {
            actor: context.actor,
            baseApplicationId: intent.applicationId,
            onChanged: refreshRunicEntryForActor,
        };
        return intent.placement === "traced"
            ? removeTracedRunesmithDiacritic(options)
            : removeEtchedRunesmithDiacritic(options);
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.REMOVE_APPLICATION,
        placements: ["etched", "traced"],
        exclusive: true,
        disableWhileRunning: true,
    }, async ({ intent, context }) => {
        if (intent.placement === "traced") {
            return removeTracedRunesmithApplication({
                actor: context.actor,
                applicationId: intent.applicationId,
                onChanged: refreshRunicEntryForActor,
            });
        }
        const result = await removeEtchedRunesmithApplicationAndEffect({
            actor: context.actor,
            applicationId: intent.applicationId,
            onChanged: refreshRunicEntryForActor,
        });
        if (!result?.ok) {
            ui.notifications.error(localizeModule("Runesmith.passiveEffects.syncFailed"));
        }
        return result;
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.RUNE_DIACRITIC_DAMAGE,
        placements: ["etched", "traced"],
        expose: false,
    }, async ({ intent, context }) => {
        if (!isRunesmithChangesEnabled()) return;
        const root = getRunicSpecificActionRoot(context.element);
        const modifier = getChatMessageInvocationDiacriticModifier(root);
        const sourceActorUuid = getRunicSpecificSourceActorUuid(context);
        if (!isInvocationDiacriticModifier(modifier) || modifier.contentId !== "runesmith.diacritic.inth" ||
            modifier.sourceActorUuid !== sourceActorUuid || modifier.baseRuneContentId !== intent.contentId) {
            throw new Error("Inth persistent fire damage is unavailable.");
        }
        const sourceActor = await fromUuid(sourceActorUuid);
        if (!getRunesmithPrimaryClass(sourceActor) || !(game.user?.isGM || sourceActor?.isOwner)) {
            throw new Error("Inth persistent fire damage is unavailable.");
        }
        await openInvocationDamageRoll({ sourceActor, root, formula: "2d4[persistent,fire]", modifier });
    });
    registry.register({
        type: RUNIC_ENTRY_ACTIONS.RUNE_DIACRITIC_TEMPLATE,
        placements: ["etched", "traced"],
        expose: false,
        exclusive: true,
        disableWhileRunning: true,
    }, ({ intent, context }) => runEnManualEmanation({
        messageId: getRunicSpecificDataset(context, "olegsQolEnMessageId"),
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        bearerActorUuid: getRunicSpecificDataset(context, "olegsQolEnBearerActorUuid"),
        contentId: intent.contentId,
        placement: intent.placement,
        applicationId: intent.applicationId,
    }));

    registerRunicSpecificActions(registry, MARSSYL_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
    ], ({ intent, context }) => runMarssylRepertoireSaveAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
    }));

    registerRunicSpecificActions(registry, FEIKRIS_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_TEMPLATE,
    ], ({ intent, context }) => runFeikrisManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        bearerActorUuid: getRunicSpecificDataset(context, "olegsQolTemplateActorUuid") ??
            context.actor?.uuid ??
            null,
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolFeikrisSaveMode"),
    }));
    registerRunicSpecificActions(registry, RANSHU_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runRanshuManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolRanshuSaveMode"),
        invocationId: getRunicSpecificDataset(context, "olegsQolRanshuInvocationId"),
        damageFormula: getRunicSpecificDataset(context, "olegsQolRanshuDamageFormula"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, CAMONICA_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runCamonicaManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolCamonicaSaveMode"),
        invocationId: getRunicSpecificDataset(context, "olegsQolCamonicaInvocationId"),
        damageFormula: getRunicSpecificDataset(context, "olegsQolCamonicaDamageFormula"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, ORALOQ_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runOraloqManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        bearerActorUuid: getRunicSpecificDataset(context, "olegsQolOraloqBearerActorUuid") ?? null,
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolOraloqSaveMode"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, ATRYL_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runAtrylManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolAtrylSaveMode"),
        invocationId: getRunicSpecificDataset(context, "olegsQolAtrylInvocationId"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, PLUUNA_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
    ], ({ intent, context }) => runAtrylManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolAtrylSaveMode"),
        invocationId: getRunicSpecificDataset(context, "olegsQolAtrylInvocationId"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, KOJASTRI_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runKojastriManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        energyType: getRunicSpecificDataset(context, "olegsQolKojastriEnergy"),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolKojastriSaveMode"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, LYSKEL_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runLyskelManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolLyskelSaveMode"),
        invocationId: getRunicSpecificDataset(context, "olegsQolLyskelInvocationId"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, ZOHK_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
    ], ({ intent, context }) => runZohkSaveAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolZohkSaveMode"),
    }));
    registerRunicSpecificActions(registry, THULLAX_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runThullaxManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolThullaxSaveMode"),
        invocationId: getRunicSpecificDataset(context, "olegsQolThullaxInvocationId"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, ESVADIR_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
    ], ({ intent, context }) => runEsvadirManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolEsvadirSaveMode"),
        invocationId: getRunicSpecificDataset(context, "olegsQolEsvadirInvocationId"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, CRUONIGN_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_SAVE,
        RUNIC_ENTRY_ACTIONS.RUNE_DAMAGE,
        RUNIC_ENTRY_ACTIONS.RUNE_TEMPLATE,
        RUNIC_ENTRY_ACTIONS.RUNE_EFFECT,
    ], ({ intent, context }) => runCruonignManualAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        action: getRunicSpecificActionName(intent.type),
        saveMode: getRunicSpecificSaveMode(intent, context, "olegsQolCruonignSaveMode"),
        root: getRunicSpecificActionRoot(context.element),
    }));
    registerRunicSpecificActions(registry, GERMANTRIA_CONTENT_ID, [
        RUNIC_ENTRY_ACTIONS.RUNE_EFFECT,
    ], ({ intent, context }) => runGermantriaHealingAction({
        sourceActorUuid: getRunicSpecificSourceActorUuid(context),
        runeUuid: getRunicSpecificRuneUuid(intent, context),
        root: getRunicSpecificActionRoot(context.element),
    }));

    runicEntryActionRegistry = registry;
    return registry;
}

function getRunicActionButtons({ sourceActor, record, presentation }) {
    const layout = presentation === "chat-card" ? "rune-card" : "repertoire";
    const saveMode = presentation === "repertoire" ? "inline" : "dialog";
    if (record?.contentId === CRUONIGN_CONTENT_ID && getCruonignInvocationData(sourceActor)) {
        return getCruonignActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === GERMANTRIA_CONTENT_ID && getGermantriaInvocationData(sourceActor)) {
        return getGermantriaActionButtons({ sourceActor, record, layout });
    }
    if (record?.contentId === ATRYL_CONTENT_ID && getAtrylInvocationData(sourceActor)) {
        return getAtrylActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === PLUUNA_CONTENT_ID && getPluunaInvocationData(sourceActor)) {
        return getAtrylActionButtons({
            sourceActor,
            record,
            saveMode,
            layout,
            includeDamage: false,
            saveLabelKey: "Runesmith.pluunaFortitudeSaveButton",
            saveLabelMultiline: true,
        });
    }
    if (record?.contentId === FEIKRIS_CONTENT_ID && getFeikrisInvocationData(sourceActor)) {
        return getFeikrisActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === KOJASTRI_CONTENT_ID && getKojastriBaseInvocationData(sourceActor)) {
        return getKojastriActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === RANSHU_CONTENT_ID && getRanshuInvocationData(sourceActor)) {
        return getRanshuActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === CAMONICA_CONTENT_ID && getCamonicaInvocationData(sourceActor)) {
        return getCamonicaActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === ORALOQ_CONTENT_ID && getOraloqInvocationData(sourceActor)) {
        return getOraloqActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === THULLAX_CONTENT_ID && getThullaxInvocationData(sourceActor)) {
        return getThullaxActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === ESVADIR_CONTENT_ID && getEsvadirInvocationData(sourceActor)) {
        return getEsvadirActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === LYSKEL_CONTENT_ID && getLyskelInvocationData(sourceActor)) {
        return getLyskelActionButtons({ sourceActor, record, saveMode, layout });
    }
    if (record?.contentId === ZOHK_CONTENT_ID && getZohkInvocationData(sourceActor)) {
        return getZohkActionButtons({ sourceActor, record, saveMode, layout });
    }
    return "";
}

function getRunicEntryDescriptionActions(actor, record, descriptionKey) {
    if (descriptionKey !== record.contentId) return "";
    const pilotActions = getRunicActionButtons({
        sourceActor: actor,
        record,
        presentation: "repertoire",
    });
    if (pilotActions) return pilotActions;
    return "";
}

function createRunicEntryDescriptionLoader(
    actor,
    groups,
    etchedEntries = [],
    tracedEntries = []
) {
    const recordsByDescriptionKey = new Map(
        groups.flatMap((group) =>
            group.records.map((record) => [record.contentId, record])
        ).concat(etchedEntries.filter((entry) => entry.record).map((entry) => [
            entry.applicationId,
            { baseRune: entry.record, diacritic: entry.diacritic?.record ?? null },
        ])).concat(tracedEntries.filter((entry) => entry.record).map((entry) => [
            entry.applicationId,
            { baseRune: entry.record, diacritic: entry.diacritic?.record ?? null },
        ]))
    );

    return async ({ descriptionKey }) => {
        const source = recordsByDescriptionKey.get(descriptionKey);
        const record = source?.baseRune ?? source;
        const diacritic = source?.diacritic ?? null;
        if (!record) {
            throw new Error(`Runic Entry description source is unavailable: ${descriptionKey}`);
        }

        const document = await fromUuid(record.uuid);
        const rawDescription = document?.system?.description?.value;
        if (document?.documentName !== "Item" || typeof rawDescription !== "string") {
            throw new Error(`Compendium Item ${record.uuid} has no description.`);
        }
        let combinedDescription = await TextEditor.enrichHTML(rawDescription, {
            relativeTo: document,
            rollData:
                actor?.getRollData?.() ??
                document.getRollData?.() ??
                {},
        });

        if (diacritic) {
            const diacriticDocument = await fromUuid(diacritic.uuid);
            const rawDiacriticDescription = diacriticDocument?.system?.description?.value;
            if (
                diacriticDocument?.documentName !== "Item" ||
                typeof rawDiacriticDescription !== "string"
            ) {
                throw new Error(`Compendium Item ${diacritic.uuid} has no description.`);
            }
            const enrichedDiacriticDescription = await TextEditor.enrichHTML(
                rawDiacriticDescription,
                {
                    relativeTo: diacriticDocument,
                    rollData:
                        actor?.getRollData?.() ??
                        diacriticDocument.getRollData?.() ??
                        {},
                }
            );
            combinedDescription += `<section class="olegs-qol-runic-entry__diacritic-description"><header><img src="${escapeHtml(diacritic.img)}" alt=""><strong>${escapeHtml(localizeModule("Runesmith.diacriticLabel"))}: ${escapeHtml(diacritic.name)}</strong><span>${escapeHtml(localizeModule("Runesmith.diacriticType"))}</span></header><div>${enrichedDiacriticDescription}</div></section>`;
        }

        return combinedDescription;
    };
}

async function injectRunicEntry(sheet, html, hookName = "unknown") {
    const root = getApplicationElement(html);
    const actor = sheet?.actor ?? null;
    const primaryClass = actor?.class ?? null;
    const isRunesmith = Boolean(getRunesmithPrimaryClass(actor));
    debugRunicEntry("Render callback entered.", {
        hookName,
        actorUuid: actor?.uuid ?? null,
        actorType: actor?.type ?? null,
        classSlug: primaryClass?.slug ?? null,
        isRunesmith,
    });
    if (!root) {
        debugRunicEntry("Runic Entry insertion skipped.", {
            hookName,
            reason: "dom-root-unavailable",
        });
        return;
    }
    const spellcastingSelector = '[data-group="primary"][data-tab="spellcasting"]';
    const rootMatchesSpellcasting = root.matches(spellcastingSelector);
    const descendantSpellcasting = root.querySelector(spellcastingSelector);
    debugRunicEntry("DOM root received.", {
        hookName,
        tagName: root.tagName,
        classes: [...root.classList],
        dataTab: root.dataset.tab ?? null,
        rootMatchesSpellcasting,
        foundSpellcastingDescendant: Boolean(descendantSpellcasting),
    });
    if (sheet?.constructor?.name !== "CharacterSheetPF2e") {
        debugRunicEntry("Runic Entry insertion skipped.", {
            hookName,
            reason: "unexpected-sheet-class",
            sheetClass: sheet?.constructor?.name ?? null,
        });
        return;
    }

    const existingBeforeCleanup = root.querySelectorAll(
        ".olegs-qol-add-runic-entry, .olegs-qol-runic-entry"
    ).length;
    root
        .querySelectorAll(
            ".olegs-qol-add-runic-entry, .olegs-qol-runic-entry"
        )
        .forEach((element) => element.remove());

    if (!isRunesmithChangesEnabled() || !isRunesmith) {
        if (isRunesmith) runicEntrySheets.set(sheet.actor.uuid, sheet);
        else {
            runicEntrySheets.delete(sheet.actor?.uuid);
        }
        debugRunicEntry("Runic Entry insertion skipped.", {
            hookName,
            reason: !isRunesmithChangesEnabled() ? "runesmith-changes-disabled" : "actor-is-not-runesmith",
            existingRootCountBeforeCleanup: existingBeforeCleanup,
        });
        return;
    }
    runicEntrySheets.set(sheet.actor.uuid, sheet);

    const insertionPoint = getRunicEntryInsertionPoint(root);
    if (!insertionPoint) {
        debugRunicEntry("Runic Entry insertion skipped.", {
            hookName,
            reason: "insertion-point-unavailable",
            existingRootCountBeforeCleanup: existingBeforeCleanup,
        });
        return;
    }

    const { knownSpellsPanel, addSpellcastingEntry, spellcastingEntryList } = insertionPoint;
    knownSpellsPanel
        .querySelectorAll(
            ".olegs-qol-add-runic-entry, .olegs-qol-runic-entry"
        )
        .forEach((element) => element.remove());

    const entryEnabled = isRunicEntryEnabled(sheet.actor);
    const actionRegistry = getRunicEntryActionRegistry();
    const context = {
        entryEnabled,
        canManageEntry: canManageRunicEntry(sheet.actor),
        i18n: game.i18n.translations?.[I18N_PREFIX]?.Runesmith ?? {},
    };

    let viewModel = null;
    let knownRunes = null;
    let etchedRunes = [];
    let tracedRunes = [];
    let hideEmptyRunicLevels = false;
    if (entryEnabled) {
        hideEmptyRunicLevels = getHideEmptyRunicLevels();
        viewModel = await buildRunicEntryViewModel(sheet.actor, {
            actionRegistry,
        });
        etchedRunes = await getEtchedRunesmithEntries(sheet.actor);
        tracedRunes = await getTracedRunesmithEntries(sheet.actor);
        const applicationViews = new Map(
            viewModel.applications.map((application) => [
                application.applicationId,
                application,
            ])
        );
        const attachApplicationView = (entry) => {
            const application = applicationViews.get(entry.applicationId) ?? null;
            const actions = new Map((application?.actions ?? []).map((action) => [action.type, action]));
            return {
                ...entry,
                viewModel: application,
                placement: application?.placement ?? null,
                configuration: application?.configuration ?? null,
                lifecycle: application?.lifecycle ?? null,
                status: application?.status ?? null,
                warnings: application?.warnings ?? [],
                actions: application?.actions ?? [],
                canAttachDiacritic: actions.get(RUNIC_ENTRY_ACTIONS.ATTACH_DIACRITIC)?.enabled ?? false,
                lifecycleLabel: application?.placement === "traced"
                    ? application.lifecycle?.mode === "combat"
                        ? localizeModule("Runesmith.tracedLifecycleCombat")
                        : localizeModule("Runesmith.tracedExpiryManual")
                    : null,
                isDormant: entry.contentId === "runesmith.rune.ulgatus" &&
                    entry.options?.ulgatusState === "cooldown",
            };
        };
        etchedRunes = etchedRunes.map(attachApplicationView);
        tracedRunes = tracedRunes.map(attachApplicationView);
        const knownContentIds = new Set(viewModel.repertoire.knownContentIds);
        const normalEtchedRunes = etchedRunes.filter((entry) =>
            knownContentIds.has(entry.contentId)
        );
        const normalTracedRunes = tracedRunes.filter((entry) =>
            knownContentIds.has(entry.contentId)
        );
        const attentionApplications = [...etchedRunes, ...tracedRunes].filter(
            (entry) => !knownContentIds.has(entry.contentId)
        );
        knownRunes = getKnownRunicEntryGroups(sheet.actor, viewModel);
        Object.assign(context, {
            viewModel,
            classDC: getRunicEntryClassDC(sheet.actor),
            hideEmptyRunicLevels,
            canManageRepertoire: canManageRunesmithRepertoire(sheet.actor),
            knownRuneGroups: knownRunes.groups,
            knownRunesCurrent: knownRunes.current,
            knownRunesMaximum: knownRunes.maximum,
            knownRunesOverLimit: knownRunes.overLimit,
            knownRunesCount: localizeModule("Runesmith.knownRunesCount", {
                current: knownRunes.current,
                maximum: knownRunes.maximum,
            }),
            knownRunesOverLimitText: localizeModule(
                "Runesmith.repertoireExceedsMaximum"
            ),
            hasKnownRunes: knownRunes.groups.some(
                (group) => group.records.length > 0
            ),
            etchedRunes: normalEtchedRunes,
            hasEtchedRunes: normalEtchedRunes.length > 0,
            etchedRunesCount: localizeModule("Runesmith.etchedRunesCount", {
                current: viewModel.etched.usedSlots,
                maximum: viewModel.etched.maximum,
            }),
            etchedRunesCurrent: viewModel.etched.usedSlots,
            etchedRunesMaximum: viewModel.etched.maximum,
            tracedRunes: normalTracedRunes,
            hasTracedRunes: normalTracedRunes.length > 0,
            tracedRunesCount: localizeModule("Runesmith.tracedRunesCount", {
                current: viewModel.traced.current,
            }),
            attentionApplications,
            hasAttentionApplications: attentionApplications.length > 0,
        });
    }

    let rendered;
    try {
        rendered = await foundry.applications.handlebars.renderTemplate(
            RUNIC_ENTRY_TEMPLATE,
            context
        );
    } catch (error) {
        debugRunicEntryError("Runic Entry template rendering failed.", error, {
            hookName,
            actorUuid: actor?.uuid ?? null,
        });
        return;
    }

    if (
        !root.contains(knownSpellsPanel) ||
        !knownSpellsPanel.contains(addSpellcastingEntry)
    ) {
        debugRunicEntry("Runic Entry insertion skipped.", {
            hookName,
            reason: "insertion-point-detached-before-insert",
        });
        return;
    }

    knownSpellsPanel
        .querySelectorAll(
            ".olegs-qol-add-runic-entry, .olegs-qol-runic-entry"
        )
        .forEach((element) => element.remove());

    const fragment = document
        .createRange()
        .createContextualFragment(rendered);
    decorateNeshInvocationButtons(fragment, [...etchedRunes, ...tracedRunes]);
    const elements = [...fragment.children];
    if (
        elements.length !== 1 ||
        !(elements[0].classList.contains("olegs-qol-add-runic-entry") ||
            elements[0].classList.contains("olegs-qol-runic-entry"))
    ) {
        debugRunicEntry("Runic Entry insertion skipped.", {
            hookName,
            reason: "rendered-template-root-invalid",
            rootCount: elements.length,
            rootClasses: elements[0] ? [...elements[0].classList] : [],
        });
        return;
    }

    debugRunicEntry("Inserting Runic Entry.", {
        hookName,
        existingRootCountBeforeCleanup: existingBeforeCleanup,
        insertionTarget: spellcastingEntryList
            ? "known-spells-list"
            : "spellcasting-create-button",
    });
    (spellcastingEntryList ?? addSpellcastingEntry).before(fragment);
    const inserted = elements[0];
    debugRunicEntry("Runic Entry inserted.", {
        hookName,
        rootCountAfterInsert: root.querySelectorAll(
            ".olegs-qol-add-runic-entry, .olegs-qol-runic-entry"
        ).length,
    });
    requestAnimationFrame(() => {
        const stillPresent = root.contains(inserted);
        const styles = stillPresent ? getComputedStyle(inserted) : null;
        debugRunicEntry("Runic Entry post-insert frame check.", {
            hookName,
            stillPresent,
            rootCount: root.querySelectorAll(
                ".olegs-qol-add-runic-entry, .olegs-qol-runic-entry"
            ).length,
            hidden: inserted.hidden,
            display: styles?.display ?? null,
            visibility: styles?.visibility ?? null,
        });
    });
    if (entryEnabled) {
        applyRunicEntryEmptyLevelVisibility(inserted, hideEmptyRunicLevels);
    }
    mountRunicEntryController({
        root: inserted,
        registry: actionRegistry,
        context: {
            actor: sheet.actor,
            sheet,
            viewModel,
            etchedEntries: etchedRunes,
            tracedEntries: tracedRunes,
        },
        loadDescription: entryEnabled
            ? createRunicEntryDescriptionLoader(
                sheet.actor,
                knownRunes.groups,
                etchedRunes,
                tracedRunes
            )
            : null,
        descriptionLabel: (expanded) => localizeModule(
            expanded
                ? "Runesmith.hideRuneDescription"
                : "Runesmith.showRuneDescription"
        ),
        onDescriptionError: (error, { contentId }) => {
            console.error(
                "Oleg's QoL | Failed to load Runesmith rune description.",
                { actorId: sheet.actor?.id, contentId, error }
            );
            ui.notifications.error(
                localizeModule("Runesmith.error.descriptionLoadFailed")
            );
        },
        onActionError: (error, { intent }) => {
            console.error("Oleg's QoL | Runic Entry action failed.", {
                actorId: sheet.actor?.id,
                intent,
                error,
            });
        },
    });
}

function registerRunicEntrySheetHook() {
    const hookName = "renderCharacterSheetPF2e";
    debugRunicEntry("Registering Runic Entry sheet hook.", { hookName });
    Hooks.on(hookName, (sheet, html) =>
        injectRunicEntry(sheet, html, hookName).catch((error) => {
            debugRunicEntryError("Runic Entry render callback failed.", error, {
                hookName,
                actorUuid: sheet?.actor?.uuid ?? null,
            });
        })
    );
}

function isExactGamemaster(user = game.user) {
    if (!user) return false;
    if (typeof user.hasRole === "function") {
        return user.hasRole(CONST.USER_ROLES.GAMEMASTER, true);
    }
    return user.role === CONST.USER_ROLES.GAMEMASTER;
}

function getDevModeMenuText(key) {
    return localizeModule(key);
}

function notifyDevModeAccessDenied() {
    ui.notifications.warn(localizeModule("settings.devMode.denied"));
}

function filterDevModeMenuVisibility(app, html) {
    const SettingsConfigClass =
        foundry.applications?.settings?.SettingsConfig ??
        globalThis.SettingsConfig;
    if (
        typeof SettingsConfigClass !== "function" ||
        !(app instanceof SettingsConfigClass)
    ) {
        return;
    }

    const root =
        getApplicationElement(app?.element) ?? getApplicationElement(html);
    const alignedSettings = [
        {
            key: "automaticSharedStratagem",
            rowClass: "olegs-qol-shared-stratagem-setting",
            headerClass: "olegs-qol-shared-stratagem-setting-header",
        },
        {
            key: "strategicAssessmentEnabled",
            rowClass: "olegs-qol-strategic-assessment-setting",
            headerClass:
                "olegs-qol-strategic-assessment-setting-header",
        },
    ];
    for (const { key, rowClass, headerClass } of alignedSettings) {
        const input = root?.querySelector(`[name="${MODULE_ID}.${key}"]`);
        const row = input?.closest(".form-group");
        if (!row) continue;

        row.classList.add(rowClass);
        const existingHeader = row.querySelector(
            `:scope > .${headerClass}`
        );
        const label = row.querySelector(":scope > label");
        const formFields = input.closest(".form-fields");
        if (!existingHeader && label) {
            const header = row.ownerDocument.createElement("div");
            header.classList.add(headerClass);
            row.insertBefore(header, label);
            header.append(label, input);
            if (formFields?.childElementCount === 0) formFields.remove();
        }
    }

    if (!game.settings.menus.has(DEV_MODE_MENU_ID)) return;

    const menuButton = root?.querySelector(
        `button[data-key="${DEV_MODE_MENU_ID}"]`
    );
    const menuRow = menuButton?.closest(".form-group");
    if (menuRow) menuRow.hidden = !isExactGamemaster();
}

function debugDevModeMenuRegistration() {
    if (!isLocalizationDebugEnabled()) return;

    console.debug("Oleg's QoL | Dev Mode menu", {
        registered: game.settings.menus.has(DEV_MODE_MENU_ID),
        role: game.user?.role,
        gamemasterRole: CONST.USER_ROLES.GAMEMASTER,
        exactGamemaster: isExactGamemaster(),
        menu: game.settings.menus.get(DEV_MODE_MENU_ID),
    });
}

const FormApplicationBase =
    foundry.appv1?.api?.FormApplication ??
    globalThis.FormApplication;

function canUserModifySkillNotebookActor(actor, user = game.user) {
    if (!actor || !user) return false;
    if (typeof actor.testUserPermission === "function") {
        return actor.testUserPermission(
            user,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        );
    }
    return Boolean(actor.isOwner);
}

function getSkillNotebookActorLevel(actor) {
    const level = Number(
        actor?.system?.details?.level?.value ??
        actor?.system?.details?.level ??
        actor?.level ??
        0
    );
    return Number.isFinite(level)
        ? Math.max(0, Math.min(20, Math.floor(level)))
        : 0;
}

function normalizeSkillNotebookRanks(ranks) {
    if (!ranks || typeof ranks !== "object" || Array.isArray(ranks)) {
        return {};
    }

    const normalized = {};
    for (const [level, rank] of Object.entries(ranks)) {
        const numericLevel = Number(level);
        if (
            Number.isInteger(numericLevel) &&
            numericLevel >= 1 &&
            numericLevel <= 20 &&
            SKILL_NOTEBOOK_RANKS.includes(rank) &&
            rank !== ""
        ) {
            normalized[String(numericLevel)] = rank;
        }
    }
    return normalized;
}

function createSkillNotebookLoreId(usedIds = new Set()) {
    let id = "";
    do {
        id = foundry.utils.randomID();
    } while (usedIds.has(id));
    return id;
}

function normalizeSkillNotebookData(source) {
    const raw = source && typeof source === "object" ? source : {};
    const skills = {};

    if (
        raw.skills &&
        typeof raw.skills === "object" &&
        !Array.isArray(raw.skills)
    ) {
        for (const [skill, ranks] of Object.entries(raw.skills)) {
            const normalizedRanks = normalizeSkillNotebookRanks(ranks);
            if (Object.keys(normalizedRanks).length > 0) {
                skills[skill] = normalizedRanks;
            }
        }
    }

    const usedIds = new Set();
    const lores = Array.isArray(raw.lores)
        ? raw.lores
              .filter((lore) => lore && typeof lore === "object")
              .map((lore) => {
                  let id = String(lore.id ?? "").trim();
                  if (!id || usedIds.has(id)) {
                      id = createSkillNotebookLoreId(usedIds);
                  }
                  usedIds.add(id);
                  return {
                      id,
                      name: String(lore.name ?? ""),
                      ranks: normalizeSkillNotebookRanks(lore.ranks),
                  };
              })
        : [];

    return {
        version: SKILL_NOTEBOOK_DATA_VERSION,
        skills,
        lores,
        notes: String(raw.notes ?? ""),
    };
}

function getSkillNotebookRankOptions(selectedRank) {
    return SKILL_NOTEBOOK_RANKS.map((rank) => ({
        value: rank,
        label: rank
            ? `${rank.charAt(0).toUpperCase()}${rank.slice(1)}`
            : "",
        selected: rank === selectedRank,
    }));
}

function getSkillNotebookCells(ranks, levels, rowName, language) {
    return levels.map((level) => {
        const rank = ranks?.[String(level)] ?? "";
        return {
            level,
            rank: rank || "empty",
            options: getSkillNotebookRankOptions(rank),
            label: localizeModule(
                "skillNotebook.cellLabel",
                { skill: rowName, level },
                language
            ),
        };
    });
}

function getSkillNotebookAutomatedCells(
    ranks,
    levels,
    rowName,
    language
) {
    return levels.map((level) => {
        const explicitRank = ranks?.[String(level)] ?? null;
        const inheritedRank = getSkillNotebookEffectiveRank(
            ranks,
            level - 1
        );
        const effectiveRank = getSkillNotebookEffectiveRank(
            ranks,
            level
        );
        const inheritedLabel =
            `${inheritedRank.charAt(0).toUpperCase()}` +
            inheritedRank.slice(1);
        const effectiveLabel =
            `${effectiveRank.charAt(0).toUpperCase()}` +
            effectiveRank.slice(1);
        return {
            level,
            rank: effectiveRank,
            displayRank: effectiveLabel,
            explicit: explicitRank ? "true" : "false",
            options: [
                {
                    value: "",
                    label: localizeModule(
                        "skillNotebookAutomated.inherit",
                        { rank: inheritedLabel },
                        language
                    ),
                    selected: explicitRank === null,
                },
                ...SKILL_NOTEBOOK_RANKS
                    .filter((rank) => rank !== "")
                    .map((rank) => ({
                        value: rank,
                        label:
                            `${rank.charAt(0).toUpperCase()}` +
                            rank.slice(1),
                        selected: explicitRank === rank,
                    })),
            ],
            label: localizeModule(
                "skillNotebook.cellLabel",
                { skill: rowName, level },
                language
            ),
        };
    });
}

function showSkillNotebookLaunchIssue(key) {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    const message = localizeModule(key);
    if (!DialogClass) {
        console.warn(`${MODULE_TITLE} | ${message}`);
        return;
    }

    new DialogClass({
        title: localizeModule("skillNotebook.title"),
        content: `<p>${escapeHtml(message)}</p>`,
        buttons: {
            ok: {
                icon: '<i class="fa-solid fa-check"></i>',
                label: localizeModule("common.ok"),
            },
        },
        default: "ok",
    }).render(true);
}

async function confirmSkillNotebookLoreDeletion(lore) {
    const isFilled =
        String(lore?.name ?? "").trim() !== "" ||
        Object.keys(lore?.ranks ?? {}).length > 0;
    if (!isFilled) return true;

    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (typeof DialogClass?.confirm !== "function") return false;

    return DialogClass.confirm({
        title: localizeModule("skillNotebook.deleteLoreTitle"),
        content: `<p>${escapeHtml(
            localizeModule("skillNotebook.deleteLoreConfirm")
        )}</p>`,
        yes: () => true,
        no: () => false,
        defaultYes: false,
    });
}

class SkillNotebookApplication extends FormApplicationBase {
    constructor(actor, options = {}) {
        super(actor, {
            ...options,
            id: `olegs-qol-skill-notebook-${actor.id}`,
        });
        this.actor = actor;
        this.notebook = normalizeSkillNotebookData(
            actor.getFlag(MODULE_ID, SKILL_NOTEBOOK_FLAG)
        );
        this.displayedLevel = null;
        this.saveTimer = null;
        this.savePromise = Promise.resolve();
        this.dirty = false;
    }

    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: "olegs-qol-skill-notebook",
            classes: ["olegs-qol", "skill-notebook-window"],
            template: `modules/${MODULE_ID}/templates/skill-notebook.hbs`,
            width: 900,
            height: 680,
            resizable: true,
            closeOnSubmit: false,
            submitOnChange: false,
            submitOnClose: false,
        });
    }

    get title() {
        return localizeModule("skillNotebook.windowTitle", {
            actor: this.actor.name,
        });
    }

    getData(options = {}) {
        const data = super.getData(options);
        const language = getModuleLanguage();
        const level = getSkillNotebookActorLevel(this.actor);
        const levels = Array.from({ length: level }, (_, index) => index + 1);
        this.displayedLevel = level;

        const skills = SKILL_NOTEBOOK_SKILLS.map((skill) => {
            const name = `${skill.charAt(0).toUpperCase()}${skill.slice(1)}`;
            return {
                key: skill,
                name,
                cells: getSkillNotebookCells(
                    this.notebook.skills[skill],
                    levels,
                    name,
                    language
                ),
            };
        });

        const lores = this.notebook.lores.map((lore) => ({
            id: lore.id,
            name: lore.name,
            cells: getSkillNotebookCells(
                lore.ranks,
                levels,
                lore.name || "Lore",
                language
            ),
        }));

        return {
            ...data,
            levels,
            levelCount: Math.max(level, 1),
            skills,
            lores,
            notes: this.notebook.notes,
            notesId: `olegs-qol-skill-notebook-notes-${this.actor.id}`,
            i18n: game.i18n.translations?.[I18N_PREFIX] ?? {},
        };
    }

    activateListeners(html) {
        super.activateListeners(html);
        const root = getApplicationElement(html);
        if (!root) return;

        root.addEventListener("submit", (event) => event.preventDefault());

        root.querySelectorAll("select[data-skill]").forEach((select) => {
            select.addEventListener("change", (event) => {
                const skill = event.currentTarget.dataset.skill;
                const level = event.currentTarget.dataset.level;
                this.setRank(
                    this.notebook.skills,
                    skill,
                    level,
                    event.currentTarget.value
                );
                event.currentTarget.dataset.rank =
                    event.currentTarget.value || "empty";
            });
        });

        root.querySelectorAll("select[data-lore-id]").forEach((select) => {
            select.addEventListener("change", (event) => {
                const lore = this.notebook.lores.find(
                    (entry) => entry.id ===
                        event.currentTarget.dataset.loreId
                );
                if (!lore) return;
                this.setRank(
                    { [lore.id]: lore.ranks },
                    lore.id,
                    event.currentTarget.dataset.level,
                    event.currentTarget.value
                );
                event.currentTarget.dataset.rank =
                    event.currentTarget.value || "empty";
            });
        });

        root.querySelectorAll("input[data-lore-name]").forEach((input) => {
            input.addEventListener("input", (event) => {
                const lore = this.notebook.lores.find(
                    (entry) => entry.id ===
                        event.currentTarget.dataset.loreName
                );
                if (!lore) return;
                lore.name = event.currentTarget.value;
                this.scheduleSave();
            });
        });

        root.querySelector("textarea[data-notes]")?.addEventListener(
            "input",
            (event) => {
                this.notebook.notes = event.currentTarget.value;
                this.scheduleSave();
            }
        );

        root.querySelector("[data-action='add-lore']")?.addEventListener(
            "click",
            (event) => {
                event.preventDefault();
                const usedIds = new Set(
                    this.notebook.lores.map((lore) => lore.id)
                );
                this.notebook.lores.push({
                    id: createSkillNotebookLoreId(usedIds),
                    name: "",
                    ranks: {},
                });
                this.scheduleSave();
                this.render(false);
            }
        );

        root.querySelectorAll("[data-action='delete-lore']").forEach(
            (button) => {
                button.addEventListener("click", async (event) => {
                    event.preventDefault();
                    const lore = this.notebook.lores.find(
                        (entry) => entry.id ===
                            event.currentTarget.dataset.loreId
                    );
                    if (
                        !lore ||
                        !(await confirmSkillNotebookLoreDeletion(lore))
                    ) {
                        return;
                    }
                    this.notebook.lores = this.notebook.lores.filter(
                        (entry) => entry.id !== lore.id
                    );
                    this.scheduleSave();
                    this.render(false);
                });
            }
        );
    }

    setRank(collection, key, level, rank) {
        if (!collection[key]) collection[key] = {};
        if (SKILL_NOTEBOOK_RANKS.includes(rank) && rank !== "") {
            collection[key][String(level)] = rank;
        } else {
            delete collection[key][String(level)];
            if (Object.keys(collection[key]).length === 0) {
                delete collection[key];
            }
        }
        this.scheduleSave();
    }

    scheduleSave() {
        this.dirty = true;
        if (this.saveTimer) clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(() => {
            this.saveTimer = null;
            void this.flushSave();
        }, SKILL_NOTEBOOK_SAVE_DELAY_MS);
    }

    async flushSave() {
        if (this.saveTimer) {
            clearTimeout(this.saveTimer);
            this.saveTimer = null;
        }
        if (!this.dirty) {
            await this.savePromise;
            return;
        }

        this.dirty = false;
        const snapshot = foundry.utils.deepClone(this.notebook);
        this.savePromise = this.savePromise
            .catch(() => undefined)
            .then(async () => {
                if (!canUserModifySkillNotebookActor(this.actor)) {
                    throw new Error("Actor update permission was lost.");
                }
                await this.actor.setFlag(
                    MODULE_ID,
                    SKILL_NOTEBOOK_FLAG,
                    snapshot
                );
            })
            .catch((error) => {
                this.dirty = true;
                console.error(
                    `${MODULE_TITLE} | Failed to save Skill Notebook.`,
                    error
                );
                ui.notifications.error(
                    localizeModule("skillNotebook.saveFailed")
                );
            });

        await this.savePromise;
    }

    async _updateObject() {
        await this.flushSave();
    }

    async close(options = {}) {
        await this.flushSave();
        if (skillNotebookApplications.get(this.actor.uuid) === this) {
            skillNotebookApplications.delete(this.actor.uuid);
        }
        return super.close(options);
    }
}

function handleSkillNotebookActorUpdate(actor) {
    const application = skillNotebookApplications.get(actor?.uuid);
    if (
        application &&
        application.displayedLevel !== getSkillNotebookActorLevel(actor)
    ) {
        application.render(false);
    }
}

function openSkillNotebook() {
    const controlled = Array.from(canvas?.tokens?.controlled ?? []);
    if (controlled.length !== 1) {
        showSkillNotebookLaunchIssue("skillNotebook.controlOne");
        return null;
    }

    const token = controlled[0];
    const actor =
        game.actors.get(token?.document?.actorId ?? "") ??
        token?.actor ??
        null;
    if (actor?.type !== "character") {
        showSkillNotebookLaunchIssue("skillNotebook.characterOnly");
        return null;
    }

    if (!canUserModifySkillNotebookActor(actor)) {
        ui.notifications.error(
            localizeModule("skillNotebook.noPermission")
        );
        return null;
    }

    const existing = skillNotebookApplications.get(actor.uuid);
    if (existing) {
        existing.render(false);
        existing.bringToTop?.();
        return existing;
    }

    const application = new SkillNotebookApplication(actor);
    skillNotebookApplications.set(actor.uuid, application);
    application.render(true);
    return application;
}

function getSkillNotebookRankFromValue(value) {
    const numericValue = Number(value);
    return SKILL_NOTEBOOK_VALUE_RANKS[numericValue] ?? null;
}

function getSkillNotebookEffectiveRank(ranks, level) {
    const targetLevel = Math.max(
        0,
        Math.min(20, Math.floor(Number(level) || 0))
    );
    let effectiveRank = "untrained";
    for (let entryLevel = 1; entryLevel <= targetLevel; entryLevel += 1) {
        const rank = ranks?.[String(entryLevel)];
        if (
            SKILL_NOTEBOOK_RANKS.includes(rank) &&
            rank !== ""
        ) {
            effectiveRank = rank;
        }
    }
    return effectiveRank;
}

function migrateSkillNotebookRanksToChangePoints(ranks) {
    const normalized = normalizeSkillNotebookRanks(ranks);
    const points = {};
    let effectiveRank = "untrained";

    const levels = Object.keys(normalized)
        .map(Number)
        .sort((a, b) => a - b);
    for (const level of levels) {
        const rank = normalized[String(level)];
        if (rank === effectiveRank) continue;
        points[String(level)] = rank;
        effectiveRank = rank;
    }
    return points;
}

function setSkillNotebookExternalRankPoint(ranks, level, rank) {
    if (!Number.isInteger(level) || level < 1 || level > 20) return;
    const previousRank = getSkillNotebookEffectiveRank(
        ranks,
        level - 1
    );
    if (rank === previousRank) {
        delete ranks[String(level)];
    } else {
        ranks[String(level)] = rank;
    }
}

function normalizeSkillNotebookAutomatedResetHistory(ranks) {
    const entries = Object.entries(normalizeSkillNotebookRanks(ranks))
        .map(([level, rank]) => ({
            level: Number(level),
            rank,
        }))
        .sort((a, b) => a.level - b.level);
    const placeholderIndexes = new Set();

    for (let index = 0; index < entries.length; index += 1) {
        if (entries[index].rank !== "untrained") continue;

        let endIndex = index;
        while (
            endIndex + 1 < entries.length &&
            entries[endIndex + 1].rank === "untrained" &&
            entries[endIndex + 1].level ===
                entries[endIndex].level + 1
        ) {
            endIndex += 1;
        }

        const previousEntry = entries[index - 1];
        const nextEntry = entries[endIndex + 1];
        if (
            endIndex > index &&
            previousEntry?.rank !== undefined &&
            previousEntry.rank !== "untrained" &&
            nextEntry?.rank !== undefined &&
            nextEntry.rank !== "untrained"
        ) {
            for (
                let placeholderIndex = index;
                placeholderIndex <= endIndex;
                placeholderIndex += 1
            ) {
                placeholderIndexes.add(placeholderIndex);
            }
        }
        index = endIndex;
    }

    const normalized = {};
    let effectiveRank = "untrained";
    let discardedPoints = 0;
    for (const [index, entry] of entries.entries()) {
        if (
            placeholderIndexes.has(index) ||
            entry.rank === effectiveRank
        ) {
            discardedPoints += 1;
            continue;
        }
        normalized[String(entry.level)] = entry.rank;
        effectiveRank = entry.rank;
    }

    return { ranks: normalized, discardedPoints };
}

function createSkillNotebookAutomatedResetFallbackHistory(
    effectiveRank,
    currentLevel
) {
    if (
        effectiveRank === "untrained" ||
        !Number.isInteger(currentLevel) ||
        currentLevel < 1
    ) {
        return {};
    }

    const fallbackPoints = {
        trained: [[1, "trained"]],
        expert: [
            [1, "trained"],
            [2, "expert"],
        ],
        master: [
            [1, "trained"],
            [2, "expert"],
            [7, "master"],
        ],
        legendary: [
            [1, "trained"],
            [2, "expert"],
            [7, "master"],
            [15, "legendary"],
        ],
    };
    const ranks = Object.fromEntries(
        (fallbackPoints[effectiveRank] ?? [])
            .filter(([level]) => level <= currentLevel)
            .map(([level, rank]) => [String(level), rank])
    );

    if (
        getSkillNotebookEffectiveRank(ranks, currentLevel) !==
        effectiveRank
    ) {
        setSkillNotebookExternalRankPoint(
            ranks,
            currentLevel,
            effectiveRank
        );
    }
    return normalizeSkillNotebookAutomatedResetHistory(ranks).ranks;
}

function getSkillNotebookAutomatedResetBackupRanks(
    backup,
    { skill = null, lore = null } = {}
) {
    if (!backup || typeof backup !== "object") return null;
    if (skill) {
        return backup.skillChangePoints?.[skill] ?? null;
    }
    if (!lore || !Array.isArray(backup.loreChangePoints)) {
        return null;
    }

    const backupLore = backup.loreChangePoints.find(
        (entry) =>
            (lore.itemId && entry?.itemId === lore.itemId) ||
            (lore.itemUuid && entry?.itemUuid === lore.itemUuid) ||
            entry?.id === lore.id
    );
    return backupLore?.ranks ?? null;
}

function restoreSkillNotebookAutomatedResetHistory({
    effectiveRank,
    currentLevel,
    backups,
    skill = null,
    lore = null,
}) {
    if (effectiveRank === "untrained") return {};

    const candidates = backups
        .map((backup, sourceIndex) => {
            const backupRanks =
                getSkillNotebookAutomatedResetBackupRanks(backup, {
                    skill,
                    lore,
                });
            if (!backupRanks) return null;

            const normalized =
                normalizeSkillNotebookAutomatedResetHistory(
                    backupRanks
                );
            if (
                Object.keys(normalized.ranks).length === 0 ||
                getSkillNotebookEffectiveRank(
                    normalized.ranks,
                    currentLevel
                ) !== effectiveRank
            ) {
                return null;
            }
            return {
                ...normalized,
                sourceIndex,
            };
        })
        .filter(Boolean)
        .sort(
            (left, right) =>
                left.discardedPoints - right.discardedPoints ||
                left.sourceIndex - right.sourceIndex
        );

    return (
        candidates[0]?.ranks ??
        createSkillNotebookAutomatedResetFallbackHistory(
            effectiveRank,
            currentLevel
        )
    );
}

function normalizeSkillNotebookAutomatedData(source) {
    const raw = source && typeof source === "object" ? source : {};
    const normalized = {
        ...foundry.utils.deepClone(raw),
        ...normalizeSkillNotebookData(raw),
    };
    const requiresMigration =
        Number(raw.version) !==
        SKILL_NOTEBOOK_AUTOMATED_DATA_VERSION;

    normalized.version = SKILL_NOTEBOOK_AUTOMATED_DATA_VERSION;
    normalized.skills = Object.fromEntries(
        Object.entries(normalized.skills).map(([skill, ranks]) => [
            skill,
            requiresMigration
                ? migrateSkillNotebookRanksToChangePoints(ranks)
                : normalizeSkillNotebookRanks(ranks),
        ])
    );

    normalized.initialized = raw.initialized === true;
    normalized.lores = normalized.lores.map((lore) => {
        const rawLore = Array.isArray(raw.lores)
            ? raw.lores.find(
                  (entry) =>
                      entry &&
                      typeof entry === "object" &&
                      String(entry.id ?? "").trim() === lore.id
              )
            : null;
        return {
            ...(rawLore && typeof rawLore === "object"
                ? foundry.utils.deepClone(rawLore)
                : {}),
            ...lore,
            ranks: requiresMigration
                ? migrateSkillNotebookRanksToChangePoints(lore.ranks)
                : normalizeSkillNotebookRanks(lore.ranks),
            itemId: String(rawLore?.itemId ?? "").trim() || null,
            itemUuid: String(rawLore?.itemUuid ?? "").trim() || null,
        };
    });
    normalized.backup =
        raw.backup && typeof raw.backup === "object"
            ? foundry.utils.deepClone(raw.backup)
            : null;

    return normalized;
}

function isSkillNotebookAutomatedMigrationNeeded(source) {
    return (
        Number(source?.version) !==
        SKILL_NOTEBOOK_AUTOMATED_DATA_VERSION
    );
}

function getSkillNotebookAutomatedUpdateOptions(kind) {
    return {
        [MODULE_ID]: {
            [`skillNotebookAutomated${kind}`]: true,
        },
    };
}

function isSkillNotebookAutomatedUpdate(options, kind) {
    return Boolean(
        options?.[MODULE_ID]?.[`skillNotebookAutomated${kind}`]
    );
}

function skillNotebookAutomatedChangeTouches(changes, paths) {
    if (!changes || typeof changes !== "object") return false;
    const changedKeys = Object.keys(changes);
    return paths.some((path) => {
        if (foundry.utils.hasProperty(changes, path)) return true;
        return changedKeys.some(
            (key) =>
                key === path ||
                key.startsWith(`${path}.`)
        );
    });
}

function getSkillNotebookAutomatedLoreItems(actor) {
    return actor?.items?.filter((item) => item.type === "lore") ?? [];
}

function readSkillNotebookAutomatedActorState(actor) {
    const skills = {};
    for (const skill of SKILL_NOTEBOOK_SKILLS) {
        const rank = getSkillNotebookRankFromValue(
            actor?.system?.skills?.[skill]?.rank
        );
        if (!rank) {
            throw new Error(
                `Unsupported PF2e skill rank at system.skills.${skill}.rank`
            );
        }
        skills[skill] = rank;
    }

    const lores = getSkillNotebookAutomatedLoreItems(actor).map((item) => {
        const rank = getSkillNotebookRankFromValue(
            item.system?.proficient?.value
        );
        if (!rank) {
            throw new Error(
                `Unsupported PF2e Lore rank on Item ${item.id}`
            );
        }
        return {
            itemId: item.id,
            itemUuid: item.uuid,
            name: item.name,
            rank,
            numericRank: SKILL_NOTEBOOK_RANK_VALUES[rank],
        };
    });

    return { skills, lores };
}

function readSkillNotebookAutomatedResetRankState(actor) {
    const skills = {};
    for (const skill of SKILL_NOTEBOOK_SKILLS) {
        const baseRank = Number(
            actor?._source?.system?.skills?.[skill]?.rank ?? 0
        );
        const effectiveRank = Number(
            actor?.system?.skills?.[skill]?.rank
        );
        skills[skill] = {
            type: "standard skill",
            name:
                actor?.skills?.[skill]?.label ??
                actor?.system?.skills?.[skill]?.label ??
                skill,
            slug: skill,
            updatePath: `system.skills.${skill}.rank`,
            baseRank,
            effectiveRank,
            effectiveRankName:
                getSkillNotebookRankFromValue(effectiveRank),
        };
    }

    const lores = getSkillNotebookAutomatedLoreItems(actor).map(
        (item) => {
            const baseRank = Number(
                item?._source?.system?.proficient?.value ?? 0
            );
            const effectiveRank = Number(
                item.system?.proficient?.value
            );
            return {
                type: "Lore",
                name: item.name,
                slug: item.slug,
                itemId: item.id,
                itemUuid: item.uuid,
                updatePath: "system.proficient.value",
                baseRank,
                effectiveRank,
                effectiveRankName:
                    getSkillNotebookRankFromValue(effectiveRank),
            };
        }
    );

    return { skills, lores };
}

function logSkillNotebookAutomatedResetRankFailure(
    rankState,
    message =
        "Skill Notebook Automated reset did not persist the requested base rank."
) {
    console.error(
        `${MODULE_TITLE} | ${message}`,
        {
            type: rankState.type,
            name: rankState.name,
            slug: rankState.slug,
            itemId: rankState.itemId,
            itemUuid: rankState.itemUuid,
            updatePath: rankState.updatePath,
            expectedBaseRank:
                SKILL_NOTEBOOK_RANK_VALUES.untrained,
            actualBaseRank: rankState.baseRank,
            actualEffectiveRank: rankState.effectiveRank,
            actualEffectiveRankName:
                rankState.effectiveRankName,
        }
    );
}

function mergeSkillNotebookAutomatedActorState(
    notebook,
    actorState,
    level,
    { skills = true, lores = true } = {}
) {
    const before = JSON.stringify(notebook);

    if (skills && level >= 1) {
        for (const skill of SKILL_NOTEBOOK_SKILLS) {
            notebook.skills[skill] ??= {};
            setSkillNotebookExternalRankPoint(
                notebook.skills[skill],
                level,
                actorState.skills[skill]
            );
        }
    }

    if (lores) {
        const actorLoreIds = new Set(
            actorState.lores.map((lore) => lore.itemId)
        );
        notebook.lores = notebook.lores.filter(
            (lore) => !lore.itemId || actorLoreIds.has(lore.itemId)
        );

        const usedIds = new Set(
            notebook.lores.map((lore) => lore.id)
        );
        for (const actorLore of actorState.lores) {
            let lore = notebook.lores.find(
                (entry) => entry.itemId === actorLore.itemId
            );
            if (!lore) {
                lore = {
                    id: createSkillNotebookLoreId(usedIds),
                    itemId: actorLore.itemId,
                    itemUuid: actorLore.itemUuid,
                    name: actorLore.name,
                    ranks: {},
                };
                usedIds.add(lore.id);
                notebook.lores.push(lore);
            }

            lore.itemId = actorLore.itemId;
            lore.itemUuid = actorLore.itemUuid;
            lore.name = actorLore.name;
            if (level >= 1) {
                setSkillNotebookExternalRankPoint(
                    lore.ranks,
                    level,
                    actorLore.rank
                );
            }
        }
    }

    return before !== JSON.stringify(notebook);
}

async function saveSkillNotebookAutomatedFlag(actor, notebook) {
    await actor.update(
        {
            [`flags.${MODULE_ID}.${SKILL_NOTEBOOK_AUTOMATED_FLAG}`]:
                foundry.utils.deepClone(notebook),
        },
        getSkillNotebookAutomatedUpdateOptions("FlagSave")
    );
}

function showSkillNotebookAutomatedLaunchIssue(key) {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    const message = localizeModule(key);
    if (!DialogClass) {
        console.warn(`${MODULE_TITLE} | ${message}`);
        return;
    }

    new DialogClass({
        title: localizeModule("skillNotebookAutomated.title"),
        content: `<p>${escapeHtml(message)}</p>`,
        buttons: {
            ok: {
                icon: '<i class="fa-solid fa-check"></i>',
                label: localizeModule("common.ok"),
            },
        },
        default: "ok",
    }).render(true);
}

function promptSkillNotebookAutomatedConfirmation({
    titleKey,
    contentKey,
    confirmKey = "skillNotebookAutomated.confirm",
}) {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) return Promise.resolve(false);

    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        new DialogClass({
            title: localizeModule(titleKey),
            content: `<p>${escapeHtml(localizeModule(contentKey))}</p>`,
            buttons: {
                confirm: {
                    icon: '<i class="fa-solid fa-check"></i>',
                    label: localizeModule(confirmKey),
                    callback: () => finish(true),
                },
                cancel: {
                    icon: '<i class="fa-solid fa-xmark"></i>',
                    label: localizeModule("common.cancel"),
                    callback: () => finish(false),
                },
            },
            default: "cancel",
            close: () => finish(false),
        }).render(true);
    });
}

function createSkillNotebookAutomatedBackup(actorState) {
    return {
        createdAt: Date.now(),
        skills: Object.fromEntries(
            SKILL_NOTEBOOK_SKILLS.map((skill) => [
                skill,
                SKILL_NOTEBOOK_RANK_VALUES[actorState.skills[skill]],
            ])
        ),
        lores: actorState.lores.map((lore) => ({
            itemId: lore.itemId,
            itemUuid: lore.itemUuid,
            name: lore.name,
            rank: lore.numericRank,
        })),
    };
}

function createSkillNotebookAutomatedResetBackup(
    actor,
    notebook,
    actorState
) {
    return {
        resetAt: new Date().toISOString(),
        level: getSkillNotebookActorLevel(actor),
        actorSkills: foundry.utils.deepClone(actorState.skills),
        loreItems: actorState.lores.map((lore) => ({
            itemId: lore.itemId,
            itemUuid: lore.itemUuid,
            name: lore.name,
            rank: lore.rank,
        })),
        skillChangePoints: foundry.utils.deepClone(
            notebook.skills
        ),
        loreChangePoints: foundry.utils.deepClone(
            notebook.lores
        ),
        notes: notebook.notes,
    };
}

async function initializeSkillNotebookAutomated(actor, notebook) {
    let actorState;
    try {
        actorState = readSkillNotebookAutomatedActorState(actor);
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Unsupported PF2e Skill Notebook structure.`,
            error
        );
        ui.notifications.error(
            localizeModule("skillNotebookAutomated.unsupportedStructure")
        );
        return null;
    }

    const level = getSkillNotebookActorLevel(actor);
    if (level <= 1) {
        mergeSkillNotebookAutomatedActorState(
            notebook,
            actorState,
            Math.max(level, 1)
        );
        notebook.initialized = true;
        try {
            await saveSkillNotebookAutomatedFlag(actor, notebook);
            return notebook;
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Failed to initialize Skill Notebook Automated.`,
                error
            );
            ui.notifications.error(
                localizeModule("skillNotebookAutomated.saveFailed")
            );
            return null;
        }
    }

    const confirmed = await promptSkillNotebookAutomatedConfirmation({
        titleKey: "skillNotebookAutomated.initializeTitle",
        contentKey: "skillNotebookAutomated.initializeText",
    });
    if (!confirmed) return null;

    try {
        notebook.backup ??=
            createSkillNotebookAutomatedBackup(actorState);
        await saveSkillNotebookAutomatedFlag(actor, notebook);
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Failed to back up Skill Notebook ranks.`,
            error
        );
        ui.notifications.error(
            localizeModule("skillNotebookAutomated.backupFailed")
        );
        return null;
    }

    const skillUpdates = Object.fromEntries(
        SKILL_NOTEBOOK_SKILLS.map((skill) => [
            `system.skills.${skill}.rank`,
            SKILL_NOTEBOOK_RANK_VALUES.untrained,
        ])
    );

    try {
        await actor.update(
            skillUpdates,
            getSkillNotebookAutomatedUpdateOptions("ActorSync")
        );
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Failed to reset PF2e skill ranks.`,
            error
        );
        ui.notifications.error(
            localizeModule("skillNotebookAutomated.actorUpdateFailed")
        );
        return null;
    }

    const loreUpdates = actorState.lores.map((lore) => ({
        _id: lore.itemId,
        "system.proficient.value":
            SKILL_NOTEBOOK_RANK_VALUES.untrained,
    }));
    if (loreUpdates.length > 0) {
        try {
            await actor.updateEmbeddedDocuments(
                "Item",
                loreUpdates,
                getSkillNotebookAutomatedUpdateOptions("LoreSync")
            );
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Failed to reset PF2e Lore ranks.`,
                error
            );
            ui.notifications.error(
                localizeModule("skillNotebookAutomated.loreUpdateFailed")
            );
            return null;
        }
    }

    for (const skill of SKILL_NOTEBOOK_SKILLS) {
        notebook.skills[skill] = {};
    }

    const usedIds = new Set();
    notebook.lores = actorState.lores.map((lore) => {
        const id = createSkillNotebookLoreId(usedIds);
        usedIds.add(id);
        return {
            id,
            itemId: lore.itemId,
            itemUuid: lore.itemUuid,
            name: lore.name,
            ranks: {},
        };
    });
    notebook.initialized = true;

    try {
        await saveSkillNotebookAutomatedFlag(actor, notebook);
        return notebook;
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Failed to save initialized Skill Notebook Automated.`,
            error
        );
        ui.notifications.error(
            localizeModule("skillNotebookAutomated.saveFailed")
        );
        return null;
    }
}

class SkillNotebookAutomatedApplication extends FormApplicationBase {
    constructor(actor, notebook, options = {}) {
        super(actor, {
            ...options,
            id: `olegs-qol-skill-notebook-automated-${actor.id}`,
        });
        this.actor = actor;
        this.notebook = normalizeSkillNotebookAutomatedData(notebook);
        this.displayedLevel = null;
        this.saveTimer = null;
        this.savePromise = Promise.resolve();
        this.operationPromise = Promise.resolve();
        this.loreNameTimers = new Map();
        this.revision = 0;
        this.savedRevision = 0;
        this.dirty = false;
        this.renderPending = false;
        this._isAutomatedNotebookClosing = false;
        this._isAutomatedNotebookResetting = false;
        this._resetSkillsListenerRoot = null;
        this._boundResetSkillsClick =
            this.handleResetSkillsClick.bind(this);
        this.structureWarningShown = false;
    }

    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: "olegs-qol-skill-notebook-automated",
            classes: [
                "olegs-qol",
                "skill-notebook-window",
                "skill-notebook-automated-window",
            ],
            template: `modules/${MODULE_ID}/templates/skill-notebook.hbs`,
            width: 900,
            height: 680,
            resizable: true,
            closeOnSubmit: false,
            submitOnChange: false,
            submitOnClose: false,
        });
    }

    get title() {
        return localizeModule("skillNotebookAutomated.windowTitle", {
            actor: this.actor.name,
        });
    }

    getData(options = {}) {
        const data = super.getData(options);
        const language = getModuleLanguage();
        const level = getSkillNotebookActorLevel(this.actor);
        const levels = Array.from({ length: level }, (_, index) => index + 1);
        this.displayedLevel = level;

        const skills = SKILL_NOTEBOOK_SKILLS.map((skill) => {
            const name = `${skill.charAt(0).toUpperCase()}${skill.slice(1)}`;
            return {
                key: skill,
                name,
                cells: getSkillNotebookAutomatedCells(
                    this.notebook.skills[skill],
                    levels,
                    name,
                    language
                ),
            };
        });
        const lores = this.notebook.lores.map((lore) => ({
            id: lore.id,
            name: lore.name,
            cells: getSkillNotebookAutomatedCells(
                lore.ranks,
                levels,
                lore.name || "Lore",
                language
            ),
        }));

        return {
            ...data,
            levels,
            levelCount: Math.max(level, 1),
            skills,
            lores,
            notes: this.notebook.notes,
            isSkillNotebookAutomated: true,
            notesId:
                `olegs-qol-skill-notebook-automated-notes-${this.actor.id}`,
            i18n: game.i18n.translations?.[I18N_PREFIX] ?? {},
        };
    }

    activateListeners(html) {
        super.activateListeners(html);
        const root = getApplicationElement(html);
        if (!root) return;

        root.addEventListener("submit", (event) => event.preventDefault());

        root.querySelectorAll("select[data-skill]").forEach((select) => {
            select.addEventListener("change", (event) => {
                void this.handleSkillRankChange(
                    event.currentTarget.dataset.skill,
                    Number(event.currentTarget.dataset.level),
                    event.currentTarget.value
                );
            });
        });

        root.querySelectorAll("select[data-lore-id]").forEach((select) => {
            select.addEventListener("change", (event) => {
                void this.handleLoreRankChange(
                    event.currentTarget.dataset.loreId,
                    Number(event.currentTarget.dataset.level),
                    event.currentTarget.value
                );
            });
        });

        root.querySelectorAll("input[data-lore-name]").forEach((input) => {
            input.addEventListener("input", (event) => {
                const lore = this.notebook.lores.find(
                    (entry) => entry.id ===
                        event.currentTarget.dataset.loreName
                );
                if (!lore) return;
                lore.name = event.currentTarget.value;
                this.markDirty();
                this.scheduleLoreNameSync(lore.id);
            });
        });

        root.querySelector("textarea[data-notes]")?.addEventListener(
            "input",
            (event) => {
                this.notebook.notes = event.currentTarget.value;
                this.markDirty();
            }
        );

        root.querySelector("[data-action='add-lore']")?.addEventListener(
            "click",
            (event) => {
                event.preventDefault();
                const usedIds = new Set(
                    this.notebook.lores.map((lore) => lore.id)
                );
                this.notebook.lores.push({
                    id: createSkillNotebookLoreId(usedIds),
                    itemId: null,
                    itemUuid: null,
                    name: "",
                    ranks: {},
                });
                this.markDirty();
                this.requestRender();
            }
        );

        root.querySelectorAll("[data-action='delete-lore']").forEach(
            (button) => {
                button.addEventListener("click", (event) => {
                    event.preventDefault();
                    void this.handleLoreDeletion(
                        event.currentTarget.dataset.loreId
                    );
                });
            }
        );

        this._resetSkillsListenerRoot?.removeEventListener(
            "click",
            this._boundResetSkillsClick
        );
        root.removeEventListener(
            "click",
            this._boundResetSkillsClick
        );
        root.addEventListener(
            "click",
            this._boundResetSkillsClick
        );
        this._resetSkillsListenerRoot = root;
    }

    queueOperation(operation) {
        this.operationPromise = this.operationPromise
            .catch(() => undefined)
            .then(operation);
        return this.operationPromise;
    }

    setNotebookRank(ranks, level, rank) {
        if (SKILL_NOTEBOOK_RANKS.includes(rank) && rank !== "") {
            ranks[String(level)] = rank;
        } else {
            delete ranks[String(level)];
        }
    }

    markDirty() {
        this.revision += 1;
        this.dirty = true;
        if (this.saveTimer) clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(() => {
            this.saveTimer = null;
            void this.flushFlag();
        }, SKILL_NOTEBOOK_SAVE_DELAY_MS);
    }

    async flushFlag() {
        if (this.saveTimer) {
            clearTimeout(this.saveTimer);
            this.saveTimer = null;
        }
        if (!this.dirty) {
            await this.savePromise;
            return;
        }

        this.dirty = false;
        this.savePromise = this.savePromise
            .catch(() => undefined)
            .then(async () => {
                if (!canUserModifySkillNotebookActor(this.actor)) {
                    throw new Error("Actor update permission was lost.");
                }
                const savingRevision = this.revision;
                const snapshot = foundry.utils.deepClone(this.notebook);
                await saveSkillNotebookAutomatedFlag(
                    this.actor,
                    snapshot
                );
                this.savedRevision = savingRevision;
                this.dirty = this.revision !== savingRevision;
            })
            .catch((error) => {
                this.dirty = true;
                console.error(
                    `${MODULE_TITLE} | Failed to save Skill Notebook Automated.`,
                    error
                );
                ui.notifications.error(
                    localizeModule("skillNotebookAutomated.saveFailed")
                );
            });

        await this.savePromise;
    }

    requestRender() {
        if (
            this._isAutomatedNotebookClosing ||
            !this.rendered ||
            this.renderPending
        ) {
            return;
        }
        this.renderPending = true;
        queueMicrotask(() => {
            this.renderPending = false;
            if (
                !this._isAutomatedNotebookClosing &&
                this.rendered
            ) {
                this.render(false);
            }
        });
    }

    showStructureError(error) {
        console.error(
            `${MODULE_TITLE} | Unsupported PF2e Skill Notebook structure.`,
            error
        );
        if (this.structureWarningShown) return;
        this.structureWarningShown = true;
        ui.notifications.error(
            localizeModule("skillNotebookAutomated.unsupportedStructure")
        );
    }

    async synchronizeFromActor({
        save = true,
        render = true,
        preservePendingLoreNames = true,
    } = {}) {
        return this.queueOperation(async () => {
            if (this._isAutomatedNotebookClosing) return false;

            let actorState;
            try {
                actorState =
                    readSkillNotebookAutomatedActorState(this.actor);
            } catch (error) {
                this.showStructureError(error);
                return false;
            }

            const level = getSkillNotebookActorLevel(this.actor);
            const levelChanged = this.displayedLevel !== level;
            const pendingLoreNames = preservePendingLoreNames
                ? new Map(
                      Array.from(this.loreNameTimers.keys())
                          .map((loreId) => {
                              const lore = this.notebook.lores.find(
                                  (entry) => entry.id === loreId
                              );
                              return lore
                                  ? [loreId, lore.name]
                                  : null;
                          })
                          .filter(Boolean)
                  )
                : new Map();
            const changed = mergeSkillNotebookAutomatedActorState(
                this.notebook,
                actorState,
                level
            );
            for (const [loreId, name] of pendingLoreNames) {
                const lore = this.notebook.lores.find(
                    (entry) => entry.id === loreId
                );
                if (lore) lore.name = name;
            }
            if (changed && save) {
                this.markDirty();
                await this.flushFlag();
            }
            if (render && (changed || levelChanged)) {
                this.requestRender();
            }
            return changed || levelChanged;
        });
    }

    async handleSkillRankChange(skill, level, rank) {
        if (!SKILL_NOTEBOOK_SKILLS.includes(skill)) return;
        const currentLevel = getSkillNotebookActorLevel(this.actor);
        if (
            !Number.isInteger(level) ||
            level < 1 ||
            level > currentLevel ||
            !SKILL_NOTEBOOK_RANKS.includes(rank)
        ) {
            await this.synchronizeFromActor();
            return;
        }

        await this.queueOperation(async () => {
            this.notebook.skills[skill] ??= {};
            const ranks = this.notebook.skills[skill];
            const previousRanks = foundry.utils.deepClone(ranks);
            try {
                this.setNotebookRank(ranks, level, rank);
                const desiredRank = getSkillNotebookEffectiveRank(
                    ranks,
                    currentLevel
                );
                let actualRank = getSkillNotebookRankFromValue(
                    this.actor.system?.skills?.[skill]?.rank
                );
                if (!actualRank) {
                    throw new Error(
                        `PF2e did not expose the current ${skill} rank.`
                    );
                }

                if (actualRank !== desiredRank) {
                    await this.actor.update(
                        {
                            [`system.skills.${skill}.rank`]:
                                SKILL_NOTEBOOK_RANK_VALUES[desiredRank],
                        },
                        getSkillNotebookAutomatedUpdateOptions("ActorSync")
                    );
                    actualRank = getSkillNotebookRankFromValue(
                        this.actor.system?.skills?.[skill]?.rank
                    );
                    if (!actualRank) {
                        throw new Error(
                            `PF2e did not expose the updated ${skill} rank.`
                        );
                    }
                }

                if (actualRank !== desiredRank) {
                    setSkillNotebookExternalRankPoint(
                        ranks,
                        currentLevel,
                        actualRank
                    );
                }
                this.markDirty();
                await this.flushFlag();
                this.requestRender();
            } catch (error) {
                this.notebook.skills[skill] = previousRanks;
                this.requestRender();
                console.error(
                    `${MODULE_TITLE} | Failed to update PF2e skill rank.`,
                    error
                );
                ui.notifications.error(
                    localizeModule(
                        "skillNotebookAutomated.actorUpdateFailed"
                    )
                );
                void this.synchronizeFromActor();
            }
        });
    }

    async handleLoreRankChange(loreId, level, rank) {
        const lore = this.notebook.lores.find(
            (entry) => entry.id === loreId
        );
        if (!lore) return;

        const currentLevel = getSkillNotebookActorLevel(this.actor);
        if (
            !Number.isInteger(level) ||
            level < 1 ||
            level > currentLevel ||
            !SKILL_NOTEBOOK_RANKS.includes(rank)
        ) {
            await this.synchronizeFromActor();
            return;
        }

        if (!lore.itemId) {
            this.setNotebookRank(lore.ranks, level, rank);
            this.markDirty();
            this.requestRender();
            return;
        }

        await this.queueOperation(async () => {
            const item = this.actor.items.get(lore.itemId);
            if (!item || item.type !== "lore") {
                void this.synchronizeFromActor();
                return;
            }

            const previousRanks = foundry.utils.deepClone(lore.ranks);
            try {
                this.setNotebookRank(lore.ranks, level, rank);
                const desiredRank = getSkillNotebookEffectiveRank(
                    lore.ranks,
                    currentLevel
                );
                let actualRank = getSkillNotebookRankFromValue(
                    item.system?.proficient?.value
                );
                if (!actualRank) {
                    throw new Error(
                        "PF2e did not expose the current Lore rank."
                    );
                }

                if (actualRank !== desiredRank) {
                    await item.update(
                        {
                            "system.proficient.value":
                                SKILL_NOTEBOOK_RANK_VALUES[desiredRank],
                        },
                        getSkillNotebookAutomatedUpdateOptions("LoreSync")
                    );
                    actualRank = getSkillNotebookRankFromValue(
                        item.system?.proficient?.value
                    );
                    if (!actualRank) {
                        throw new Error(
                            "PF2e did not expose the updated Lore rank."
                        );
                    }
                }

                if (actualRank !== desiredRank) {
                    setSkillNotebookExternalRankPoint(
                        lore.ranks,
                        currentLevel,
                        actualRank
                    );
                }
                this.markDirty();
                await this.flushFlag();
                this.requestRender();
            } catch (error) {
                lore.ranks = previousRanks;
                this.requestRender();
                console.error(
                    `${MODULE_TITLE} | Failed to update PF2e Lore rank.`,
                    error
                );
                ui.notifications.error(
                    localizeModule(
                        "skillNotebookAutomated.loreUpdateFailed"
                    )
                );
                void this.synchronizeFromActor();
            }
        });
    }

    setResetControlsDisabled(disabled) {
        const element = this.element;
        const root = getApplicationElement(element);
        root?.querySelectorAll(
            "button, input, select, textarea"
        ).forEach((control) => {
            control.disabled = disabled;
        });
    }

    handleResetSkillsClick(event) {
        const button = event.target?.closest?.(
            "[data-action='reset-skills']"
        );
        if (
            !button ||
            !event.currentTarget.contains(button)
        ) {
            return;
        }

        button.disabled = true;
        void this.handleSkillsReset()
            .catch((error) => {
                console.error(
                    `${MODULE_TITLE} | Unexpected Skill Notebook Automated reset error.`,
                    error
                );
                ui.notifications.error(
                    localizeModule(
                        "skillNotebookAutomated.resetFailed"
                    )
                );
            })
            .finally(() => {
                if (button.isConnected) button.disabled = false;
            });
    }

    async handleSkillsReset() {
        if (
            this._isAutomatedNotebookClosing ||
            this._isAutomatedNotebookResetting
        ) {
            return false;
        }

        this._isAutomatedNotebookResetting = true;
        let controlsDisabled = false;
        try {
            const confirmed =
                await promptSkillNotebookAutomatedConfirmation({
                    titleKey:
                        "skillNotebookAutomated.resetTitle",
                    contentKey:
                        "skillNotebookAutomated.resetText",
                    confirmKey:
                        "skillNotebookAutomated.resetConfirm",
                });
            if (
                !confirmed ||
                this._isAutomatedNotebookClosing
            ) {
                return false;
            }

            this.setResetControlsDisabled(true);
            controlsDisabled = true;
            await this.flushLoreNameSynchronizations();
            await this.operationPromise;
            await this.flushFlag();
            if (this.dirty) {
                throw new Error(
                    "Pending Skill Notebook Automated data was not saved."
                );
            }

            await this.queueOperation(async () => {
                const actorState =
                    readSkillNotebookAutomatedActorState(this.actor);
                const previousResetBackup =
                    this.notebook.lastResetBackup &&
                    typeof this.notebook.lastResetBackup === "object"
                        ? foundry.utils.deepClone(
                              this.notebook.lastResetBackup
                          )
                        : null;
                const currentResetBackup =
                    createSkillNotebookAutomatedResetBackup(
                        this.actor,
                        this.notebook,
                        actorState
                    );
                const notebookWithBackup =
                    foundry.utils.deepClone(this.notebook);
                notebookWithBackup.lastResetBackup =
                    currentResetBackup;

                await saveSkillNotebookAutomatedFlag(
                    this.actor,
                    notebookWithBackup
                );
                this.notebook = notebookWithBackup;
                this.revision += 1;
                this.savedRevision = this.revision;
                this.dirty = false;

                const skillUpdates = Object.fromEntries(
                    SKILL_NOTEBOOK_SKILLS.map((skill) => [
                        `system.skills.${skill}.rank`,
                        SKILL_NOTEBOOK_RANK_VALUES.untrained,
                    ])
                );
                await this.actor.update(
                    skillUpdates,
                    getSkillNotebookAutomatedUpdateOptions(
                        "ActorSync"
                    )
                );

                const loreUpdates = actorState.lores.map((lore) => ({
                    _id: lore.itemId,
                    "system.proficient.value":
                        SKILL_NOTEBOOK_RANK_VALUES.untrained,
                }));
                if (loreUpdates.length > 0) {
                    await this.actor.updateEmbeddedDocuments(
                        "Item",
                        loreUpdates,
                        getSkillNotebookAutomatedUpdateOptions(
                            "LoreSync"
                        )
                    );
                }

                const updatedRankState =
                    readSkillNotebookAutomatedResetRankState(
                        this.actor
                    );
                const failedRanks = [
                    ...Object.values(updatedRankState.skills),
                    ...updatedRankState.lores,
                ].filter(
                    (rankState) =>
                        rankState.baseRank !==
                        SKILL_NOTEBOOK_RANK_VALUES.untrained
                );
                if (failedRanks.length > 0) {
                    for (const rankState of failedRanks) {
                        logSkillNotebookAutomatedResetRankFailure(
                            rankState
                        );
                    }
                    throw new Error(
                        `PF2e did not persist ${failedRanks.length} requested Untrained base rank(s).`
                    );
                }

                const resetNotebook =
                    foundry.utils.deepClone(this.notebook);
                const currentLevel =
                    getSkillNotebookActorLevel(this.actor);
                const historyBackups = [
                    currentResetBackup,
                    previousResetBackup,
                ].filter(Boolean);
                resetNotebook.version =
                    SKILL_NOTEBOOK_AUTOMATED_DATA_VERSION;
                resetNotebook.initialized = true;
                resetNotebook.skills = Object.fromEntries(
                    SKILL_NOTEBOOK_SKILLS.map((skill) => {
                        const rankState =
                            updatedRankState.skills[skill];
                        if (!rankState.effectiveRankName) {
                            logSkillNotebookAutomatedResetRankFailure(
                                rankState,
                                "PF2e exposed an unsupported effective rank after the Skill Notebook Automated reset."
                            );
                            throw new Error(
                                `PF2e exposed an unsupported effective rank for ${skill}.`
                            );
                        }
                        if (
                            rankState.effectiveRankName ===
                            "untrained"
                        ) {
                            return [skill, {}];
                        }

                        const ranks =
                            restoreSkillNotebookAutomatedResetHistory({
                                effectiveRank:
                                    rankState.effectiveRankName,
                                currentLevel,
                                backups: historyBackups,
                                skill,
                            });
                        return [skill, ranks];
                    })
                );
                const updatedLoreRanks = new Map(
                    updatedRankState.lores.map((rankState) => [
                        rankState.itemId,
                        rankState,
                    ])
                );
                resetNotebook.lores = resetNotebook.lores.map(
                    (lore) => {
                        const rankState = updatedLoreRanks.get(
                            lore.itemId
                        );
                        if (!rankState) {
                            return {
                                ...lore,
                                ranks: {},
                            };
                        }
                        if (!rankState.effectiveRankName) {
                            logSkillNotebookAutomatedResetRankFailure(
                                rankState,
                                "PF2e exposed an unsupported effective rank after the Skill Notebook Automated reset."
                            );
                            throw new Error(
                                `PF2e exposed an unsupported effective rank for Lore Item ${rankState.itemId}.`
                            );
                        }
                        if (
                            rankState.effectiveRankName ===
                            "untrained"
                        ) {
                            return {
                                ...lore,
                                ranks: {},
                            };
                        }

                        const ranks =
                            restoreSkillNotebookAutomatedResetHistory({
                                effectiveRank:
                                    rankState.effectiveRankName,
                                currentLevel,
                                backups: historyBackups,
                                lore,
                            });
                        return {
                            ...lore,
                            ranks,
                        };
                    }
                );

                await saveSkillNotebookAutomatedFlag(
                    this.actor,
                    resetNotebook
                );
                this.notebook = resetNotebook;
                this.revision += 1;
                this.savedRevision = this.revision;
                this.dirty = false;
                this.requestRender();
            });
            return true;
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Failed to reset Skill Notebook Automated.`,
                error
            );
            ui.notifications.error(
                localizeModule(
                    "skillNotebookAutomated.resetFailed"
                )
            );
            await this.synchronizeFromActor({
                preservePendingLoreNames: false,
            });
            return false;
        } finally {
            this._isAutomatedNotebookResetting = false;
            if (
                controlsDisabled &&
                !this._isAutomatedNotebookClosing
            ) {
                this.setResetControlsDisabled(false);
            }
        }
    }

    scheduleLoreNameSync(loreId) {
        const existing = this.loreNameTimers.get(loreId);
        if (existing) clearTimeout(existing);
        const timer = setTimeout(() => {
            this.loreNameTimers.delete(loreId);
            void this.synchronizeLoreName(loreId);
        }, SKILL_NOTEBOOK_LORE_NAME_DELAY_MS);
        this.loreNameTimers.set(loreId, timer);
    }

    async synchronizeLoreName(loreId) {
        return this.queueOperation(async () => {
            const lore = this.notebook.lores.find(
                (entry) => entry.id === loreId
            );
            if (!lore) return;

            const desiredName = lore.name.trim();
            if (!desiredName) return;

            if (!lore.itemId) {
                try {
                    const [item] = await this.actor.createEmbeddedDocuments(
                        "Item",
                        [
                            {
                                name: desiredName,
                                type: "lore",
                                system: {
                                    proficient: {
                                        value:
                                            SKILL_NOTEBOOK_RANK_VALUES
                                                .untrained,
                                    },
                                },
                            },
                        ],
                        getSkillNotebookAutomatedUpdateOptions("LoreSync")
                    );
                    if (!item || item.type !== "lore") {
                        throw new Error(
                            "PF2e did not return the created Lore Item."
                        );
                    }
                    lore.itemId = item.id;
                    lore.itemUuid = item.uuid;
                    if (lore.name.trim() === desiredName) {
                        lore.name = item.name;
                    }
                    const currentLevel =
                        getSkillNotebookActorLevel(this.actor);
                    if (currentLevel >= 1) {
                        setSkillNotebookExternalRankPoint(
                            lore.ranks,
                            currentLevel,
                            "untrained"
                        );
                    }
                    this.markDirty();
                    await this.flushFlag();
                    this.requestRender();
                } catch (error) {
                    console.error(
                        `${MODULE_TITLE} | Failed to create PF2e Lore Item.`,
                        error
                    );
                    ui.notifications.error(
                        localizeModule(
                            "skillNotebookAutomated.loreCreateFailed"
                        )
                    );
                }
                return;
            }

            const item = this.actor.items.get(lore.itemId);
            if (!item || item.type !== "lore") {
                void this.synchronizeFromActor();
                return;
            }
            if (item.name === desiredName) return;

            try {
                await item.update(
                    { name: desiredName },
                    getSkillNotebookAutomatedUpdateOptions("LoreSync")
                );
                if (lore.name.trim() === desiredName) {
                    lore.name = item.name;
                } else {
                    this.scheduleLoreNameSync(lore.id);
                }
                this.markDirty();
                await this.flushFlag();
                this.requestRender();
            } catch (error) {
                lore.name = item.name;
                this.markDirty();
                await this.flushFlag();
                this.requestRender();
                console.error(
                    `${MODULE_TITLE} | Failed to rename PF2e Lore Item.`,
                    error
                );
                ui.notifications.error(
                    localizeModule(
                        "skillNotebookAutomated.loreRenameFailed"
                    )
                );
            }
        });
    }

    async handleLoreDeletion(loreId) {
        const lore = this.notebook.lores.find(
            (entry) => entry.id === loreId
        );
        if (!lore) return;

        const isUnsavedEmpty =
            !lore.itemId &&
            lore.name.trim() === "" &&
            Object.keys(lore.ranks).length === 0;
        if (
            !isUnsavedEmpty &&
            !(await promptSkillNotebookAutomatedConfirmation({
                titleKey: "skillNotebookAutomated.deleteLoreTitle",
                contentKey: "skillNotebookAutomated.deleteLoreText",
            }))
        ) {
            return;
        }
        if (this._isAutomatedNotebookClosing) return;

        const timer = this.loreNameTimers.get(lore.id);
        if (timer) {
            clearTimeout(timer);
            this.loreNameTimers.delete(lore.id);
        }

        await this.queueOperation(async () => {
            try {
                if (lore.itemId) {
                    const item = this.actor.items.get(lore.itemId);
                    if (item?.type === "lore") {
                        await this.actor.deleteEmbeddedDocuments(
                            "Item",
                            [item.id],
                            getSkillNotebookAutomatedUpdateOptions(
                                "LoreSync"
                            )
                        );
                    }
                }
                this.notebook.lores = this.notebook.lores.filter(
                    (entry) => entry.id !== lore.id
                );
                this.markDirty();
                await this.flushFlag();
                this.requestRender();
            } catch (error) {
                console.error(
                    `${MODULE_TITLE} | Failed to delete PF2e Lore Item.`,
                    error
                );
                ui.notifications.error(
                    localizeModule(
                        "skillNotebookAutomated.loreDeleteFailed"
                    )
                );
            }
        });
    }

    async flushLoreNameSynchronizations() {
        const loreIds = Array.from(this.loreNameTimers.keys());
        for (const timer of this.loreNameTimers.values()) {
            clearTimeout(timer);
        }
        this.loreNameTimers.clear();
        for (const loreId of loreIds) {
            await this.synchronizeLoreName(loreId);
        }
    }

    async _updateObject() {
        await this.flushLoreNameSynchronizations();
        await this.operationPromise;
        await this.flushFlag();
    }

    async close(options = {}) {
        if (this._isAutomatedNotebookClosing) return this;
        this._isAutomatedNotebookClosing = true;
        this._resetSkillsListenerRoot?.removeEventListener(
            "click",
            this._boundResetSkillsClick
        );
        this._resetSkillsListenerRoot = null;
        await this.flushLoreNameSynchronizations();
        await this.operationPromise;
        await this.flushFlag();
        if (
            skillNotebookAutomatedApplications.get(this.actor.uuid) ===
            this
        ) {
            skillNotebookAutomatedApplications.delete(this.actor.uuid);
        }
        return super.close(options);
    }
}

function queueSkillNotebookAutomatedExternalSynchronization(
    actor,
    { skills = true, lores = true } = {}
) {
    if (
        actor?.type !== "character" ||
        !canUserModifySkillNotebookActor(actor)
    ) {
        return Promise.resolve(false);
    }

    const actorUuid = actor.uuid;
    const previous =
        skillNotebookAutomatedExternalSynchronizations.get(actorUuid) ??
        Promise.resolve();
    const synchronization = previous
        .catch(() => undefined)
        .then(async () => {
            const raw = actor.getFlag(
                MODULE_ID,
                SKILL_NOTEBOOK_AUTOMATED_FLAG
            );
            if (raw?.initialized !== true) return false;

            const migrationNeeded =
                isSkillNotebookAutomatedMigrationNeeded(raw);
            const notebook =
                normalizeSkillNotebookAutomatedData(raw);
            const actorState =
                readSkillNotebookAutomatedActorState(actor);
            const changed = mergeSkillNotebookAutomatedActorState(
                notebook,
                actorState,
                getSkillNotebookActorLevel(actor),
                { skills, lores }
            );
            if (migrationNeeded || changed) {
                await saveSkillNotebookAutomatedFlag(actor, notebook);
            }
            return migrationNeeded || changed;
        })
        .catch((error) => {
            console.error(
                `${MODULE_TITLE} | Failed to track an external Skill Notebook Automated change.`,
                error
            );
            return false;
        });

    skillNotebookAutomatedExternalSynchronizations.set(
        actorUuid,
        synchronization
    );
    void synchronization.finally(() => {
        if (
            skillNotebookAutomatedExternalSynchronizations.get(
                actorUuid
            ) === synchronization
        ) {
            skillNotebookAutomatedExternalSynchronizations.delete(
                actorUuid
            );
        }
    });
    return synchronization;
}

function handleSkillNotebookAutomatedActorUpdate(
    actor,
    changes,
    options,
    userId
) {
    if (
        isSkillNotebookAutomatedUpdate(options, "FlagSave") ||
        isSkillNotebookAutomatedUpdate(options, "ActorSync")
    ) {
        return;
    }
    const skillsChanged =
        skillNotebookAutomatedChangeTouches(changes, [
            "system.skills",
        ]);
    const levelChanged =
        skillNotebookAutomatedChangeTouches(changes, [
            "system.details.level",
        ]);
    if (!skillsChanged && !levelChanged) return;

    const isOriginatingUser = userId === game.user?.id;
    const application =
        skillNotebookAutomatedApplications.get(actor?.uuid);
    if (application && !application._isAutomatedNotebookClosing) {
        void application.synchronizeFromActor({
            save: isOriginatingUser,
        });
    } else if (isOriginatingUser) {
        void queueSkillNotebookAutomatedExternalSynchronization(
            actor,
            {
                skills: skillsChanged || levelChanged,
                lores: levelChanged,
            }
        );
    }
}

function getSkillNotebookAutomatedItemActor(item) {
    if (item?.type !== "lore") return null;
    const actor = item.parent;
    if (actor?.documentName !== "Actor") return null;
    return actor;
}

function getSkillNotebookAutomatedItemApplication(item) {
    const actor = getSkillNotebookAutomatedItemActor(item);
    return actor
        ? skillNotebookAutomatedApplications.get(actor.uuid) ?? null
        : null;
}

function handleSkillNotebookAutomatedLoreCreated(
    item,
    options,
    userId
) {
    if (isSkillNotebookAutomatedUpdate(options, "LoreSync")) return;
    const actor = getSkillNotebookAutomatedItemActor(item);
    if (!actor) return;
    const isOriginatingUser = userId === game.user?.id;
    const application =
        getSkillNotebookAutomatedItemApplication(item);
    if (application && !application._isAutomatedNotebookClosing) {
        void application.synchronizeFromActor({
            save: isOriginatingUser,
        });
    } else if (isOriginatingUser) {
        void queueSkillNotebookAutomatedExternalSynchronization(
            actor,
            { skills: false, lores: true }
        );
    }
}

function handleSkillNotebookAutomatedLoreUpdated(
    item,
    changes,
    options,
    userId
) {
    if (isSkillNotebookAutomatedUpdate(options, "LoreSync")) return;
    const nameChanged =
        skillNotebookAutomatedChangeTouches(changes, ["name"]);
    const rankChanged =
        skillNotebookAutomatedChangeTouches(changes, [
            "system.proficient.value",
        ]);
    if (!nameChanged && !rankChanged) {
        return;
    }
    const actor = getSkillNotebookAutomatedItemActor(item);
    if (!actor) return;
    const isOriginatingUser = userId === game.user?.id;
    const application =
        getSkillNotebookAutomatedItemApplication(item);
    if (application && !application._isAutomatedNotebookClosing) {
        void application.synchronizeFromActor({
            save: isOriginatingUser,
            preservePendingLoreNames: !nameChanged,
        });
    } else if (isOriginatingUser) {
        void queueSkillNotebookAutomatedExternalSynchronization(
            actor,
            { skills: false, lores: true }
        );
    }
}

function handleSkillNotebookAutomatedLoreDeleted(
    item,
    options,
    userId
) {
    if (isSkillNotebookAutomatedUpdate(options, "LoreSync")) return;
    const actor = getSkillNotebookAutomatedItemActor(item);
    if (!actor) return;
    const isOriginatingUser = userId === game.user?.id;
    const application =
        getSkillNotebookAutomatedItemApplication(item);
    if (application && !application._isAutomatedNotebookClosing) {
        void application.synchronizeFromActor({
            save: isOriginatingUser,
        });
    } else if (isOriginatingUser) {
        void queueSkillNotebookAutomatedExternalSynchronization(
            actor,
            { skills: false, lores: true }
        );
    }
}

async function prepareSkillNotebookAutomated(actor) {
    const raw = actor.getFlag(
        MODULE_ID,
        SKILL_NOTEBOOK_AUTOMATED_FLAG
    );
    const migrationNeeded =
        isSkillNotebookAutomatedMigrationNeeded(raw);
    const notebook = normalizeSkillNotebookAutomatedData(raw);
    if (!notebook.initialized) {
        return initializeSkillNotebookAutomated(actor, notebook);
    }

    try {
        const actorState =
            readSkillNotebookAutomatedActorState(actor);
        const changed = mergeSkillNotebookAutomatedActorState(
            notebook,
            actorState,
            getSkillNotebookActorLevel(actor)
        );
        if (migrationNeeded || changed) {
            await saveSkillNotebookAutomatedFlag(actor, notebook);
        }
        return notebook;
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Failed to prepare Skill Notebook Automated.`,
            error
        );
        ui.notifications.error(
            localizeModule("skillNotebookAutomated.unsupportedStructure")
        );
        return null;
    }
}

function openSkillNotebookAutomated() {
    const controlled = Array.from(canvas?.tokens?.controlled ?? []);
    if (controlled.length !== 1) {
        showSkillNotebookAutomatedLaunchIssue(
            "skillNotebook.controlOne"
        );
        return null;
    }

    const token = controlled[0];
    const actor =
        game.actors.get(token?.document?.actorId ?? "") ??
        token?.actor ??
        null;
    if (actor?.type !== "character") {
        showSkillNotebookAutomatedLaunchIssue(
            "skillNotebook.characterOnly"
        );
        return null;
    }
    if (!canUserModifySkillNotebookActor(actor)) {
        ui.notifications.error(
            localizeModule("skillNotebook.noPermission")
        );
        return null;
    }

    const existing =
        skillNotebookAutomatedApplications.get(actor.uuid);
    if (existing) {
        if (existing._isAutomatedNotebookClosing) return null;
        existing.render(false);
        existing.bringToTop?.();
        return existing;
    }

    const pending = pendingSkillNotebookAutomatedOpenings.get(actor.uuid);
    if (pending) return pending;

    const opening = (async () => {
        const notebook = await prepareSkillNotebookAutomated(actor);
        if (!notebook) return null;

        const alreadyOpened =
            skillNotebookAutomatedApplications.get(actor.uuid);
        if (alreadyOpened) {
            alreadyOpened.render(false);
            alreadyOpened.bringToTop?.();
            return alreadyOpened;
        }

        const application =
            new SkillNotebookAutomatedApplication(actor, notebook);
        skillNotebookAutomatedApplications.set(
            actor.uuid,
            application
        );
        application.render(true);
        return application;
    })().finally(() => {
        pendingSkillNotebookAutomatedOpenings.delete(actor.uuid);
    });

    pendingSkillNotebookAutomatedOpenings.set(actor.uuid, opening);
    return opening;
}

class OlegsQolSettings extends FormApplicationBase {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: "olegs-qol-settings",
            title: localizeModule("settings.devMode.title"),
            template: `modules/${MODULE_ID}/templates/settings.hbs`,
            width: 560,
            height: "auto",
            closeOnSubmit: true,
            submitOnChange: false,
            submitOnClose: false,
        });
    }

    getData(options = {}) {
        if (!isExactGamemaster()) {
            notifyDevModeAccessDenied();
            return {};
        }

        const data = super.getData(options);
        const triggerMode = game.settings.get(MODULE_ID, "bloodsprayTriggerMode");
        const runesmithChangesEnabled = isRunesmithChangesEnabled();

        return {
            ...data,
            triggerMode,
            triggerModeFirstPerRound: triggerMode === TRIGGER_MODES.FIRST_PER_ROUND,
            triggerModeAlways: triggerMode === TRIGGER_MODES.ALWAYS,
            debug: game.settings.get(MODULE_ID, "debug"),
            runesmithChangesEnabled,
            i18n: game.i18n.translations?.[I18N_PREFIX] ?? {},
        };
    }

    async _updateObject(_event, formData) {
        if (!isExactGamemaster()) {
            notifyDevModeAccessDenied();
            return;
        }

        const triggerMode =
            formData.bloodsprayTriggerMode === TRIGGER_MODES.ALWAYS
                ? TRIGGER_MODES.ALWAYS
                : TRIGGER_MODES.FIRST_PER_ROUND;

        await game.settings.set(MODULE_ID, "bloodsprayTriggerMode", triggerMode);
        await game.settings.set(MODULE_ID, "debug", Boolean(formData.debug));
        await game.settings.set(
            MODULE_ID,
            RUNESMITH_CHANGES_ENABLED_SETTING,
            Boolean(formData.runesmithChangesEnabled)
        );

        ui.notifications.info(localizeModule("settings.devMode.saved"));
    }

    render(force = false, options = {}) {
        if (!isExactGamemaster()) {
            notifyDevModeAccessDenied();
            return this;
        }

        return super.render(force, options);
    }
}

Hooks.once("init", () => {
    // Public optional-integration hook from PF2e Flat Check. The ready-path
    // below also handles an API exposed before this listener is registered.
    Hooks.on("pf2-flat-check.registerEffectRules", registerIchelsuFlatCheckRules);
    game.settings.register(MODULE_ID, RUNESMITH_CHANGES_ENABLED_SETTING, {
        name: localizeModule("settings.devMode.runesmithChanges.name"),
        scope: "world",
        config: false,
        restricted: true,
        type: Boolean,
        default: false,
        onChange: () => { void handleRunesmithChangesSettingChange(); },
    });

    game.settings.register(MODULE_ID, RUNESMITH_HIDE_EMPTY_LEVELS_SETTING, {
        name: localizeModule("Runesmith.hideEmptyLevels"),
        scope: "client",
        config: false,
        type: Boolean,
        default: false,
    });

    game.settings.register(MODULE_ID, "automaticSharedStratagem", {
        name: localizeModule("settings.automaticSharedStratagem.name"),
        hint: localizeModule("settings.automaticSharedStratagem.hint"),
        scope: "client",
        config: true,
        type: Boolean,
        default: true,
    });

    game.settings.register(MODULE_ID, "strategicAssessmentEnabled", {
        name: localizeModule("settings.strategicAssessmentEnabled.name"),
        hint: localizeModule("settings.strategicAssessmentEnabled.hint"),
        scope: "world",
        config: true,
        type: Boolean,
        default: true,
    });

    game.settings.register(MODULE_ID, "debug", {
        name: localizeModule("settings.devMode.debug.name"),
        hint: localizeModule("settings.devMode.debug.settingHint"),
        scope: "world",
        config: false,
        type: Boolean,
        default: true,
    });

    game.settings.register(MODULE_ID, "bloodsprayTriggerMode", {
        name: localizeModule(
            "settings.devMode.bloodsprayMode.settingName"
        ),
        hint: localizeModule(
            "settings.devMode.bloodsprayMode.settingHint"
        ),
        scope: "world",
        config: false,
        type: String,
        choices: {
            [TRIGGER_MODES.FIRST_PER_ROUND]: localizeModule(
                "settings.devMode.bloodsprayMode.firstPerRound"
            ),
            [TRIGGER_MODES.ALWAYS]: localizeModule(
                "settings.devMode.bloodsprayMode.always"
            ),
        },
        default: TRIGGER_MODES.FIRST_PER_ROUND,
    });

    const devModeMenuLabel = getDevModeMenuText(
        "settings.devMode.menuLabel"
    );
    const devModeMenuHint = getDevModeMenuText(
        "settings.devMode.menuHint"
    );
    game.settings.registerMenu(MODULE_ID, DEV_MODE_MENU_KEY, {
        name: devModeMenuLabel,
        label: devModeMenuLabel,
        hint: devModeMenuHint,
        icon: "fa-solid fa-gears",
        type: OlegsQolSettings,
        restricted: true,
        config: true,
    });

    Hooks.on("renderSettingsConfig", filterDevModeMenuVisibility);
    debugRunicEntry("Runic Entry sheet-hook registration invoked from init.");
    installRunesmithPreparedResistanceAdjustments();
    registerRunicEntrySheetHook();
    Hooks.on("deleteActor", closeRunesmithRepertoireForActor);
    Hooks.on("shutdown", closeAllRunesmithRepertoireApplications);
    Hooks.on("preCreateChatMessage", stampOlegsQolChatLanguage);
    Hooks.on("renderChatMessageHTML", bindEsvadirChatActions);
    Hooks.on("preUpdateActor", captureAppliedDamage);
    Hooks.on("preUpdateItem", replaceBaruielFrightenedReduction);
    Hooks.on("preCreateItem", interceptUlgatusConditionCreate);
    Hooks.on("preUpdateItem", interceptUlgatusConditionUpdate);
    Hooks.on("createItem", handleBloodsprayTemplateCreated);
    Hooks.on("createChatMessage", handleTelekineticManeuverMessage);
    Hooks.on("createChatMessage", handleNextStrikeEffectAttackMessage);
    Hooks.on("createChatMessage", handleJurrozAttackMessage);
    Hooks.on("createChatMessage", handleGuidingShotAttackMessage);
    Hooks.on("createChatMessage", handleSharedStratagemAttackMessage);
    Hooks.on(
        "createChatMessage",
        handleStrategicAssessmentAttackMessage
    );
    Hooks.on("createChatMessage", handleCheckResultMessage);
    Hooks.on("createChatMessage", handleBloodspraySavingThrowMessage);
    Hooks.on("createChatMessage", handleEsvadirInvocationSaveMessage);
    Hooks.on("createChatMessage", handleMarssylInvocationSaveMessage);
    Hooks.on("createChatMessage", handleRanshuInvocationSaveMessage);
    Hooks.on("createChatMessage", handleAtrylInvocationSaveMessage);
    Hooks.on("createChatMessage", handleThullaxInvocationSaveMessage);
    Hooks.on("createChatMessage", handleLyskelInvocationSaveMessage);
    Hooks.on("createChatMessage", handleCamonicaInvocationSaveMessage);
    Hooks.on("updateChatMessage", handleEsvadirInvocationSaveMessage);
    Hooks.on("updateChatMessage", handleMarssylInvocationSaveMessage);
    Hooks.on("updateChatMessage", handleRanshuInvocationSaveMessage);
    Hooks.on("updateChatMessage", handleAtrylInvocationSaveMessage);
    Hooks.on("updateChatMessage", handleThullaxInvocationSaveMessage);
    Hooks.on("updateChatMessage", handleLyskelInvocationSaveMessage);
    Hooks.on("updateChatMessage", handleCamonicaInvocationSaveMessage);
    Hooks.on("createItem", handleGuidingShotItemCreated);
    Hooks.on("createItem", handleSharedStratagemItemCreated);
    Hooks.on("createItem", handleJurrozInvocationEffectCreated);
    Hooks.on("createItem", handlePassiveRuneEffectsItemChange);
    Hooks.on(
        "createItem",
        handleSkillNotebookAutomatedLoreCreated
    );
    Hooks.on(
        "updateItem",
        handleSkillNotebookAutomatedLoreUpdated
    );
    Hooks.on("updateItem", handlePassiveRuneEffectsItemChange);
    Hooks.on("deleteItem", handleTemporaryConditionTrackerDeleted);
    Hooks.on("deleteItem", handleGuidingShotItemDeleted);
    Hooks.on("deleteItem", handleSharedStratagemItemDeleted);
    Hooks.on("deleteItem", handleUlgatusCooldownEffectDeleted);
    Hooks.on("deleteItem", handlePassiveRuneEffectsItemChange);
    Hooks.on(
        "deleteItem",
        handleSkillNotebookAutomatedLoreDeleted
    );
    Hooks.on("updateCombat", handleGuidingShotCombatUpdate);
    Hooks.on("updateCombat", handleSharedStratagemCombatUpdate);
    Hooks.on("updateCombat", cleanupExpiredLyskelRegions);
    Hooks.on("preUpdateCombat", captureTracedRuneCombatSnapshot);
    Hooks.on("preUpdateCombat", captureJurrozCombatSnapshot);
    Hooks.on("createCombat", captureTracedRuneCombatSnapshot);
    Hooks.on("createCombat", captureJurrozCombatSnapshot);
    Hooks.on("updateCombat", handleTracedRuneCombatUpdate);
    Hooks.on("updateCombat", handleJurrozInvocationEffectCombatUpdate);
    Hooks.on("updateCombat", (combat) => { void reconcileNextStrikeEffects(combat); });
    Hooks.on("deleteCombat", handleTracedRuneCombatDeleted);
    Hooks.on("deleteCombat", () => { void reconcileNextStrikeEffects(null); });
    Hooks.on("deleteCombat", clearAtrylDazzledAfterCombat);
    Hooks.on("deleteCombat", clearCamonicaStupefiedAfterCombat);
    Hooks.on("createCombatant", handleTracedRuneCombatantUpdate);
    Hooks.on("updateCombatant", handleTracedRuneCombatantUpdate);
    Hooks.on("deleteCombatant", handleTracedRuneCombatantUpdate);
    Hooks.on("deleteCombatant", handleGuidingShotCombatantDeleted);
    Hooks.on("deleteCombatant", handleSharedStratagemCombatantDeleted);
    Hooks.on("deleteCombat", handleGuidingShotCombatDeleted);
    Hooks.on("deleteCombat", handleSharedStratagemCombatDeleted);
    Hooks.on("createCombat", refreshRunicEntryCombatState);
    Hooks.on("updateCombat", refreshRunicEntryCombatState);
    Hooks.on("deleteCombat", refreshRunicEntryCombatState);
    Hooks.on("createCombatant", refreshRunicEntryCombatState);
    Hooks.on("updateCombatant", refreshRunicEntryCombatState);
    Hooks.on("deleteCombatant", refreshRunicEntryCombatState);
    Hooks.on("updateActor", handleSkillNotebookActorUpdate);
    Hooks.on(
        "updateActor",
        handleSkillNotebookAutomatedActorUpdate
    );
    Hooks.on("updateActor", handlePassiveRuneEffectsActorUpdate);
    Hooks.on("canvasReady", rebuildGuidingShotActivationRegistry);
    Hooks.on("canvasReady", rebuildSharedStratagemActivationRegistry);
    Hooks.on("canvasReady", () => { void requestTracedRuneCombatReconciliation(); });
    Hooks.on("canvasReady", () => { void reconcileNextStrikeEffects(); });
});

Hooks.once("ready", async () => {
    debugDevModeMenuRegistration();

    if (game.system.id !== "pf2e") {
        console.error(`${MODULE_TITLE} | Модуль поддерживает только PF2e.`);
        return;
    }

    registerAvailableIchelsuFlatCheckRules();

    if (isRunesmithChangesEnabled()) await runeRegistry.initialize();
    void reconcileNextStrikeEffects();
    void cleanupExpiredLyskelRegions();

    const module = game.modules.get(MODULE_ID);
    if (module) {
        module.api = {
            configureBloodsprayEffect,
            createBloodsprayEffect,
            removeBloodsprayCurse,
            diagnoseBloodsprayCurse,
            useWhispersOfWeakness,
            useOracularWarning,
            useGuidingShot,
            openCombatActions,
            openSkillNotebook,
            openSkillNotebookAutomated,
            openQuickDamage,
            handleTelekineticManeuverMessage,
            handleBloodspraySavingThrowMessage,
            localize: localizeModule,
            getLanguage: getModuleLanguage,
        };
    }

    // Macro restoration is independent of automation wrappers. Keep the
    // standalone utility available even if an unrelated PF2e wrapper fails.
    if (game.user.isGM && (!game.users.activeGM || game.users.activeGM === game.user)) {
        await ensureMacroCompendium();
    }

    installApplyDamageWrapper();
    installGermantriaHealthDeltaInstrumentation();

    if (game.user.isGM && (!game.users.activeGM || game.users.activeGM === game.user)) {
        await ensureEffectCompendium();
        await removeLegacyMacro();
        await removeLegacyWhispersWorldMacro();
        await rebuildGuidingShotActivationRegistry();
        await rebuildSharedStratagemActivationRegistry();
        if (isRunesmithChangesEnabled()) {
            for (const combat of game.combats ?? []) { captureTracedRuneCombatSnapshot(combat); captureJurrozCombatSnapshot(combat); }
            try {
                await reconcileRunesmithChanges();
            } catch (error) {
                console.error(`${MODULE_TITLE} | Runesmith Effect reconciliation failed.`, error);
            }
        } else {
            try {
                await removeModuleRunesmithEffects();
            } catch (error) {
                console.error(`${MODULE_TITLE} | Runesmith Effect cleanup failed.`, error);
            }
        }
    }

    const pf2eVersionWarningKey = getPf2eVersionCompatibilityWarningKey(
        game.system.version
    );
    if (pf2eVersionWarningKey) {
        console.warn(
            `${MODULE_TITLE} | ${localizeModule(pf2eVersionWarningKey, {
                version: game.system.version,
            })}`
        );
    }

    console.info(
        `${MODULE_TITLE} | Версия ${MODULE_VERSION} загружена. Перехват applyDamage: ${
            typeof originalApplyDamage === "function" ? "подключён" : "НЕ подключён"
        }.`
    );
});

/**
 * Открывает Combat Actions для выбранного существа.
 * Compendium-макрос остаётся тонким диспетчером к этой публичной функции.
 */
async function openCombatActions({ event = null } = {}) {
    const language = getModuleLanguage();

    if (game.system.id !== "pf2e" || !game.pf2e?.actions) {
        ui.notifications.error(
            localizeModule("combatActions.validation.system", {}, language)
        );
        return;
    }

    const controlled = Array.from(canvas?.tokens?.controlled ?? []);
    if (controlled.length !== 1) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.validation.exactlyOneToken",
                {},
                language
            )
        );
        return;
    }

    const actor = controlled[0]?.actor ?? null;
    if (!actor) {
        ui.notifications.error(
            localizeModule(
                "combatActions.validation.actorMissing",
                {},
                language
            )
        );
        return;
    }
    if (!actor.isOwner) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.validation.ownerRequired",
                {},
                language
            )
        );
        return;
    }
    if (!actor.isOfType?.("creature")) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.validation.creatureRequired",
                {},
                language
            )
        );
        return;
    }

    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (!DialogV2) {
        ui.notifications.error(
            localizeModule(
                "combatActions.validation.dialogUnavailable",
                {},
                language
            )
        );
        return;
    }

    const statisticModifier = (slug) => {
        const statistic = actor.getStatistic?.(slug) ?? null;
        const value =
            statistic?.mod ??
            statistic?.check?.mod ??
            statistic?.totalModifier;
        const number = Number(value);
        return Number.isFinite(number) ? number : null;
    };

    const bestUnarmedModifier = () => {
        const strikes = Array.isArray(actor.system?.actions)
            ? actor.system.actions
            : [];
        const modifiers = strikes
            .filter((strike) => {
                if (strike.type && strike.type !== "strike") return false;

                const itemTraits = strike.item?.system?.traits?.value ?? [];
                const strikeTraits = [
                    ...(strike.traits ?? []),
                    ...(strike.weaponTraits ?? []),
                ]
                    .map((trait) =>
                        typeof trait === "string"
                            ? trait
                            : trait?.slug ?? trait?.name ?? trait?.value
                    )
                    .filter(Boolean);

                return (
                    strike.item?.system?.category === "unarmed" ||
                    strike.item?.category === "unarmed" ||
                    itemTraits.includes("unarmed") ||
                    strikeTraits.includes("unarmed")
                );
            })
            .map((strike) => Number(strike.totalModifier))
            .filter(Number.isFinite);

        return modifiers.length > 0 ? Math.max(...modifiers) : null;
    };

    const values = {
        acrobatics: statisticModifier("acrobatics"),
        athletics: statisticModifier("athletics"),
        deception: statisticModifier("deception"),
        diplomacy: statisticModifier("diplomacy"),
        intimidation: statisticModifier("intimidation"),
        perception: statisticModifier("perception"),
        stealth: statisticModifier("stealth"),
        thievery: statisticModifier("thievery"),
        unarmed: bestUnarmedModifier(),
    };

    const escapeCandidates = [
        ["Unarmed Attack", values.unarmed],
        ["Athletics", values.athletics],
        ["Acrobatics", values.acrobatics],
    ].filter(([, value]) => value !== null);
    const escapeValue =
        escapeCandidates.length > 0
            ? Math.max(...escapeCandidates.map(([, value]) => value))
            : null;
    const escapeSource =
        escapeValue === null
            ? localizeModule(
                  "combatActions.statisticUnavailable",
                  {},
                  language
              )
            : escapeCandidates
                  .filter(([, value]) => value === escapeValue)
                  .map(([label]) => label)
                  .join(" / ");

    const legacyActionMethods = {
        "create-a-diversion": "createADiversion",
        demoralize: "demoralize",
        feint: "feint",
        seek: "seek",
        "bon-mot": "bonMot",
        disarm: "disarm",
        grapple: "grapple",
        reposition: "reposition",
        shove: "shove",
        trip: "trip",
        "tumble-through": "tumbleThrough",
        escape: "escape",
        hide: "hide",
        sneak: "sneak",
    };
    const getSystemAction = (slug) => {
        const action = game.pf2e.actions.get?.(slug) ?? null;
        if (action && typeof action.use === "function") {
            return action;
        }

        const legacyMethod = legacyActionMethods[slug];
        const legacyAction = game.pf2e.actions[legacyMethod];
        return typeof legacyAction === "function"
            ? {
                  traits: [],
                  use: (options) => legacyAction(options),
              }
            : null;
    };
    const getFeat = (slug) =>
        findActorItemBySlug(actor, slug, ["feat"]);
    const bonMotFeat = getFeat("bon-mot");
    const dirtyTrickFeat = getFeat("dirty-trick");

    const createEntry = ({
        id,
        name,
        slug,
        statistic,
        value,
        variant = null,
        feat = null,
    }) => {
        const systemAction = getSystemAction(slug);
        const systemTraits = Array.from(systemAction?.traits ?? []);
        const traits =
            systemTraits.length > 0
                ? systemTraits
                : Array.from(feat?.system?.traits?.value ?? []);

        return {
            id,
            name,
            statistic,
            value,
            hasMap: Boolean(
                systemAction && traits.includes("attack")
            ),
            async run(clickEvent, multipleAttackPenalty = 0) {
                if (systemAction) {
                    return systemAction.use({
                        actors: [actor],
                        event: clickEvent ?? event,
                        ...(variant ? { variant } : {}),
                        ...(traits.includes("attack")
                            ? { multipleAttackPenalty }
                            : {}),
                    });
                }

                if (feat && typeof feat.toMessage === "function") {
                    return feat.toMessage(clickEvent ?? event);
                }

                throw new Error(
                    localizeModule(
                        "combatActions.actionUnavailable",
                        { action: name },
                        language
                    )
                );
            },
        };
    };

    const categories = {
        mental: [
            createEntry({
                id: "diversion-words",
                name: "Create a Diversion — Distracting Words",
                slug: "create-a-diversion",
                variant: "distracting-words",
                statistic: "Deception",
                value: values.deception,
            }),
            createEntry({
                id: "diversion-gesture",
                name: "Create a Diversion — Gesture",
                slug: "create-a-diversion",
                variant: "gesture",
                statistic: "Deception",
                value: values.deception,
            }),
            createEntry({
                id: "diversion-trick",
                name: "Create a Diversion — Trick",
                slug: "create-a-diversion",
                variant: "trick",
                statistic: "Deception",
                value: values.deception,
            }),
            createEntry({
                id: "demoralize",
                name: "Demoralize",
                slug: "demoralize",
                statistic: "Intimidation",
                value: values.intimidation,
            }),
            createEntry({
                id: "feint",
                name: "Feint",
                slug: "feint",
                statistic: "Deception",
                value: values.deception,
            }),
            createEntry({
                id: "seek",
                name: "Seek",
                slug: "seek",
                statistic: "Perception",
                value: values.perception,
            }),
            ...(bonMotFeat
                ? [
                      createEntry({
                          id: "bon-mot",
                          name: "Bon Mot",
                          slug: "bon-mot",
                          statistic: "Diplomacy",
                          value: values.diplomacy,
                          feat: bonMotFeat,
                      }),
                  ]
                : []),
        ],
        physical: [
            createEntry({
                id: "disarm",
                name: "Disarm",
                slug: "disarm",
                statistic: "Athletics",
                value: values.athletics,
            }),
            createEntry({
                id: "grapple",
                name: "Grapple",
                slug: "grapple",
                statistic: "Athletics",
                value: values.athletics,
            }),
            createEntry({
                id: "reposition",
                name: "Reposition",
                slug: "reposition",
                statistic: "Athletics",
                value: values.athletics,
            }),
            createEntry({
                id: "shove",
                name: "Shove",
                slug: "shove",
                statistic: "Athletics",
                value: values.athletics,
            }),
            createEntry({
                id: "trip",
                name: "Trip",
                slug: "trip",
                statistic: "Athletics",
                value: values.athletics,
            }),
            createEntry({
                id: "tumble-through",
                name: "Tumble Through",
                slug: "tumble-through",
                statistic: "Acrobatics",
                value: values.acrobatics,
            }),
            createEntry({
                id: "escape",
                name: "Escape",
                slug: "escape",
                statistic: escapeSource,
                value: escapeValue,
            }),
            createEntry({
                id: "hide",
                name: "Hide",
                slug: "hide",
                statistic: "Stealth",
                value: values.stealth,
            }),
            createEntry({
                id: "sneak",
                name: "Sneak",
                slug: "sneak",
                statistic: "Stealth",
                value: values.stealth,
            }),
            ...(dirtyTrickFeat
                ? [
                      {
                          id: "dirty-trick",
                          name: "Dirty Trick",
                          statistic: "Thievery",
                          value: values.thievery,
                          hasMap: true,
                          run: (clickEvent, mapStage = 0) =>
                              useDirtyTrick({
                                  actor,
                                  sourceToken: controlled[0],
                                  feat: dirtyTrickFeat,
                                  event: clickEvent ?? event,
                                  mapStage,
                              }),
                      },
                  ]
                : []),
        ],
    };

    const entries = new Map(
        Object.values(categories)
            .flat()
            .map((entry) => [entry.id, entry])
    );
    const signed = (value) =>
        value === null ? "—" : value >= 0 ? `+${value}` : String(value);
    const mapLabels = [0, 1, 2].map((stage) =>
        localizeModule(`combatActions.map.stage${stage}`, {}, language)
    );

    const rowsHtml = (category) =>
        (categories[category] ?? [])
            .map((entry) => {
                const details = `
                    <span class="combat-actions__details">
                        <span class="combat-actions__name">${escapeHtml(entry.name)}</span>
                        <span class="combat-actions__statistic">${escapeHtml(entry.statistic)}</span>
                    </span>
                    <span class="combat-actions__modifier">${escapeHtml(signed(entry.value))}</span>
                `;

                if (!entry.hasMap) {
                    return `
                        <button type="button"
                            class="combat-actions__row combat-actions__action"
                            data-action-id="${escapeHtml(entry.id)}">
                            ${details}
                        </button>
                    `;
                }

                const buttons = mapLabels
                    .map(
                        (label, stage) => `
                            <button type="button"
                                class="combat-actions__map"
                                data-action-id="${escapeHtml(entry.id)}"
                                data-map-stage="${stage}">
                                ${escapeHtml(label)}
                            </button>
                        `
                    )
                    .join("");

                return `
                    <div class="combat-actions__row combat-actions__attack">
                        <span class="combat-actions__info">${details}</span>
                        <span class="combat-actions__maps">${buttons}</span>
                    </div>
                `;
            })
            .join("");

    const content = document.createElement("div");
    content.innerHTML = `
        <div class="olegs-qol combat-actions">
            <div class="combat-actions__actor">${escapeHtml(actor.name)}</div>
            <div class="combat-actions__tabs">
                <button type="button"
                    class="combat-actions__tab active"
                    data-category="mental">
                    <i class="fa-solid fa-brain" aria-hidden="true"></i>
                    ${escapeHtml(localizeModule("combatActions.tabs.mental", {}, language))}
                </button>
                <button type="button"
                    class="combat-actions__tab"
                    data-category="physical">
                    <i class="fa-solid fa-person-running" aria-hidden="true"></i>
                    ${escapeHtml(localizeModule("combatActions.tabs.physical", {}, language))}
                </button>
            </div>
            <div class="combat-actions__list">${rowsHtml("mental")}</div>
        </div>
    `;

    const dialog = new DialogV2({
        window: {
            title: localizeModule("combatActions.title", {}, language),
            icon: "fa-solid fa-list-check",
            resizable: true,
        },
        position: {
            width: 620,
            height: "auto",
        },
        content,
        buttons: [
            {
                action: "close",
                label: localizeModule("combatActions.close", {}, language),
                icon: "fa-solid fa-xmark",
            },
        ],
    });

    await dialog.render({ force: true });

    const root = dialog.element?.querySelector?.(".combat-actions");
    const list = root?.querySelector?.(".combat-actions__list");
    if (!root || !list) {
        await dialog.close();
        ui.notifications.error(
            localizeModule(
                "combatActions.validation.renderFailed",
                {},
                language
            )
        );
        return;
    }

    root.addEventListener("click", async (clickEvent) => {
        const target =
            clickEvent.target instanceof Element
                ? clickEvent.target
                : null;
        if (!target) return;

        const tab = target.closest("[data-category]");
        if (tab && root.contains(tab)) {
            clickEvent.preventDefault();
            const category = tab.dataset.category;
            if (!(category in categories)) return;

            list.innerHTML = rowsHtml(category);
            for (const button of root.querySelectorAll("[data-category]")) {
                button.classList.toggle(
                    "active",
                    button.dataset.category === category
                );
            }
            dialog.setPosition({ height: "auto" });
            return;
        }

        const button = target.closest("[data-action-id]");
        if (!button || !root.contains(button)) return;
        clickEvent.preventDefault();

        const entry = entries.get(button.dataset.actionId);
        if (!entry) return;
        const multipleAttackPenalty = Number(
            button.dataset.mapStage ?? 0
        );

        try {
            const result = await entry.run(
                clickEvent,
                multipleAttackPenalty
            );
            if (Array.isArray(result) && result.length === 0) {
                return;
            }
            await dialog.close();
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Не удалось запустить действие PF2e ${entry.name}.`,
                error
            );
            ui.notifications.error(
                localizeModule(
                    "combatActions.actionFailed",
                    { action: entry.name },
                    language
                )
            );
        }
    });
}

async function useDirtyTrick({
    actor,
    sourceToken,
    feat,
    event = null,
    mapStage = 0,
}) {
    const language = getModuleLanguage();
    const currentFeat = findActorItemBySlug(actor, "dirty-trick", ["feat"]);
    if (!currentFeat || currentFeat.id !== feat?.id) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.featMissing",
                {},
                language
            )
        );
        return [];
    }

    const thievery = actor.getStatistic?.("thievery") ?? null;
    if (!thievery || typeof thievery.check?.roll !== "function") {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.thieveryMissing",
                {},
                language
            )
        );
        return [];
    }

    const targets = Array.from(game.user.targets ?? []);
    if (targets.length !== 1) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.exactlyOneTarget",
                {},
                language
            )
        );
        return [];
    }

    const targetToken = targets[0];
    const sourceTokenUuid = sourceToken?.document?.uuid ?? null;
    const targetTokenUuid = targetToken?.document?.uuid ?? null;
    const targetActor = targetToken?.actor ?? null;
    if (!sourceTokenUuid || !targetTokenUuid || !targetActor) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.documentsMissing",
                {},
                language
            )
        );
        return [];
    }
    if (sourceTokenUuid === targetTokenUuid) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.selfTarget",
                {},
                language
            )
        );
        return [];
    }

    const reflex = targetActor.getStatistic?.("reflex") ?? null;
    if (!Number.isFinite(Number(reflex?.dc?.value))) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.reflexMissing",
                {},
                language
            )
        );
        return [];
    }

    const manipulateReach = Number(
        actor.system?.attributes?.reach?.manipulate
    );
    const distance =
        Number.isFinite(manipulateReach) &&
        typeof sourceToken.distanceTo === "function"
            ? sourceToken.distanceTo(targetToken, {
                  reach: manipulateReach,
              })
            : NaN;
    if (!Number.isFinite(manipulateReach) || !Number.isFinite(distance)) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.reachUnavailable",
                {},
                language
            )
        );
        return [];
    }
    if (distance > manipulateReach) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.outOfReach",
                {},
                language
            )
        );
        return [];
    }

    if (
        actor.isOfType?.("character") &&
        Number.isFinite(Number(actor.handsFree)) &&
        Number(actor.handsFree) < 1
    ) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.freeHandRequired",
                {},
                language
            )
        );
        return [];
    }

    mapStage = Number(mapStage);
    if (!Number.isInteger(mapStage) || mapStage < 0 || mapStage > 2) {
        throw new Error(
            localizeModule(
                "combatActions.dirtyTrick.invalidRoll",
                {},
                language
            )
        );
    }

    const roll = await thievery.check.roll({
        action: "dirty-trick",
        attackNumber: mapStage + 1,
        dc: { slug: "reflex" },
        event,
        extraRollOptions: ["action:dirty-trick"],
        identifier: "dirty-trick",
        item: currentFeat,
        target: targetActor,
        token: sourceToken.document,
        title: localizeModule("combatActions.dirtyTrick.title", {}, language),
        traits: ["attack", "manipulate"],
        callback: async (checkRoll, outcome, message) => {
            const normalizedOutcome = normalizeDegreeOfSuccess(outcome);
            if (!normalizedOutcome) {
                throw new Error(
                    localizeModule(
                        "combatActions.dirtyTrick.invalidRoll",
                        {},
                        language
                    )
                );
            }

            await requestDirtyTrickOutcomeApplication({
                sourceTokenUuid,
                targetTokenUuid,
                rollMessageId: message.id,
                outcome: normalizedOutcome,
                mapStage,
                language,
            });
        },
    });

    return roll ? [roll] : [];
}

async function requestDirtyTrickOutcomeApplication(payload) {
    const language = normalizeModuleLanguage(payload.language);
    const sourceToken = await resolveTokenUuid(payload.sourceTokenUuid);
    const targetToken = await resolveTokenUuid(payload.targetTokenUuid);
    const affectedActor =
        payload.outcome === "criticalFailure" ||
        payload.outcome === "failure"
            ? sourceToken?.actor
            : targetToken?.actor;

    if (!affectedActor) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.documentsMissing",
                {},
                language
            )
        );
        return;
    }

    if (!game.user.isGM && !userOwnsActor(affectedActor, game.user)) {
        ui.notifications.warn(
            localizeModule(
                "combatActions.dirtyTrick.gmRequired",
                {},
                language
            )
        );
        return;
    }

    const requestPayload = {
        ...payload,
        requestId: foundry.utils.randomID(),
        requestedAt: Date.now(),
        language,
    };
    const result = await executeAuthorityAsGM(
        "applyDirtyTrickOutcome",
        requestPayload
    );

    if (!result?.ok) {
        ui.notifications.warn(
            result?.message ??
                localizeModule(
                    "combatActions.dirtyTrick.applicationFailed",
                    {},
                    language
                )
        );
    } else if (result.message) {
        ui.notifications.info(result.message);
    }
}

async function applyDirtyTrickOutcome({
    requestingUserId,
    requestedAt,
    sourceTokenUuid,
    targetTokenUuid,
    rollMessageId,
    outcome,
    mapStage,
    language,
}) {
    language = normalizeModuleLanguage(language);
    if (
        !Number.isFinite(Number(requestedAt)) ||
        Date.now() - Number(requestedAt) > DIRTY_TRICK_SOCKET_TTL_MS
    ) {
        return {
            ok: false,
            message: localizeModule(
                "combatActions.dirtyTrick.staleRequest",
                {},
                language
            ),
        };
    }

    const requestingUser = game.users.get(requestingUserId);
    const sourceToken = await resolveTokenUuid(sourceTokenUuid);
    const targetToken = await resolveTokenUuid(targetTokenUuid);
    const sourceActor = sourceToken?.actor ?? null;
    const targetActor = targetToken?.actor ?? null;
    const feat = sourceActor
        ? findActorItemBySlug(sourceActor, "dirty-trick", ["feat"])
        : null;
    const rollMessage = game.messages.get(rollMessageId);
    if (
        !requestingUser ||
        !sourceActor ||
        !targetActor ||
        !feat ||
        !rollMessage
    ) {
        return {
            ok: false,
            message: localizeModule(
                "combatActions.dirtyTrick.documentsMissing",
                {},
                language
            ),
        };
    }
    if (!userOwnsActor(sourceActor, requestingUser)) {
        return {
            ok: false,
            message: localizeModule(
                "combatActions.dirtyTrick.requestPermission",
                {},
                language
            ),
        };
    }

    mapStage = Number(mapStage);
    const context = rollMessage.flags?.pf2e?.context ?? null;
    const verifiedOutcome = normalizeDegreeOfSuccess(context?.outcome);
    const contextTraits = Array.from(context?.traits ?? []);
    const rollIsValid =
        rollMessage.isRoll &&
        rollMessage.author?.id === requestingUserId &&
        context?.type === "skill-check" &&
        context?.action === "dirty-trick" &&
        context?.origin?.actor === sourceActor.uuid &&
        context?.target?.actor === targetActor.uuid &&
        contextTraits.includes("attack") &&
        contextTraits.includes("manipulate") &&
        Number.isInteger(mapStage) &&
        mapStage >= 0 &&
        mapStage <= 2 &&
        Number(context?.mapIncreases) === mapStage &&
        verifiedOutcome === outcome;
    if (!rollIsValid) {
        return {
            ok: false,
            message: localizeModule(
                "combatActions.dirtyTrick.invalidRoll",
                {},
                language
            ),
        };
    }

    switch (verifiedOutcome) {
        case "criticalSuccess":
            return applyDirtyTrickClumsy({
                sourceActor,
                sourceToken,
                targetActor,
                targetToken,
                feat,
                rollMessage,
                outcome: verifiedOutcome,
                temporary: false,
                language,
            });
        case "success":
            return applyDirtyTrickClumsy({
                sourceActor,
                sourceToken,
                targetActor,
                targetToken,
                feat,
                rollMessage,
                outcome: verifiedOutcome,
                temporary: true,
                language,
            });
        case "failure":
            return { ok: true };
        case "criticalFailure":
            if (sourceActor.isImmuneTo?.("prone")) {
                return {
                    ok: true,
                    message: localizeModule(
                        "combatActions.dirtyTrick.immuneProne",
                        {},
                        language
                    ),
                };
            }
            if (!sourceActor.hasCondition?.("prone")) {
                await sourceActor.toggleCondition("prone", {
                    active: true,
                });
            }
            return { ok: true };
        default:
            return {
                ok: false,
                message: localizeModule(
                    "combatActions.dirtyTrick.invalidRoll",
                    {},
                    language
                ),
            };
    }
}

async function applyDirtyTrickClumsy({
    sourceActor,
    sourceToken,
    targetActor,
    targetToken,
    feat,
    rollMessage,
    outcome,
    temporary,
    language,
}) {
    if (targetActor.isImmuneTo?.("clumsy")) {
        return {
            ok: true,
            message: localizeModule(
                "combatActions.dirtyTrick.immuneClumsy",
                {},
                language
            ),
        };
    }

    const [effect] = await targetActor.createEmbeddedDocuments("Item", [
        createDirtyTrickClumsyEffectSource({
            sourceActor,
            sourceToken,
            targetActor,
            targetToken,
            feat,
            rollMessage,
            outcome,
            temporary,
            language,
        }),
    ]);
    if (!effect) {
        return {
            ok: false,
            message: localizeModule(
                "combatActions.dirtyTrick.conditionCreateFailed",
                {},
                language
            ),
        };
    }

    const grant = effect.flags?.pf2e?.itemGrants?.dirtyTrickClumsy;
    const condition = targetActor.items.get(grant?.id ?? "");
    const grantIsValid =
        condition?.isOfType?.("condition") &&
        getItemSlug(condition) === "clumsy" &&
        condition.flags?.pf2e?.grantedBy?.id === effect.id;
    if (!grantIsValid) {
        if (targetActor.items.has(effect.id)) {
            await effect.delete();
        }
        return {
            ok: false,
            message: localizeModule(
                "combatActions.dirtyTrick.conditionCreateFailed",
                {},
                language
            ),
        };
    }

    return { ok: true };
}

function createDirtyTrickClumsyEffectSource({
    sourceActor,
    sourceToken,
    targetActor,
    targetToken,
    feat,
    rollMessage,
    outcome,
    temporary,
    language,
}) {
    const degreeOfSuccess = Number(
        rollMessage.rolls?.[0]?.options?.degreeOfSuccess
    );
    const rollTotal = Number(rollMessage.rolls?.[0]?.total);

    return {
        name: localizeModule(
            temporary
                ? "combatActions.dirtyTrick.effect.successName"
                : "combatActions.dirtyTrick.effect.criticalSuccessName",
            {},
            language
        ),
        type: "effect",
        img: "systems/pf2e/icons/conditions/clumsy.webp",
        system: {
            description: {
                value: localizeModule(
                    temporary
                        ? "combatActions.dirtyTrick.effect.successDescription"
                        : "combatActions.dirtyTrick.effect.criticalSuccessDescription",
                    {},
                    language
                ),
                gm: "",
            },
            rules: [
                {
                    key: "GrantItem",
                    uuid: DIRTY_TRICK_CLUMSY_UUID,
                    flag: "dirtyTrickClumsy",
                    allowDuplicate: true,
                    onDeleteActions: {
                        grantee: "cascade",
                        granter: "cascade",
                    },
                },
            ],
            slug: DIRTY_TRICK_EFFECT_SLUG,
            level: { value: 1 },
            traits: {
                value: [],
                otherTags: [],
            },
            duration: temporary
                ? {
                      value: 1,
                      unit: "rounds",
                      expiry: "turn-start",
                      sustained: false,
                  }
                : {
                      value: -1,
                      unit: "unlimited",
                      expiry: null,
                      sustained: false,
                  },
            tokenIcon: { show: false },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: {
                origin: {
                    actor: sourceActor.uuid,
                    token: sourceToken.uuid,
                    item: feat.uuid,
                    spellcasting: null,
                    rollOptions: [],
                },
                target: {
                    actor: targetActor.uuid,
                    token: targetToken.uuid,
                },
                roll: {
                    total: Number.isFinite(rollTotal) ? rollTotal : 0,
                    degreeOfSuccess: Number.isInteger(degreeOfSuccess)
                        ? degreeOfSuccess
                        : null,
                },
            },
        },
        flags: {
            [MODULE_ID]: {
                dirtyTrickClumsy: {
                    sourceActorUuid: sourceActor.uuid,
                    sourceTokenUuid: sourceToken.uuid,
                    targetTokenUuid: targetToken.uuid,
                    featUuid: feat.uuid,
                    rollMessageId: rollMessage.id,
                    outcome,
                },
            },
        },
    };
}

/**
 * Выполняет Guiding Shot через подготовленный PF2e Strike. Макрос из
 * compendium остаётся только диспетчером к этой публичной функции.
 */
async function useGuidingShot({ event = null } = {}) {
    const language = getModuleLanguage();
    const controlled = Array.from(canvas?.tokens?.controlled ?? []);
    const targets = Array.from(game.user.targets ?? []);

    if (controlled.length === 0) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.tokenMissing", {}, language)
        );
        return;
    }
    if (controlled.length > 1) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.tooManyTokens", {}, language)
        );
        return;
    }
    if (targets.length === 0) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.targetMissing", {}, language)
        );
        return;
    }
    if (targets.length > 1) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.tooManyTargets", {}, language)
        );
        return;
    }

    const sourceTokenObject = controlled[0];
    const targetTokenObject = targets[0];
    const sourceToken = sourceTokenObject.document;
    const targetToken = targetTokenObject.document;
    const sourceActor = sourceTokenObject.actor ?? null;
    const targetActor = targetTokenObject.actor ?? null;

    if (!sourceActor || !targetActor) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.actorMissing", {}, language)
        );
        return;
    }

    const compatibleCreature =
        sourceActor.isOfType?.("character", "creature") ??
        ["character", "npc", "familiar"].includes(sourceActor.type);
    if (!compatibleCreature) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.actorType", {}, language)
        );
        return;
    }

    if (
        !sourceActor.testUserPermission(
            game.user,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        )
    ) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.noPermission", {}, language)
        );
        return;
    }

    if (
        !findActorItemBySlug(
            sourceActor,
            GUIDING_SHOT_FEAT_SLUG,
            ["feat"]
        )
    ) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.featMissing", {}, language)
        );
        return;
    }

    const combat = game.combat ?? null;
    if (!combat || !(combat.started ?? Number(combat.round) > 0)) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.noEncounter", {}, language)
        );
        return;
    }

    const sourceCombatant = combat.combatants.find(
        (combatant) =>
            combatant.tokenId === sourceToken.id &&
            combatant.sceneId === sourceToken.parent?.id
    );
    if (!sourceCombatant || combat.combatant?.id !== sourceCombatant.id) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.notTurn", {}, language)
        );
        return;
    }

    if (activeGuidingShotUses.has(sourceActor.uuid)) {
        ui.notifications.warn(
            localizeModule("guidingShot.validation.alreadyRunning", {}, language)
        );
        return;
    }

    activeGuidingShotUses.add(sourceActor.uuid);

    try {
        const strikes = getGuidingShotRangedStrikes(sourceActor);
        if (strikes.length === 0) {
            ui.notifications.warn(
                localizeModule("guidingShot.validation.noRangedWeapon", {}, language)
            );
            return;
        }

        const strike =
            strikes.length === 1
                ? strikes[0]
                : await chooseGuidingShotStrike(strikes, language);
        if (!strike) return;

        const mapVariant = await chooseGuidingShotMapVariant(
            strike.variants,
            language
        );
        if (!mapVariant) return;
        if (
            game.combat?.id !== combat.id ||
            combat.combatant?.id !== sourceCombatant.id
        ) {
            ui.notifications.warn(
                localizeModule("guidingShot.validation.notTurn", {}, language)
            );
            return;
        }

        const activationId = foundry.utils.randomID();
        const rollOption =
            `${MODULE_ID}:guiding-shot:${activationId}`.toLocaleLowerCase();
        const captured = {
            activationId,
            userId: game.user.id,
            language,
            sourceActorUuid: sourceActor.uuid,
            sourceTokenUuid: sourceToken.uuid,
            sourceCombatantId: sourceCombatant.id,
            combatId: combat.id,
            round: Number(combat.round),
            turn: Number(combat.turn),
            targetActorUuid: targetActor.uuid,
            targetTokenUuid: targetToken.uuid,
            weaponItemUuid: strike.item.uuid,
            strikeSlug: String(strike.slug ?? strike.item.slug ?? ""),
            mapVariant: mapVariant.index,
            startedAt: Date.now(),
            rollOption,
        };

        let callbackOutcome = null;
        let rollMessageId = null;
        const roll = await mapVariant.variant.roll({
            event: getGuidingShotRollEvent(event),
            target: targetTokenObject,
            options: [rollOption],
            callback: (_roll, outcome, message) => {
                callbackOutcome = normalizeDegreeOfSuccess(outcome);
                rollMessageId = message?.id ?? null;
            },
        });

        if (!roll) return;

        const outcome =
            callbackOutcome ??
            getGuidingShotOutcomeFromRoll(roll);
        if (!outcome) {
            ui.notifications.warn(
                localizeModule("guidingShot.result.unknown", {}, language)
            );
            return;
        }
        if (!rollMessageId) {
            ui.notifications.warn(
                localizeModule("guidingShot.result.unknown", {}, language)
            );
            return;
        }

        const bonus =
            outcome === "criticalSuccess"
                ? 2
                : outcome === "success"
                  ? 1
                  : 0;
        if (bonus === 0) return;

        await requestGuidingShotApplication({
            ...captured,
            outcome,
            bonus,
            rollMessageId,
        });
    } catch (error) {
        console.error(`${MODULE_TITLE} | Guiding Shot failed.`, error);
        ui.notifications.error(
            localizeModule("guidingShot.strike.error", {}, language)
        );
    } finally {
        activeGuidingShotUses.delete(sourceActor.uuid);
    }
}

function getGuidingShotRangedStrikes(actor) {
    return Array.from(actor.system?.actions ?? []).filter((strike) => {
        const weapon = strike?.item ?? null;
        return (
            strike?.type === "strike" &&
            strike.ready === true &&
            strike.canAttack !== false &&
            weapon?.type === "weapon" &&
            weapon.isRanged === true &&
            weapon.category !== "unarmed" &&
            weapon.altUsageType !== "thrown" &&
            Array.isArray(strike.variants) &&
            strike.variants.some(
                (variant) => variant?.roll instanceof Function
            )
        );
    });
}

function chooseGuidingShotStrike(strikes, language) {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) {
        ui.notifications.error(
            localizeModule("common.dialogUnavailable", {}, language)
        );
        return Promise.resolve(null);
    }

    const options = strikes
        .map((strike, index) => {
            const modifier = Number(strike.totalModifier);
            const signedModifier = Number.isFinite(modifier)
                ? `${modifier >= 0 ? "+" : ""}${modifier}`
                : String(strike.variants?.[0]?.label ?? "");
            const label = localizeModule(
                "guidingShot.weapon.option",
                {
                    weapon: strike.label,
                    modifier: signedModifier,
                },
                language
            );
            return `<option value="${index}">${escapeHtml(label)}</option>`;
        })
        .join("");
    const content = localizeModule(
        "guidingShot.weapon.prompt",
        { options },
        language
    );

    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        new DialogClass({
            title: localizeModule("guidingShot.weapon.title", {}, language),
            content,
            buttons: {
                choose: {
                    icon: '<i class="fa-solid fa-check"></i>',
                    label: localizeModule("guidingShot.common.choose", {}, language),
                    callback: (html) => {
                        const root = getApplicationElement(html);
                        const index = Number(
                            root?.querySelector(
                                '[name="guiding-shot-weapon"]'
                            )?.value
                        );
                        finish(strikes[index] ?? null);
                    },
                },
                cancel: {
                    icon: '<i class="fa-solid fa-xmark"></i>',
                    label: localizeModule("common.cancel", {}, language),
                    callback: () => finish(null),
                },
            },
            default: "choose",
            close: () => finish(null),
        }).render(true);
    });
}

function chooseGuidingShotMapVariant(variants, language) {
    const available = Array.from(variants ?? [])
        .map((variant, index) => ({ variant, index }))
        .filter(({ variant }) => variant?.roll instanceof Function)
        .slice(0, 3);
    if (available.length === 0) return Promise.resolve(null);

    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) {
        ui.notifications.error(
            localizeModule("common.dialogUnavailable", {}, language)
        );
        return Promise.resolve(null);
    }

    const options = available
        .map(({ variant, index }) => {
            const stage = localizeModule(
                `guidingShot.map.stage${index}`,
                {},
                language
            );
            const label = localizeModule(
                "guidingShot.map.option",
                {
                    stage,
                    systemLabel: variant.label,
                },
                language
            );
            return `<option value="${index}">${escapeHtml(label)}</option>`;
        })
        .join("");
    const content = localizeModule(
        "guidingShot.map.prompt",
        { options },
        language
    );

    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        new DialogClass({
            title: localizeModule("guidingShot.map.title", {}, language),
            content,
            buttons: {
                choose: {
                    icon: '<i class="fa-solid fa-dice-d20"></i>',
                    label: localizeModule("guidingShot.common.roll", {}, language),
                    callback: (html) => {
                        const root = getApplicationElement(html);
                        const index = Number(
                            root?.querySelector(
                                '[name="guiding-shot-map"]'
                            )?.value
                        );
                        finish(
                            available.find(
                                (entry) => entry.index === index
                            ) ?? null
                        );
                    },
                },
                cancel: {
                    icon: '<i class="fa-solid fa-xmark"></i>',
                    label: localizeModule("common.cancel", {}, language),
                    callback: () => finish(null),
                },
            },
            default: "choose",
            close: () => finish(null),
        }).render(true);
    });
}

/**
 * PF2e 8.3.0 читает из event модификаторы клавиш и пользовательскую
 * настройку окна. Значение shift инвертируется только когда это необходимо,
 * чтобы Guiding Shot всегда открыл штатный CheckModifiersDialog.
 */
function getGuidingShotRollEvent(event) {
    const showCheckDialogs = game.user.settings?.showCheckDialogs ?? true;
    return {
        ctrlKey: Boolean(event?.ctrlKey),
        metaKey: Boolean(event?.metaKey),
        shiftKey: !showCheckDialogs,
    };
}

function getGuidingShotOutcomeFromRoll(roll) {
    const rawDegree =
        roll?.degreeOfSuccess ??
        roll?.options?.degreeOfSuccess;
    const degree =
        rawDegree === null || rawDegree === undefined
            ? Number.NaN
            : Number(rawDegree);
    if (Number.isInteger(degree) && degree >= 0 && degree <= 3) {
        return [
            "criticalFailure",
            "failure",
            "success",
            "criticalSuccess",
        ][degree];
    }
    return normalizeDegreeOfSuccess(roll?.options?.outcome);
}

async function requestGuidingShotApplication(payload) {
    const targetActor = await fromUuid(payload.targetActorUuid);
    if (targetActor?.documentName !== "Actor") {
        ui.notifications.warn(
            localizeModule(
                "guidingShot.application.documentsMissing",
                {},
                payload.language
            )
        );
        return;
    }

    const requestPayload = {
        ...payload,
        requestId: foundry.utils.randomID(),
        requestedAt: Date.now(),
        language: normalizeModuleLanguage(payload.language),
    };
    const result = await executeAuthorityAsGM(
        "applyGuidingShot",
        requestPayload
    );

    if (!result?.ok) {
        ui.notifications.warn(
            result?.message ??
            localizeModule(
                "guidingShot.application.failed",
                {},
                payload.language
            )
        );
    }
}

async function applyGuidingShotEffect({
    requestingUserId,
    requestId,
    requestedAt,
    activationId,
    language,
    sourceActorUuid,
    sourceTokenUuid,
    sourceCombatantId,
    combatId,
    round,
    turn,
    targetActorUuid,
    targetTokenUuid,
    weaponItemUuid,
    strikeSlug,
    mapVariant,
    startedAt,
    rollOption,
    rollMessageId,
    outcome,
    bonus,
}) {
    language = normalizeModuleLanguage(language);
    if (
        !activationId ||
        !sourceActorUuid ||
        !sourceTokenUuid ||
        !targetActorUuid ||
        !targetTokenUuid ||
        !combatId ||
        !sourceCombatantId ||
        !rollMessageId
    ) {
        return {
            ok: false,
            message: localizeModule(
                "guidingShot.application.documentsMissing",
                {},
                language
            ),
        };
    }
    if (
        activationId &&
        processedGuidingShotApplications.has(activationId)
    ) {
        return processedGuidingShotApplications.get(activationId);
    }
    if (
        requestId &&
        processedGuidingShotSocketRequests.has(requestId)
    ) {
        return processedGuidingShotSocketRequests.get(requestId);
    }
    if (
        requestedAt &&
        Date.now() - Number(requestedAt) > GUIDING_SHOT_SOCKET_TTL_MS
    ) {
        return {
            ok: false,
            message: localizeModule(
                "guidingShot.application.stale",
                {},
                language
            ),
        };
    }

    const applicationKey = `${targetActorUuid}:${sourceActorUuid}`;
    if (processingGuidingShotApplications.has(applicationKey)) {
        return {
            ok: false,
            message: localizeModule(
                "guidingShot.application.busy",
                {},
                language
            ),
        };
    }
    processingGuidingShotApplications.add(applicationKey);

    try {
        const requestingUser = game.users.get(requestingUserId);
        const sourceToken = await resolveTokenUuid(sourceTokenUuid);
        const targetToken = await resolveTokenUuid(targetTokenUuid);
        const sourceActor = sourceToken?.actor ?? null;
        const targetActor = targetToken?.actor ?? null;
        const combat = game.combats.get(combatId);
        const sourceCombatant = combat?.combatants.get(sourceCombatantId);

        if (
            !requestingUser ||
            !sourceActor ||
            !targetActor ||
            sourceActor.uuid !== sourceActorUuid ||
            targetActor.uuid !== targetActorUuid
        ) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.application.documentsMissing",
                    {},
                    language
                ),
            };
        }
        if (
            !sourceActor.testUserPermission(
                requestingUser,
                CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
            )
        ) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.application.noPermission",
                    {},
                    language
                ),
            };
        }
        if (
            !findActorItemBySlug(
                sourceActor,
                GUIDING_SHOT_FEAT_SLUG,
                ["feat"]
            )
        ) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.validation.featMissing",
                    {},
                    language
                ),
            };
        }
        if (
            !combat ||
            !sourceCombatant ||
            sourceCombatant.actor?.uuid !== sourceActor.uuid ||
            sourceCombatant.tokenId !== sourceToken.id ||
            sourceCombatant.sceneId !== sourceToken.parent?.id
        ) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.validation.notTurn",
                    {},
                    language
                ),
            };
        }
        if (
            combat.combatant?.id === sourceCombatant.id &&
            (
                Number(combat.round) !== Number(round) ||
                Number(combat.turn) !== Number(turn)
            )
        ) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.application.stale",
                    {},
                    language
                ),
            };
        }
        const expectedBonus =
            outcome === "criticalSuccess"
                ? 2
                : outcome === "success"
                  ? 1
                  : 0;
        if (Number(bonus) !== expectedBonus || expectedBonus === 0) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.result.unknown",
                    {},
                    language
                ),
            };
        }

        const preparedStrike = Array.from(
            sourceActor.system?.actions ?? []
        ).find(
            (strike) =>
                strike?.type === "strike" &&
                strike.item?.type === "weapon" &&
                strike.item.isRanged === true &&
                strike.item.category !== "unarmed" &&
                strike.item.altUsageType !== "thrown" &&
                strike.item?.uuid === weaponItemUuid &&
                String(strike.slug ?? strike.item?.slug ?? "") === strikeSlug &&
                strike.variants?.[Number(mapVariant)]?.roll instanceof Function
        );
        if (!preparedStrike) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.validation.noRangedWeapon",
                    {},
                    language
                ),
            };
        }

        const rollMessage = game.messages.get(rollMessageId);
        const context = rollMessage?.flags?.pf2e?.context;
        const messageOutcome = normalizeDegreeOfSuccess(
            context?.outcome
        );
        if (
            !rollMessage ||
            rollMessage.author?.id !== requestingUserId ||
            context?.type !== "attack-roll" ||
            context.origin?.actor !== sourceActorUuid ||
            context.target?.actor !== targetActorUuid ||
            context.target?.token !== targetTokenUuid ||
            !context.options?.includes(rollOption) ||
            messageOutcome !== outcome
        ) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.result.unknown",
                    {},
                    language
                ),
            };
        }

        const sourceSignature = String(sourceActor.signature ?? "").trim();
        if (!sourceSignature) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.application.signatureMissing",
                    {},
                    language
                ),
            };
        }

        const template = await game.packs
            .get(EFFECT_PACK_ID)
            ?.getDocument(GUIDING_SHOT_EFFECT_ID);
        if (!template) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.application.effectMissing",
                    {},
                    language
                ),
            };
        }

        const existingIds = getGuidingShotEffects(targetActor)
            .filter(
                (effect) =>
                    getGuidingShotData(effect)?.sourceActorUuid ===
                    sourceActorUuid
            )
            .map((effect) => effect.id);
        if (existingIds.length > 0) {
            await targetActor.deleteEmbeddedDocuments("Item", existingIds);
        }

        const effectSource = template.toObject();
        delete effectSource._id;
        effectSource.name = "Effect: Guiding Shot";
        effectSource.system.description.value = localizeModule(
            "guidingShot.effect.description",
            { bonus },
            language
        );
        effectSource.system.badge = {
            type: "counter",
            value: Number(bonus),
            min: 1,
            max: 2,
        };
        effectSource.system.duration = {
            value: -1,
            unit: "unlimited",
            expiry: null,
            sustained: false,
        };
        effectSource.system.rules = effectSource.system.rules.map(
            (rule) =>
                rule.key === "EphemeralEffect"
                    ? {
                          ...rule,
                          predicate: [
                              {
                                  not:
                                      `origin:signature:${sourceSignature}`,
                              },
                          ],
                      }
                    : rule
        );
        effectSource.flags ??= {};
        effectSource.flags[MODULE_ID] = {
            guidingShot: {
                feature: GUIDING_SHOT_FEATURE_ID,
                sourceActorUuid,
                sourceTokenUuid,
                sourceCombatantId,
                sourceUserId: requestingUserId,
                targetActorUuid,
                targetTokenUuid,
                combatId,
                createdRound: Number(round),
                createdTurn: Number(turn),
                bonus: Number(bonus),
                language,
                consumed: false,
                activationId,
                weaponItemUuid,
                strikeSlug,
                mapVariant: Number(mapVariant),
                startedAt: Number(startedAt),
                rollMessageId: rollMessageId ?? null,
            },
        };
        effectSource._stats = {
            ...effectSource._stats,
            compendiumSource: GUIDING_SHOT_EFFECT_UUID,
        };

        const [created] = await targetActor.createEmbeddedDocuments(
            "Item",
            [effectSource]
        );
        if (!created) {
            return {
                ok: false,
                message: localizeModule(
                    "guidingShot.application.failed",
                    {},
                    language
                ),
            };
        }

        registerGuidingShotActivation(created);
        await postGuidingShotChat({
            sourceActor,
            sourceToken,
            activationId,
            bonus: Number(bonus),
            language,
        });

        const result = {
            ok: true,
            activationId,
            effectUuid: created.uuid,
            processedAt: Date.now(),
        };
        if (requestId) {
            processedGuidingShotSocketRequests.set(requestId, result);
        }
        processedGuidingShotApplications.set(activationId, result);
        cleanupGuidingShotCaches();
        return result;
    } finally {
        processingGuidingShotApplications.delete(applicationKey);
    }
}

async function postGuidingShotChat({
    sourceActor,
    sourceToken,
    activationId,
    bonus,
    language,
}) {
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({
            actor: sourceActor,
            token: sourceToken,
        }),
        content: await localizeChatForFoundryLanguage(
            "guidingShot.chat.applied",
            { bonus },
            language
        ),
        flags: {
            [MODULE_ID]: {
                language,
                guidingShot: { activationId },
            },
        },
    });
}

function getGuidingShotEffects(actor) {
    return Array.from(actor?.items ?? []).filter(
        (item) =>
            item.type === "effect" &&
            getGuidingShotData(item)?.feature === GUIDING_SHOT_FEATURE_ID
    );
}

function getGuidingShotData(effect) {
    return (
        effect?.getFlag?.(MODULE_ID, "guidingShot") ??
        effect?.flags?.[MODULE_ID]?.guidingShot ??
        null
    );
}

function registerGuidingShotActivation(effect) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;
    const data = getGuidingShotData(effect);
    if (!data?.activationId || !effect.parent?.uuid) return;

    guidingShotActivations.set(data.activationId, {
        activationId: data.activationId,
        effectId: effect.id,
        targetActorUuid: effect.parent.uuid,
        sourceActorUuid: data.sourceActorUuid,
        sourceCombatantId: data.sourceCombatantId,
        combatId: data.combatId,
        createdRound: Number(data.createdRound),
        createdTurn: Number(data.createdTurn),
    });
}

function unregisterGuidingShotActivation(effect) {
    const activationId = getGuidingShotData(effect)?.activationId;
    if (activationId) guidingShotActivations.delete(activationId);
}

function handleGuidingShotItemCreated(item) {
    if (!item?.isEmbedded || item.parent?.documentName !== "Actor") return;
    registerGuidingShotActivation(item);
}

function handleGuidingShotItemDeleted(item) {
    unregisterGuidingShotActivation(item);
}

async function rebuildGuidingShotActivationRegistry() {
    if (!game.user?.isGM || game.users.activeGM !== game.user) return;

    guidingShotActivations.clear();
    const actors = new Map();
    for (const token of canvas?.scene?.tokens ?? []) {
        if (token.actor) actors.set(token.actor.uuid, token.actor);
    }
    for (const combat of game.combats ?? []) {
        for (const combatant of combat.combatants ?? []) {
            if (combatant.actor) {
                actors.set(combatant.actor.uuid, combatant.actor);
            }
        }
    }

    for (const actor of actors.values()) {
        for (const effect of getGuidingShotEffects(actor)) {
            const data = getGuidingShotData(effect);
            const combat = game.combats.get(data.combatId);
            const sourceCombatant = combat?.combatants.get(
                data.sourceCombatantId
            );
            const sourceTurnRestarted =
                combat?.combatant?.id === data.sourceCombatantId &&
                (
                    Number(combat.round) !== Number(data.createdRound) ||
                    Number(combat.turn) !== Number(data.createdTurn)
                );
            if (
                !combat ||
                combat.active === false ||
                !sourceCombatant ||
                sourceTurnRestarted
            ) {
                await effect.delete();
                continue;
            }
            registerGuidingShotActivation(effect);
        }
    }
}

function cleanupGuidingShotCaches(now = Date.now()) {
    for (const [activationId, result] of processedGuidingShotApplications) {
        const timestamp = Number(result?.processedAt ?? 0);
        if (timestamp && now - timestamp > GUIDING_SHOT_MESSAGE_TTL_MS) {
            processedGuidingShotApplications.delete(activationId);
        }
    }
    for (const [messageId, timestamp] of processedGuidingShotAttackMessages) {
        if (now - timestamp > GUIDING_SHOT_MESSAGE_TTL_MS) {
            processedGuidingShotAttackMessages.delete(messageId);
        }
    }
    for (const [requestId, result] of processedGuidingShotSocketRequests) {
        const timestamp = Number(result?.processedAt ?? 0);
        if (timestamp && now - timestamp > GUIDING_SHOT_MESSAGE_TTL_MS) {
            processedGuidingShotSocketRequests.delete(requestId);
        }
    }
}

function handleGuidingShotAttackMessage(message, _options, userId) {
    const context = message?.flags?.pf2e?.context;
    if (context?.type !== "attack-roll") return;
    if (userId !== game.user.id) return;
    if (message.author?.id && message.author.id !== game.user.id) return;
    if (
        processingGuidingShotAttackMessages.has(message.id) ||
        processedGuidingShotAttackMessages.has(message.id)
    ) {
        return;
    }

    processingGuidingShotAttackMessages.add(message.id);
    window.setTimeout(async () => {
        try {
            await processGuidingShotAttackMessage(message);
            processedGuidingShotAttackMessages.set(message.id, Date.now());
            cleanupGuidingShotCaches();
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Guiding Shot consumption failed.`,
                error
            );
            ui.notifications.warn(
                localizeModule(
                    "guidingShot.consumption.failed",
                    {},
                    getMessageModuleLanguage(message)
                )
            );
        } finally {
            processingGuidingShotAttackMessages.delete(message.id);
        }
    }, 0);
}

async function processGuidingShotAttackMessage(message) {
    const context = message.flags?.pf2e?.context;
    const attackerActorUuid = context?.origin?.actor ?? null;
    const targetActorUuid = context?.target?.actor ?? null;
    const targetTokenUuid = context?.target?.token ?? null;
    if (!attackerActorUuid || !targetActorUuid || !targetTokenUuid) return;

    const targetActor = await fromUuid(targetActorUuid);
    if (targetActor?.documentName !== "Actor") return;

    const activationIds = getGuidingShotEffects(targetActor)
        .filter((effect) => {
            const data = getGuidingShotData(effect);
            return (
                !data.consumed &&
                data.targetActorUuid === targetActorUuid &&
                data.targetTokenUuid === targetTokenUuid &&
                data.sourceActorUuid !== attackerActorUuid
            );
        })
        .map((effect) => getGuidingShotData(effect).activationId)
        .filter(Boolean);
    if (activationIds.length === 0) return;

    const language = getMessageModuleLanguage(message);
    const payload = {
        requestId: foundry.utils.randomID(),
        requestedAt: Date.now(),
        messageId: message.id,
        attackerActorUuid,
        targetActorUuid,
        targetTokenUuid,
        activationIds,
        language,
    };
    const result = await executeAuthorityAsGM("consumeGuidingShot", payload);
    if (!result?.ok) {
        throw new Error(
            localizeModule(
                "guidingShot.consumption.failed",
                {},
                language
            )
        );
    }
}

async function consumeGuidingShotEffects({
    requestingUserId,
    requestId,
    requestedAt,
    messageId,
    attackerActorUuid,
    targetActorUuid,
    targetTokenUuid,
    activationIds,
    language,
}) {
    language = normalizeModuleLanguage(language);
    if (
        !messageId ||
        !attackerActorUuid ||
        !targetActorUuid ||
        !targetTokenUuid
    ) {
        return { ok: false, invalid: true };
    }
    if (
        requestId &&
        processedGuidingShotSocketRequests.has(requestId)
    ) {
        return processedGuidingShotSocketRequests.get(requestId);
    }
    if (
        Date.now() - Number(requestedAt) > GUIDING_SHOT_SOCKET_TTL_MS
    ) {
        return { ok: false, stale: true };
    }

    const message = game.messages.get(messageId);
    const context = message?.flags?.pf2e?.context;
    const requestingUser = game.users.get(requestingUserId);
    const attackerActor = await fromUuid(attackerActorUuid);
    if (
        !message ||
        !requestingUser ||
        attackerActor?.documentName !== "Actor" ||
        !attackerActor.testUserPermission(
            requestingUser,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        ) ||
        !message.isRoll ||
        message.author?.id !== requestingUserId ||
        context?.type !== "attack-roll" ||
        context.origin?.actor !== attackerActorUuid ||
        context.target?.actor !== targetActorUuid ||
        context.target?.token !== targetTokenUuid
    ) {
        return { ok: false, invalid: true };
    }

    const targetActor = await fromUuid(targetActorUuid);
    if (targetActor?.documentName !== "Actor" || !targetActor.isOwner) {
        return { ok: false, permission: false };
    }

    const requestedIds = new Set(activationIds ?? []);
    const effects = getGuidingShotEffects(targetActor).filter((effect) => {
        const data = getGuidingShotData(effect);
        return (
            requestedIds.has(data.activationId) &&
            data.targetActorUuid === targetActorUuid &&
            data.targetTokenUuid === targetTokenUuid &&
            data.sourceActorUuid !== attackerActorUuid &&
            !data.consumed
        );
    });
    const consumed = [];

    for (const effect of effects) {
        const data = getGuidingShotData(effect);
        if (processingGuidingShotActivations.has(data.activationId)) continue;
        processingGuidingShotActivations.add(data.activationId);
        try {
            await effect.update({
                [`flags.${MODULE_ID}.guidingShot.consumed`]: true,
            });
            await effect.delete();
            consumed.push(data.activationId);
        } finally {
            processingGuidingShotActivations.delete(data.activationId);
        }
    }

    const result = {
        ok: true,
        consumed,
        processedAt: Date.now(),
    };
    if (requestId) {
        processedGuidingShotSocketRequests.set(requestId, result);
        cleanupGuidingShotCaches();
    }
    return result;
}

async function handleGuidingShotCombatUpdate(combat, changed) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;

    if (changed.active === false) {
        await removeRegisteredGuidingShotEffects(
            (entry) => entry.combatId === combat.id
        );
        return;
    }
    if (!("round" in changed || "turn" in changed)) return;

    const current = combat.combatant;
    if (!current) return;
    await removeRegisteredGuidingShotEffects((entry) => {
        if (
            entry.combatId !== combat.id ||
            entry.sourceCombatantId !== current.id
        ) {
            return false;
        }
        return !(
            entry.createdRound === Number(combat.round) &&
            entry.createdTurn === Number(combat.turn)
        );
    });
}

async function handleGuidingShotCombatantDeleted(combatant) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;
    await removeRegisteredGuidingShotEffects(
        (entry) =>
            entry.combatId === combatant.parent?.id &&
            entry.sourceCombatantId === combatant.id
    );
}

async function handleGuidingShotCombatDeleted(combat) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;
    await removeRegisteredGuidingShotEffects(
        (entry) => entry.combatId === combat.id
    );
}

async function removeRegisteredGuidingShotEffects(predicate) {
    const entries = Array.from(guidingShotActivations.values()).filter(
        predicate
    );
    for (const entry of entries) {
        if (processingGuidingShotActivations.has(entry.activationId)) continue;
        processingGuidingShotActivations.add(entry.activationId);
        try {
            const actor = await fromUuid(entry.targetActorUuid);
            const effect = actor?.items?.get(entry.effectId) ?? null;
            if (
                effect &&
                getGuidingShotData(effect)?.activationId ===
                    entry.activationId
            ) {
                await effect.delete();
            }
            guidingShotActivations.delete(entry.activationId);
        } finally {
            processingGuidingShotActivations.delete(entry.activationId);
        }
    }
}

function handleSharedStratagemAttackMessage(message, _options, userId) {
    const context = message?.flags?.pf2e?.context;
    if (context?.type !== "attack-roll") return;
    if (userId !== game.user.id) return;
    if (message.author?.id && message.author.id !== game.user.id) return;
    if (
        processingSharedStratagemAttackMessages.has(message.id) ||
        processedSharedStratagemAttackMessages.has(message.id)
    ) {
        return;
    }

    processingSharedStratagemAttackMessages.add(message.id);
    window.setTimeout(async () => {
        try {
            await processSharedStratagemConsumption(message);
            if (
                game.settings.get(
                    MODULE_ID,
                    "automaticSharedStratagem"
                )
            ) {
                await processSharedStratagemTrigger(message);
            }
            processedSharedStratagemAttackMessages.set(
                message.id,
                Date.now()
            );
            cleanupSharedStratagemCaches();
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Shared Stratagem processing failed.`,
                error
            );
            ui.notifications.warn(
                error?.message ||
                localizeModule(
                    "sharedStratagem.error.failed",
                    {},
                    getMessageModuleLanguage(message)
                )
            );
        } finally {
            processingSharedStratagemAttackMessages.delete(message.id);
        }
    }, 0);
}

async function processSharedStratagemTrigger(message) {
    const strike = await detectDeviseAStratagemStrike(message);
    if (!strike) return;

    const {
        context,
        sourceActor,
        sourceToken,
        targetActor,
        targetToken,
    } = strike;

    const language = getMessageModuleLanguage(message);
    const sourceActorUuid = context?.origin?.actor ?? null;
    const sourceTokenUuid = context?.origin?.token ?? null;
    const targetActorUuid = context?.target?.actor ?? null;
    const targetTokenUuid = context?.target?.token ?? null;
    if (
        !message.isRoll ||
        !sourceActorUuid ||
        !sourceTokenUuid ||
        !targetActorUuid ||
        !targetTokenUuid
    ) {
        throw new Error(
            localizeModule(
                "sharedStratagem.error.documentsMissing",
                {},
                language
            )
        );
    }

    if (
        !sourceActor ||
        !targetActor ||
        sourceActor.uuid !== sourceActorUuid ||
        targetActor.uuid !== targetActorUuid
    ) {
        throw new Error(
            localizeModule(
                "sharedStratagem.error.documentsMissing",
                {},
                language
            )
        );
    }
    if (
        !sourceActor.isOfType?.("character") ||
        !sourceActor.testUserPermission(
            game.user,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        )
    ) {
        throw new Error(
            localizeModule(
                "sharedStratagem.error.noPermission",
                {},
                language
            )
        );
    }
    if (
        !findActorItemBySlug(
            sourceActor,
            SHARED_STRATAGEM_FEAT_SLUG,
            ["feat"]
        )
    ) {
        return;
    }

    const combat = game.combat ?? null;
    const sourceCombatant = combat?.combatants.find(
        (combatant) =>
            combatant.tokenId === sourceToken.id &&
            combatant.sceneId === sourceToken.parent?.id
    );
    if (
        !combat ||
        !(combat.started ?? Number(combat.round) > 0) ||
        !sourceCombatant ||
        combat.combatant?.id !== sourceCombatant.id
    ) {
        throw new Error(
            localizeModule(
                "sharedStratagem.error.notTurn",
                {},
                language
            )
        );
    }
    const allies = getSharedStratagemPartyAllies(sourceActor);
    if (allies.length === 0) {
        throw new Error(
            localizeModule(
                "sharedStratagem.error.noAlly",
                {},
                language
            )
        );
    }
    if (activeSharedStratagemDialogs.has(message.id)) return;

    activeSharedStratagemDialogs.add(message.id);
    let selectedAllyActorUuid = null;
    try {
        selectedAllyActorUuid = await chooseSharedStratagemAlly(
            allies,
            language
        );
    } finally {
        activeSharedStratagemDialogs.delete(message.id);
    }
    if (!selectedAllyActorUuid) return;

    await requestSharedStratagemApplication({
        requestId: foundry.utils.randomID(),
        requestedAt: Date.now(),
        activationId: foundry.utils.randomID(),
        messageId: message.id,
        language,
        sourceActorUuid,
        sourceTokenUuid,
        sourceCombatantId: sourceCombatant.id,
        selectedAllyActorUuid,
        targetActorUuid,
        targetTokenUuid,
        combatId: combat.id,
        round: Number(combat.round),
        turn: Number(combat.turn),
    });
}

async function detectDeviseAStratagemStrike(message) {
    const context = message?.flags?.pf2e?.context;
    const options = Array.isArray(context?.options)
        ? context.options
        : [];
    const domains = Array.isArray(context?.domains)
        ? context.domains
        : [];
    const substitutions = Array.isArray(context?.substitutions)
        ? context.substitutions
        : [];
    const outcome = normalizeDegreeOfSuccess(context?.outcome);
    const sourceActorUuid = context?.origin?.actor ?? null;
    const sourceTokenUuid = context?.origin?.token ?? null;
    const targetActorUuid = context?.target?.actor ?? null;
    const targetTokenUuid = context?.target?.token ?? null;

    if (
        !message?.isRoll ||
        context?.type !== "attack-roll" ||
        context?.action !== "strike" ||
        !domains.includes("strike-attack-roll") ||
        !["success", "criticalSuccess"].includes(outcome) ||
        !sourceActorUuid ||
        !sourceTokenUuid ||
        !targetActorUuid ||
        !targetTokenUuid ||
        !options.includes(DEVISE_A_STRATAGEM_TARGET_OPTION)
    ) {
        return null;
    }

    const [sourceToken, targetToken] = await Promise.all([
        resolveTokenUuid(sourceTokenUuid),
        resolveTokenUuid(targetTokenUuid),
    ]);
    const sourceActor = sourceToken?.actor ?? null;
    const targetActor = targetToken?.actor ?? null;
    if (
        !sourceActor?.isOfType?.("character") ||
        !targetActor ||
        sourceActor.uuid !== sourceActorUuid ||
        targetActor.uuid !== targetActorUuid ||
        sourceToken.parent?.id !== targetToken.parent?.id ||
        context?.actor !== sourceActor.id ||
        context?.token !== sourceToken.id ||
        (message.speaker?.actor &&
            message.speaker.actor !== sourceActor.id) ||
        (message.speaker?.token &&
            message.speaker.token !== sourceToken.id)
    ) {
        return null;
    }

    const identifier = String(context?.identifier ?? "");
    const strikeItemId = identifier.split(".", 1)[0];
    const preparedStrike = Array.from(
        sourceActor.system?.actions ?? []
    )
        .flatMap((strike) => [strike, ...(strike.altUsages ?? [])])
        .find(
            (strike) =>
                strike?.type === "strike" &&
                strike.item?.id === strikeItemId
        );
    const strikeItem = preparedStrike?.item ?? null;
    const rollOrigin = message.flags?.pf2e?.origin ?? null;
    if (
        !strikeItem ||
        !["weapon", "melee"].includes(strikeItem.type) ||
        !identifier.startsWith(`${strikeItem.id}.`) ||
        !options.includes(`item:id:${strikeItem.id}`) ||
        !options.includes(`item:type:${strikeItem.type}`) ||
        rollOrigin?.actor !== sourceActorUuid ||
        rollOrigin?.uuid !== strikeItem.uuid ||
        rollOrigin?.type !== strikeItem.type ||
        !findActorItemBySlug(
            sourceActor,
            DEVISE_A_STRATAGEM_SUBSTITUTION_SLUG
        )
    ) {
        return null;
    }

    const hasEligibleAttack =
        options.includes("item:trait:agile") ||
        options.includes("item:trait:finesse") ||
        (options.includes("item:ranged") &&
            !options.includes("item:thrown-melee")) ||
        options.includes("item:base:sap");
    if (!hasEligibleAttack) return null;

    const usedLegacySubstitution = substitutions.some(
        (substitution) =>
            substitution?.selected === true &&
            String(substitution.slug ?? "") ===
                DEVISE_A_STRATAGEM_SUBSTITUTION_SLUG
    );
    const modifiers = Array.isArray(message.flags?.pf2e?.modifiers)
        ? message.flags.pf2e.modifiers
        : [];
    const usedIntelligenceModifier = modifiers.some((modifier) => {
        if (
            modifier?.slug !== "int" ||
            modifier?.type !== "ability" ||
            modifier?.ability !== "int" ||
            modifier?.enabled !== true ||
            modifier?.ignored === true ||
            !Array.isArray(modifier.domains) ||
            !modifier.domains.includes("strike-attack-roll")
        ) {
            return false;
        }

        const sourceItem = sourceActor.items?.find(
            (item) => item.uuid === modifier.source
        );
        const sourceSlug = getItemSlug(sourceItem);
        return (
            sourceSlug === DEVISE_A_STRATAGEM_SUBSTITUTION_SLUG &&
            sourceItem.type === "action"
        );
    });
    if (!usedLegacySubstitution && !usedIntelligenceModifier) {
        return null;
    }

    return {
        context,
        sourceActor,
        sourceToken,
        strikeItem,
        targetActor,
        targetToken,
    };
}

function handleStrategicAssessmentAttackMessage(
    message,
    _options,
    userId
) {
    const context = message?.flags?.pf2e?.context;
    if (context?.type !== "attack-roll") return;
    if (userId !== game.user.id) return;
    if (message.author?.id && message.author.id !== game.user.id) return;
    if (!game.settings.get(MODULE_ID, "strategicAssessmentEnabled")) return;
    if (
        processingStrategicAssessmentAttackMessages.has(message.id) ||
        processedStrategicAssessmentAttackMessages.has(message.id)
    ) {
        return;
    }

    processingStrategicAssessmentAttackMessages.add(message.id);
    window.setTimeout(async () => {
        try {
            await processStrategicAssessmentTrigger(message);
            processedStrategicAssessmentAttackMessages.set(
                message.id,
                Date.now()
            );
            cleanupStrategicAssessmentCaches();
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Strategic Assessment processing failed.`,
                error
            );
            processedStrategicAssessmentAttackMessages.set(
                message.id,
                Date.now()
            );
            cleanupStrategicAssessmentCaches();
            ui.notifications.error(
                error?.message ||
                    localizeModule(
                        "strategicAssessment.error.failed",
                        {},
                        getMessageModuleLanguage(message)
                    )
            );
        } finally {
            processingStrategicAssessmentAttackMessages.delete(message.id);
        }
    }, 0);
}

async function processStrategicAssessmentTrigger(message) {
    const strike = await detectDeviseAStratagemStrike(message);
    if (!strike) return;

    const { context, sourceActor, sourceToken } = strike;

    const language = getMessageModuleLanguage(message);
    const sourceActorUuid = context?.origin?.actor ?? null;
    const sourceTokenUuid = context?.origin?.token ?? null;
    const targetActorUuid = context?.target?.actor ?? null;
    const targetTokenUuid = context?.target?.token ?? null;
    if (
        !message.isRoll ||
        !sourceActorUuid ||
        !sourceTokenUuid ||
        !targetActorUuid ||
        !targetTokenUuid
    ) {
        throw new Error(
            localizeModule(
                "strategicAssessment.error.targetMissing",
                {},
                language
            )
        );
    }

    if (
        !sourceActor ||
        sourceActor.uuid !== sourceActorUuid ||
        !sourceActor.isOfType?.("character")
    ) {
        return;
    }
    if (
        !sourceActor.testUserPermission(
            game.user,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        )
    ) {
        return;
    }
    if (
        !findActorItemBySlug(
            sourceActor,
            STRATEGIC_ASSESSMENT_FEAT_SLUG,
            ["feat"]
        )
    ) {
        return;
    }

    const combat = game.combat ?? game.combats?.active ?? null;
    if (!combat || !(combat.started ?? Number(combat.round) > 0)) {
        return;
    }

    const payload = {
        requestId: foundry.utils.randomID(),
        requestedAt: Date.now(),
        messageId: message.id,
        language,
        sourceActorUuid,
        sourceTokenUuid,
        targetActorUuid,
        targetTokenUuid,
        combatId: combat.id,
    };
    const result = await executeAuthorityAsGM(
        "openStrategicAssessment",
        payload
    );

    if (!result?.ok && !result?.silent) {
        throw new Error(
            result?.message ??
                localizeModule(
                    "strategicAssessment.error.failed",
                    {},
                    language
                )
        );
    }
}

async function openStrategicAssessmentForGm({
    requestingUserId,
    requestId,
    requestedAt,
    messageId,
    language,
    sourceActorUuid,
    sourceTokenUuid,
    targetActorUuid,
    targetTokenUuid,
    combatId,
}) {
    language = normalizeModuleLanguage(language);
    if (!game.settings.get(MODULE_ID, "strategicAssessmentEnabled")) {
        return { ok: true, disabled: true, silent: true };
    }
    cleanupStrategicAssessmentCaches();

    if (
        !requestingUserId ||
        !requestId ||
        !messageId ||
        !sourceActorUuid ||
        !sourceTokenUuid ||
        !targetActorUuid ||
        !targetTokenUuid ||
        !combatId
    ) {
        return strategicAssessmentFailure("targetMissing", language);
    }
    if (processedStrategicAssessmentSocketRequests.has(requestId)) {
        return processedStrategicAssessmentSocketRequests.get(requestId);
    }
    if (
        !requestedAt ||
        Date.now() - Number(requestedAt) >
            STRATEGIC_ASSESSMENT_SOCKET_TTL_MS
    ) {
        return strategicAssessmentFailure("stale", language);
    }
    if (processedStrategicAssessmentStrikeMessages.has(messageId)) {
        return { ok: true, duplicate: true, processedAt: Date.now() };
    }

    const applicationKey = `${sourceActorUuid}:${targetTokenUuid}`;
    if (pendingStrategicAssessmentApplications.has(applicationKey)) {
        return { ok: true, pending: true, processedAt: Date.now() };
    }
    pendingStrategicAssessmentApplications.add(applicationKey);

    try {
        const requestingUser = game.users.get(requestingUserId);
        const sourceToken = await resolveTokenUuid(sourceTokenUuid);
        const targetToken = await resolveTokenUuid(targetTokenUuid);
        const sourceActor = sourceToken?.actor ?? null;
        const targetActor = targetToken?.actor ?? null;
        const rollMessage = game.messages.get(messageId);
        const context = rollMessage?.flags?.pf2e?.context;
        const detectedStrike = await detectDeviseAStratagemStrike(
            rollMessage
        );
        const combat =
            game.combat?.id === combatId
                ? game.combat
                : game.combats?.active?.id === combatId
                  ? game.combats.active
                  : null;

        if (
            !requestingUser ||
            !sourceActor ||
            !targetActor ||
            sourceActor.uuid !== sourceActorUuid ||
            targetActor.uuid !== targetActorUuid
        ) {
            return strategicAssessmentFailure(
                "targetMissing",
                language
            );
        }
        if (
            !sourceActor.isOfType?.("character") ||
            !sourceActor.testUserPermission(
                requestingUser,
                CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
            )
        ) {
            return strategicAssessmentFailure(
                "noPermission",
                language
            );
        }
        if (
            !findActorItemBySlug(
                sourceActor,
                STRATEGIC_ASSESSMENT_FEAT_SLUG,
                ["feat"]
            )
        ) {
            return strategicAssessmentFailure(
                "featMissing",
                language
            );
        }
        if (
            !rollMessage?.isRoll ||
            rollMessage.author?.id !== requestingUserId ||
            context?.type !== "attack-roll" ||
            context?.origin?.actor !== sourceActorUuid ||
            context?.origin?.token !== sourceTokenUuid ||
            context?.target?.actor !== targetActorUuid ||
            context?.target?.token !== targetTokenUuid ||
            detectedStrike?.sourceActor?.uuid !== sourceActorUuid ||
            detectedStrike?.sourceToken?.uuid !== sourceTokenUuid ||
            detectedStrike?.targetActor?.uuid !== targetActorUuid ||
            detectedStrike?.targetToken?.uuid !== targetTokenUuid
        ) {
            return strategicAssessmentFailure(
                "invalidRoll",
                language
            );
        }
        if (
            !combat ||
            !(combat.started ?? Number(combat.round) > 0)
        ) {
            return strategicAssessmentFailure(
                "encounterRequired",
                language
            );
        }
        if (!targetActor.canUserModify(game.user, "update")) {
            return strategicAssessmentFailure(
                "targetPermission",
                language
            );
        }

        if (
            hasStrategicAssessmentImmunity(
                targetActor,
                sourceActorUuid,
                targetTokenUuid
            )
        ) {
            const result = {
                ok: true,
                immune: true,
                processedAt: Date.now(),
            };
            rememberStrategicAssessmentResult(
                requestId,
                messageId,
                result
            );
            return result;
        }

        processedStrategicAssessmentStrikeMessages.set(
            messageId,
            Date.now()
        );
        const categories = getStrategicAssessmentCategories(
            targetActor,
            language
        );
        const targetName = String(targetToken.name ?? "").trim();
        if (!targetName) {
            return strategicAssessmentFailure(
                "targetMissing",
                language
            );
        }

        let dialogShown = false;
        try {
            dialogShown = await showStrategicAssessmentDialog({
                categories,
                targetName,
                sourceActor,
                sourceToken,
                language,
            });
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Strategic Assessment dialog could not be shown.`,
                error
            );
            ui.notifications.error(
                localizeModule(
                    "strategicAssessment.error.dialogFailed",
                    {},
                    language
                )
            );
        }
        if (!dialogShown) {
            const result = strategicAssessmentFailure(
                "dialogFailed",
                language
            );
            rememberStrategicAssessmentResult(
                requestId,
                messageId,
                result
            );
            return result;
        }

        try {
            await createStrategicAssessmentImmunity({
                sourceActorUuid,
                sourceTokenUuid,
                targetActor,
                targetTokenUuid,
                language,
            });
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Strategic Assessment immunity creation failed.`,
                {
                    error,
                    sourceActorUuid,
                    sourceTokenUuid,
                    targetActorUuid,
                    targetTokenUuid,
                    messageId,
                }
            );
            ui.notifications.error(
                localizeModule(
                    "strategicAssessment.error.immunityCreateFailed",
                    {},
                    language
                )
            );
        }

        const result = {
            ok: true,
            dialogShown: true,
            processedAt: Date.now(),
        };
        rememberStrategicAssessmentResult(
            requestId,
            messageId,
            result
        );
        return result;
    } finally {
        pendingStrategicAssessmentApplications.delete(applicationKey);
    }
}

function strategicAssessmentFailure(key, language) {
    return {
        ok: false,
        message: localizeModule(
            `strategicAssessment.error.${key}`,
            {},
            language
        ),
    };
}

function rememberStrategicAssessmentResult(
    requestId,
    messageId,
    result
) {
    const processedAt = Number(result?.processedAt) || Date.now();
    processedStrategicAssessmentSocketRequests.set(requestId, {
        ...result,
        processedAt,
    });
    processedStrategicAssessmentStrikeMessages.set(
        messageId,
        processedAt
    );
    cleanupStrategicAssessmentCaches();
}

function hasStrategicAssessmentImmunity(
    targetActor,
    sourceActorUuid,
    targetTokenUuid
) {
    return targetActor.items.some((item) => {
        const immunity =
            item.getFlag?.(
                MODULE_ID,
                "strategicAssessmentImmunity"
            ) ??
            item.flags?.[MODULE_ID]?.strategicAssessmentImmunity ??
            null;
        return (
            item.type === "effect" &&
            immunity?.sourceActorUuid === sourceActorUuid &&
            immunity?.targetTokenUuid === targetTokenUuid
        );
    });
}

async function createStrategicAssessmentImmunity({
    sourceActorUuid,
    sourceTokenUuid,
    targetActor,
    targetTokenUuid,
    language,
}) {
    if (
        hasStrategicAssessmentImmunity(
            targetActor,
            sourceActorUuid,
            targetTokenUuid
        )
    ) {
        return null;
    }

    const source = {
        name: localizeModule(
            "strategicAssessment.effect.name",
            {},
            language
        ),
        type: "effect",
        img: STRATEGIC_ASSESSMENT_ICON,
        system: {
            description: { value: "", gm: "" },
            rules: [],
            slug: STRATEGIC_ASSESSMENT_IMMUNITY_SLUG,
            level: { value: 1 },
            traits: {
                value: [],
                otherTags: [],
            },
            duration: {
                value: -1,
                unit: "unlimited",
                expiry: null,
                sustained: false,
            },
            tokenIcon: { show: false },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                strategicAssessmentImmunity: {
                    sourceActorUuid,
                    sourceTokenUuid,
                    targetTokenUuid,
                    createdAt: Date.now(),
                },
            },
        },
    };

    const [created] = await targetActor.createEmbeddedDocuments(
        "Item",
        [source]
    );
    if (!created) {
        throw new Error(
            localizeModule(
                "strategicAssessment.error.immunityCreateFailed",
                {},
                language
            )
        );
    }
    return created;
}

function getStrategicAssessmentCategories(actor, language) {
    return [
        getStrategicAssessmentHighestIwrCategory(
            actor,
            "weaknesses",
            "highestWeakness",
            language
        ),
        getStrategicAssessmentHighestIwrCategory(
            actor,
            "resistances",
            "highestResistance",
            language
        ),
        getStrategicAssessmentLowestSaveCategory(actor, language),
        getStrategicAssessmentImmunityCategory(actor, language),
    ];
}

function getStrategicAssessmentHighestIwrCategory(
    actor,
    attribute,
    key,
    language
) {
    const entries = getPreparedStrategicAssessmentEntries(
        actor.system?.attributes?.[attribute]
    )
        .filter(isApplicableStrategicAssessmentEntry)
        .map((entry) => {
            const value = Number(entry?.value);
            const label = getStrategicAssessmentIwrLabel(
                entry,
                attribute
            );
            return Number.isFinite(value) && value > 0 && label
                ? {
                      label,
                      value,
                      signed: false,
                  }
                : null;
        })
        .filter(Boolean);
    const maximum =
        entries.length > 0
            ? Math.max(...entries.map((entry) => entry.value))
            : Number.NaN;
    const candidates = deduplicateStrategicAssessmentCandidates(
        entries.filter((entry) => entry.value === maximum)
    );

    return createStrategicAssessmentCategory(
        key,
        candidates,
        language
    );
}

function getStrategicAssessmentLowestSaveCategory(actor, language) {
    const candidates = ["fortitude", "reflex", "will"]
        .map((key) => {
            const save = actor.saves?.[key] ?? null;
            const modifier = Number(save?.mod);
            if (
                !save ||
                !Number.isFinite(modifier) ||
                !isApplicableStrategicAssessmentEntry(save)
            ) {
                return null;
            }
            const label = localizeModule(
                `strategicAssessment.save.${key}`,
                {},
                language
            );
            return {
                label,
                value: modifier,
                signed: true,
            };
        })
        .filter(Boolean);
    const minimum =
        candidates.length > 0
            ? Math.min(
                  ...candidates.map((candidate) => candidate.value)
              )
            : Number.NaN;

    return createStrategicAssessmentCategory(
        "lowestSavingThrow",
        candidates.filter(
            (candidate) => candidate.value === minimum
        ),
        language
    );
}

function getStrategicAssessmentImmunityCategory(actor, language) {
    const candidates = getPreparedStrategicAssessmentEntries(
        actor.system?.attributes?.immunities
    )
        .filter(isApplicableStrategicAssessmentEntry)
        .map((entry) => {
            const label = getStrategicAssessmentIwrLabel(
                entry,
                "immunities"
            );
            return label ? { label } : null;
        })
        .filter(Boolean);

    return createStrategicAssessmentCategory(
        "oneImmunity",
        deduplicateStrategicAssessmentCandidates(candidates),
        language
    );
}

function getPreparedStrategicAssessmentEntries(raw) {
    if (Array.isArray(raw)) return raw;
    if (raw instanceof Map || raw instanceof Set) {
        return Array.from(raw.values());
    }
    if (raw && typeof raw[Symbol.iterator] === "function") {
        return Array.from(raw);
    }
    return raw && typeof raw === "object"
        ? Object.values(raw)
        : [];
}

function isApplicableStrategicAssessmentEntry(entry) {
    return Boolean(
        entry &&
            typeof entry === "object" &&
            entry.active !== false &&
            entry.enabled !== false &&
            entry.ignored !== true &&
            entry.suppressed !== true
    );
}

function getStrategicAssessmentIwrLabel(entry, attribute) {
    const direct = String(
        entry?.typeLabel ?? entry?.customLabel ?? ""
    ).trim();
    if (direct) return direct;

    const type = String(entry?.type ?? "").trim();
    if (!type) return "";
    const dictionaries = {
        weaknesses: CONFIG.PF2E?.weaknessTypes,
        resistances: CONFIG.PF2E?.resistanceTypes,
        immunities: CONFIG.PF2E?.immunityTypes,
    };
    const localizationKey = dictionaries[attribute]?.[type];
    if (typeof localizationKey === "string") {
        return game.i18n.localize(localizationKey);
    }
    return type
        .replaceAll("-", " ")
        .replace(/\b\p{L}/gu, (letter) =>
            letter.toLocaleUpperCase()
        );
}

function deduplicateStrategicAssessmentCandidates(candidates) {
    return Array.from(
        new Map(
            candidates.map((candidate) => [
                `${candidate.label}:${candidate.value ?? ""}`,
                candidate,
            ])
        ).values()
    );
}

function createStrategicAssessmentCategory(
    key,
    candidates,
    language
) {
    return {
        key,
        label: localizeModule(
            `strategicAssessment.category.${key}`,
            {},
            language
        ),
        candidates,
        available: candidates.length > 0,
    };
}

function formatSignedModifier(value) {
    const number = Number(value);
    return number >= 0 ? `+${number}` : String(number);
}

function formatStrategicAssessmentCandidate(candidate) {
    return candidate.value === undefined
        ? candidate.label
        : `${candidate.label} ${
              candidate.signed
                  ? formatSignedModifier(candidate.value)
                  : candidate.value
          }`;
}

function showStrategicAssessmentDialog({
    categories,
    targetName,
    sourceActor,
    sourceToken,
    language,
}) {
    const DialogClass =
        foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) {
        throw new Error(
            localizeModule("common.dialogUnavailable", {}, language)
        );
    }

    const noData = localizeModule(
        "strategicAssessment.noApplicableData",
        {},
        language
    );
    const rows = categories
        .map((category) => {
            const details = category.available
                ? category.candidates
                      .map(formatStrategicAssessmentCandidate)
                      .join(", ")
                : noData;
            return (
                `<label class="strategic-assessment-row${
                    category.available
                        ? ""
                        : " strategic-assessment-row-disabled"
                }">` +
                `<input type="checkbox" name="strategic-assessment-category" ` +
                `value="${escapeHtml(category.key)}"${
                    category.available ? "" : " disabled"
                }>` +
                `<span><strong>${escapeHtml(
                    category.label
                )}</strong><small>${escapeHtml(details)}</small></span>` +
                `</label>`
            );
        })
        .join("");
    const content =
        `<div class="olegs-qol strategic-assessment-dialog">` +
        rows +
        `</div>`;
    let finalized = false;
    let rendered = false;
    let resolveRendered;
    const renderedPromise = new Promise((resolve) => {
        resolveRendered = resolve;
    });

    const finalize = async (mode, html = null) => {
        if (finalized) return;
        finalized = true;
        if (mode !== "random") return;

        const root = getApplicationElement(html);
        const selectedKeys = Array.from(
            root?.querySelectorAll?.(
                'input[name="strategic-assessment-category"]:checked'
            ) ?? []
        ).map((input) => input.value);
        const selectedCategories = categories.filter(
            (category) =>
                category.available &&
                selectedKeys.includes(category.key)
        );
        if (selectedCategories.length === 0) return;

        const category =
            selectedCategories[
                Math.floor(Math.random() * selectedCategories.length)
            ];
        const candidate =
            category.candidates[
                Math.floor(Math.random() * category.candidates.length)
            ];
        if (!candidate) return;

        try {
            await postStrategicAssessmentChat({
                sourceActor,
                sourceToken,
                categoryKey: category.key,
                category: category.label,
                result: candidate.label,
                language,
            });
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Strategic Assessment ChatMessage creation failed.`,
                {
                    error,
                    sourceActorUuid: sourceActor?.uuid,
                    sourceTokenUuid: sourceToken?.uuid,
                    category: category.key,
                }
            );
            ui.notifications.error(
                localizeModule(
                    "strategicAssessment.error.chatCreateFailed",
                    {},
                    language
                )
            );
        }
    };

    const dialog = new DialogClass({
        title: localizeModule(
            "strategicAssessment.dialog.title",
            { target: targetName },
            language
        ),
        content,
        buttons: {
            random: {
                icon: '<i class="fa-solid fa-dice"></i>',
                label: localizeModule(
                    "strategicAssessment.dialog.random",
                    {},
                    language
                ),
                disabled: true,
                callback: (html) => finalize("random", html),
            },
            manual: {
                icon: '<i class="fa-solid fa-user-pen"></i>',
                label: localizeModule(
                    "strategicAssessment.dialog.manual",
                    {},
                    language
                ),
                callback: () => finalize("manual"),
            },
            cancel: {
                icon: '<i class="fa-solid fa-xmark"></i>',
                label: localizeModule(
                    "strategicAssessment.dialog.cancel",
                    {},
                    language
                ),
                callback: () => finalize("cancel"),
            },
        },
        default: "cancel",
        render: (html) => {
            const root = getApplicationElement(html);
            const dialogRoot = getApplicationElement(dialog.element);
            const windowElement =
                root?.closest?.(".window-app") ??
                root?.closest?.(".app") ??
                dialogRoot?.closest?.(".window-app") ??
                dialogRoot;
            const randomButton =
                windowElement?.querySelector?.(
                    'button[data-button="random"]'
                ) ?? null;
            const checkboxes = Array.from(
                root?.querySelectorAll?.(
                    'input[name="strategic-assessment-category"]'
                ) ?? []
            );
            const updateRandomButton = () => {
                if (randomButton) {
                    randomButton.disabled = !checkboxes.some(
                        (checkbox) =>
                            !checkbox.disabled && checkbox.checked
                    );
                }
            };
            for (const checkbox of checkboxes) {
                checkbox.addEventListener(
                    "change",
                    updateRandomButton
                );
            }
            updateRandomButton();
            rendered = true;
            resolveRendered(true);
        },
        close: () => {
            void finalize("cancel");
            if (!rendered) resolveRendered(false);
        },
    });

    try {
        dialog.render(true);
    } catch (error) {
        resolveRendered(false);
        throw error;
    }
    return renderedPromise;
}

async function postStrategicAssessmentChat({
    sourceActor,
    sourceToken,
    categoryKey,
    category,
    result,
    language,
}) {
    const content = await localizeChatForFoundryLanguage(
        "strategicAssessment.chat",
        {
            category: escapeHtml(
                categoryKey
                    ? await localizeChatForFoundryLanguage(
                          `strategicAssessment.category.${categoryKey}`,
                          {},
                          language
                      )
                    : category
            ),
            result: escapeHtml(result),
        },
        language
    );
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({
            actor: sourceActor,
            token: sourceToken,
        }),
        content,
        whisper: [],
        blind: false,
        flags: {
            [MODULE_ID]: {
                language,
                strategicAssessment: {
                    feature: STRATEGIC_ASSESSMENT_FEATURE_ID,
                },
            },
        },
    });
}

function cleanupStrategicAssessmentCaches(now = Date.now()) {
    for (const [
        messageId,
        _processedAt,
    ] of processedStrategicAssessmentAttackMessages) {
        if (!game.messages?.has(messageId)) {
            processedStrategicAssessmentAttackMessages.delete(
                messageId
            );
        }
    }
    for (const [
        messageId,
        _processedAt,
    ] of processedStrategicAssessmentStrikeMessages) {
        if (!game.messages?.has(messageId)) {
            processedStrategicAssessmentStrikeMessages.delete(
                messageId
            );
        }
    }
    for (const [
        requestId,
        result,
    ] of processedStrategicAssessmentSocketRequests) {
        if (
            now - Number(result?.processedAt) >
            STRATEGIC_ASSESSMENT_MESSAGE_TTL_MS
        ) {
            processedStrategicAssessmentSocketRequests.delete(
                requestId
            );
        }
    }
}

async function handleCheckResultMessage(message, _options, eventUserId) {
    if (!game.user?.isGM || game.users.activeGM !== game.user) return;
    if (!message?.id || !message.isRoll || !message.isCheckRoll) return;
    if (!rememberProcessedCheckResultMessage(message.id)) return;

    const naturalResult = getAppliedCheckD20Result(message);
    if (naturalResult === null) return;

    const userId =
        message.author?.id ??
        (game.users.get(eventUserId)?.id ?? null);
    if (!userId) return;

    const previous = checkResultStreaksByUser.get(userId) ?? {
        length: 0,
        lastMessageId: null,
    };
    if (previous.lastMessageId === message.id) return;

    if (naturalResult !== 1) {
        checkResultStreaksByUser.set(userId, {
            length: 0,
            lastMessageId: message.id,
        });
        return;
    }

    const length = previous.length + 1;
    if (length < CHECK_RESULT_STREAK_TARGET) {
        checkResultStreaksByUser.set(userId, {
            length,
            lastMessageId: message.id,
        });
        return;
    }

    checkResultStreaksByUser.set(userId, {
        length: 0,
        lastMessageId: message.id,
    });
    try {
        await ChatMessage.create({
            content: await localizeChatForFoundryLanguage(
                "checkResult.publicText",
                {},
                getMessageFoundryLanguage(message)
            ),
            whisper: [],
            blind: false,
        });
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Check result message could not be created.`,
            {
                error,
                sourceMessageId: message.id,
                userId,
            }
        );
    }
}

function getAppliedCheckD20Result(message) {
    const roll = message?.rolls?.[0] ?? null;
    if (!message?.isCheckRoll || !roll) return null;

    const dice = Array.from(roll.dice ?? []);
    if (dice.length !== 1 || Number(dice[0]?.faces) !== 20) return null;

    const appliedResults = Array.from(dice[0].results ?? []).filter(
        (result) => result?.active === true && result?.discarded !== true
    );
    if (appliedResults.length !== 1) return null;

    const naturalResult = Number(appliedResults[0].result);
    return Number.isInteger(naturalResult) &&
        naturalResult >= 1 &&
        naturalResult <= 20
        ? naturalResult
        : null;
}

function rememberProcessedCheckResultMessage(messageId) {
    if (processedCheckResultMessages.has(messageId)) return false;

    processedCheckResultMessages.add(messageId);
    while (
        processedCheckResultMessages.size > CHECK_RESULT_MESSAGE_LIMIT
    ) {
        const oldestMessageId =
            processedCheckResultMessages.values().next().value;
        if (!oldestMessageId) break;
        processedCheckResultMessages.delete(oldestMessageId);
    }
    return true;
}

function getSharedStratagemPartyAllies(sourceActor) {
    const parties = Array.from(sourceActor?.parties ?? []).filter(
        (party) => party?.isOfType?.("party")
    );
    const allies = new Map();

    for (const party of parties) {
        for (const member of party.members ?? []) {
            if (
                member?.uuid !== sourceActor.uuid &&
                member?.isOfType?.("character")
            ) {
                allies.set(member.uuid, member);
            }
        }
    }

    return Array.from(allies.values()).sort((left, right) =>
        left.name.localeCompare(right.name, game.i18n.lang)
    );
}

function isSharedStratagemPartyAlly(sourceActor, selectedActor) {
    if (
        !sourceActor ||
        !selectedActor?.isOfType?.("character") ||
        sourceActor.uuid === selectedActor.uuid
    ) {
        return false;
    }

    return Array.from(sourceActor.parties ?? []).some(
        (party) =>
            party?.isOfType?.("party") &&
            Array.from(party.members ?? []).some(
                (member) => member.uuid === selectedActor.uuid
            )
    );
}

function chooseSharedStratagemAlly(allies, language) {
    const DialogClass =
        foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) {
        throw new Error(
            localizeModule("common.dialogUnavailable", {}, language)
        );
    }

    const options = allies
        .map(
            (actor, index) =>
                `<option value="${escapeHtml(actor.uuid)}"${
                    index === 0 ? " selected" : ""
                }>${escapeHtml(actor.name)}</option>`
        )
        .join("");
    const content =
        `<div class="olegs-qol shared-stratagem-dialog">` +
        `<div class="form-group shared-stratagem-ally-row"><label>${
            escapeHtml(
                localizeModule(
                    "sharedStratagem.dialog.ally",
                    {},
                    language
                )
            )
        }</label><select name="shared-stratagem-ally">${options}</select>` +
        `</div></div>`;

    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        new DialogClass({
            title: localizeModule(
                "sharedStratagem.dialog.title",
                {},
                language
            ),
            content,
            buttons: {
                confirm: {
                    icon: '<i class="fa-solid fa-check"></i>',
                    label: localizeModule(
                        "sharedStratagem.dialog.confirm",
                        {},
                        language
                    ),
                    callback: (html) => {
                        const root = getApplicationElement(html);
                        const value = root
                            ?.querySelector?.(
                                '[name="shared-stratagem-ally"]'
                            )
                            ?.value;
                        finish(
                            allies.some(
                                (actor) => actor.uuid === value
                            )
                                ? value
                                : null
                        );
                    },
                },
                cancel: {
                    icon: '<i class="fa-solid fa-xmark"></i>',
                    label: localizeModule(
                        "common.cancel",
                        {},
                        language
                    ),
                    callback: () => finish(null),
                },
            },
            default: "confirm",
            close: () => finish(null),
        }).render(true);
    });
}

async function requestSharedStratagemApplication(payload) {
    const targetActor = await fromUuid(payload.targetActorUuid);
    if (targetActor?.documentName !== "Actor") {
        throw new Error(
            localizeModule(
                "sharedStratagem.error.documentsMissing",
                {},
                payload.language
            )
        );
    }
    const requestPayload = {
        ...payload,
        language: normalizeModuleLanguage(payload.language),
    };
    const result = await executeAuthorityAsGM(
        "applySharedStratagem",
        requestPayload
    );
    if (!result?.ok) {
        throw new Error(
            result?.message ??
            localizeModule(
                "sharedStratagem.error.failed",
                {},
                payload.language
            )
        );
    }
}

async function applySharedStratagemEffect({
    requestingUserId,
    requestId,
    requestedAt,
    activationId,
    messageId,
    language,
    sourceActorUuid,
    sourceTokenUuid,
    sourceCombatantId,
    selectedAllyActorUuid,
    targetActorUuid,
    targetTokenUuid,
    combatId,
    round,
    turn,
}) {
    language = normalizeModuleLanguage(language);
    if (
        !activationId ||
        !messageId ||
        !sourceActorUuid ||
        !sourceTokenUuid ||
        !sourceCombatantId ||
        !selectedAllyActorUuid ||
        !targetActorUuid ||
        !targetTokenUuid ||
        !combatId
    ) {
        return sharedStratagemFailure(
            "documentsMissing",
            language
        );
    }
    if (
        processedSharedStratagemApplications.has(activationId)
    ) {
        return processedSharedStratagemApplications.get(activationId);
    }
    if (
        requestId &&
        processedSharedStratagemSocketRequests.has(requestId)
    ) {
        return processedSharedStratagemSocketRequests.get(requestId);
    }
    if (
        !requestedAt ||
        Date.now() - Number(requestedAt) >
            SHARED_STRATAGEM_SOCKET_TTL_MS
    ) {
        return sharedStratagemFailure("stale", language);
    }

    const applicationKey = `${targetActorUuid}:${sourceActorUuid}`;
    if (processingSharedStratagemApplications.has(applicationKey)) {
        return sharedStratagemFailure("busy", language);
    }
    processingSharedStratagemApplications.add(applicationKey);

    try {
        const requestingUser = game.users.get(requestingUserId);
        const sourceToken = await resolveTokenUuid(sourceTokenUuid);
        const targetToken = await resolveTokenUuid(targetTokenUuid);
        const sourceActor = sourceToken?.actor ?? null;
        const targetActor = targetToken?.actor ?? null;
        const selectedAlly = await fromUuid(selectedAllyActorUuid);
        const combat = game.combats.get(combatId);
        const sourceCombatant =
            combat?.combatants.get(sourceCombatantId);
        const rollMessage = game.messages.get(messageId);
        const context = rollMessage?.flags?.pf2e?.context;
        const detectedStrike = await detectDeviseAStratagemStrike(
            rollMessage
        );

        if (
            !requestingUser ||
            !sourceActor ||
            !targetActor ||
            selectedAlly?.documentName !== "Actor" ||
            sourceActor.uuid !== sourceActorUuid ||
            targetActor.uuid !== targetActorUuid
        ) {
            return sharedStratagemFailure(
                "documentsMissing",
                language
            );
        }
        if (
            !sourceActor.testUserPermission(
                requestingUser,
                CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
            )
        ) {
            return sharedStratagemFailure(
                "noPermission",
                language
            );
        }
        if (
            !findActorItemBySlug(
                sourceActor,
                SHARED_STRATAGEM_FEAT_SLUG,
                ["feat"]
            )
        ) {
            return sharedStratagemFailure("featMissing", language);
        }
        if (
            !rollMessage?.isRoll ||
            rollMessage.author?.id !== requestingUserId ||
            context?.type !== "attack-roll" ||
            context.origin?.actor !== sourceActorUuid ||
            context.origin?.token !== sourceTokenUuid ||
            context.target?.actor !== targetActorUuid ||
            context.target?.token !== targetTokenUuid ||
            detectedStrike?.sourceActor?.uuid !== sourceActorUuid ||
            detectedStrike?.sourceToken?.uuid !== sourceTokenUuid ||
            detectedStrike?.targetActor?.uuid !== targetActorUuid ||
            detectedStrike?.targetToken?.uuid !== targetTokenUuid
        ) {
            return sharedStratagemFailure("invalidRoll", language);
        }
        if (
            !combat ||
            !(combat.started ?? Number(combat.round) > 0) ||
            !sourceCombatant ||
            sourceCombatant.actor?.uuid !== sourceActor.uuid ||
            sourceCombatant.tokenId !== sourceToken.id ||
            sourceCombatant.sceneId !== sourceToken.parent?.id ||
            combat.combatant?.id !== sourceCombatant.id ||
            Number(combat.round) !== Number(round) ||
            Number(combat.turn) !== Number(turn)
        ) {
            return sharedStratagemFailure("notTurn", language);
        }
        if (
            !isSharedStratagemPartyAlly(
                sourceActor,
                selectedAlly
            )
        ) {
            return sharedStratagemFailure(
                "partyMismatch",
                language
            );
        }
        if (!targetActor.isOwner) {
            return sharedStratagemFailure(
                "noTargetPermission",
                language
            );
        }

        const allySignature = String(
            selectedAlly.signature ?? ""
        ).trim();
        if (!allySignature) {
            return sharedStratagemFailure(
                "signatureMissing",
                language
            );
        }

        const pack = game.packs.get(EFFECT_PACK_ID);
        const template = await pack?.getDocument(
            SHARED_STRATAGEM_EFFECT_ID
        );
        if (!template) {
            return sharedStratagemFailure(
                "effectMissing",
                language
            );
        }

        const existingIds = getSharedStratagemEffects(targetActor)
            .filter(
                (effect) =>
                    getSharedStratagemData(effect)?.sourceActorUuid ===
                    sourceActorUuid
            )
            .map((effect) => effect.id);
        if (existingIds.length > 0) {
            await targetActor.deleteEmbeddedDocuments(
                "Item",
                existingIds
            );
        }

        const effectSource = template.toObject();
        delete effectSource._id;
        effectSource.name = localizeModule(
            "sharedStratagem.effect.name",
            {},
            language
        );
        effectSource.system.description.value = localizeModule(
            "sharedStratagem.effect.description",
            {},
            language
        );
        effectSource.system.duration = {
            value: -1,
            unit: "unlimited",
            expiry: null,
            sustained: false,
        };
        effectSource.system.rules = effectSource.system.rules.map(
            (rule) =>
                ["FlatModifier", "RollOption"].includes(rule.key)
                    ? {
                          ...rule,
                          predicate: [
                              `origin:signature:${allySignature}`,
                          ],
                      }
                    : rule
        );
        effectSource.flags ??= {};
        effectSource.flags[MODULE_ID] = {
            sharedStratagem: {
                feature: SHARED_STRATAGEM_FEATURE_ID,
                sourceActorUuid,
                sourceTokenUuid,
                sourceCombatantId,
                selectedAllyActorUuid,
                targetActorUuid,
                targetTokenUuid,
                combatId,
                createdRound: Number(round),
                createdTurn: Number(turn),
                activationId,
                language,
                consumed: false,
                rollMessageId: messageId,
            },
        };
        effectSource._stats = {
            ...effectSource._stats,
            compendiumSource: SHARED_STRATAGEM_EFFECT_UUID,
        };

        const [created] = await targetActor.createEmbeddedDocuments(
            "Item",
            [effectSource]
        );
        if (!created) {
            return sharedStratagemFailure("failed", language);
        }

        registerSharedStratagemActivation(created);
        const result = {
            ok: true,
            activationId,
            effectUuid: created.uuid,
            processedAt: Date.now(),
        };
        if (requestId) {
            processedSharedStratagemSocketRequests.set(
                requestId,
                result
            );
        }
        processedSharedStratagemApplications.set(
            activationId,
            result
        );
        cleanupSharedStratagemCaches();
        log("Shared Stratagem effect applied.", {
            activationId,
            sourceActorUuid,
            selectedAllyActorUuid,
            targetActorUuid,
        });
        return result;
    } finally {
        processingSharedStratagemApplications.delete(applicationKey);
    }
}

function sharedStratagemFailure(key, language) {
    return {
        ok: false,
        message: localizeModule(
            `sharedStratagem.error.${key}`,
            {},
            language
        ),
    };
}

async function processSharedStratagemConsumption(message) {
    const context = message?.flags?.pf2e?.context;
    const attackerActorUuid = context?.origin?.actor ?? null;
    const targetActorUuid = context?.target?.actor ?? null;
    const targetTokenUuid = context?.target?.token ?? null;
    if (
        !message.isRoll ||
        !attackerActorUuid ||
        !targetActorUuid ||
        !targetTokenUuid
    ) {
        return;
    }

    const targetActor = await fromUuid(targetActorUuid);
    if (targetActor?.documentName !== "Actor") return;

    const activationIds = getSharedStratagemEffects(targetActor)
        .filter((effect) => {
            const data = getSharedStratagemData(effect);
            return (
                !data.consumed &&
                data.selectedAllyActorUuid === attackerActorUuid &&
                data.sourceActorUuid !== attackerActorUuid &&
                data.targetActorUuid === targetActorUuid &&
                data.targetTokenUuid === targetTokenUuid
            );
        })
        .map(
            (effect) =>
                getSharedStratagemData(effect)?.activationId
        )
        .filter(Boolean);
    if (activationIds.length === 0) return;

    const language = getMessageModuleLanguage(message);
    const payload = {
        requestId: foundry.utils.randomID(),
        requestedAt: Date.now(),
        messageId: message.id,
        attackerActorUuid,
        targetActorUuid,
        targetTokenUuid,
        activationIds,
        language,
    };
    const result = await executeAuthorityAsGM(
        "consumeSharedStratagem",
        payload
    );
    if (!result?.ok) {
        throw new Error(
            result?.message ??
            localizeModule(
                "sharedStratagem.error.consumptionFailed",
                {},
                language
            )
        );
    }
}

async function consumeSharedStratagemEffects({
    requestingUserId,
    requestId,
    requestedAt,
    messageId,
    attackerActorUuid,
    targetActorUuid,
    targetTokenUuid,
    activationIds,
    language,
}) {
    language = normalizeModuleLanguage(language);
    if (
        !messageId ||
        !attackerActorUuid ||
        !targetActorUuid ||
        !targetTokenUuid
    ) {
        return sharedStratagemFailure(
            "documentsMissing",
            language
        );
    }
    if (
        requestId &&
        processedSharedStratagemSocketRequests.has(requestId)
    ) {
        return processedSharedStratagemSocketRequests.get(requestId);
    }
    if (
        !requestedAt ||
        Date.now() - Number(requestedAt) >
            SHARED_STRATAGEM_SOCKET_TTL_MS
    ) {
        return sharedStratagemFailure("stale", language);
    }

    const message = game.messages.get(messageId);
    const context = message?.flags?.pf2e?.context;
    const requestingUser = game.users.get(requestingUserId);
    const attackerActor = await fromUuid(attackerActorUuid);
    if (
        !message?.isRoll ||
        !requestingUser ||
        attackerActor?.documentName !== "Actor" ||
        !attackerActor.testUserPermission(
            requestingUser,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        ) ||
        message.author?.id !== requestingUserId ||
        context?.type !== "attack-roll" ||
        context.origin?.actor !== attackerActorUuid ||
        context.target?.actor !== targetActorUuid ||
        context.target?.token !== targetTokenUuid
    ) {
        return sharedStratagemFailure("invalidRoll", language);
    }

    const targetActor = await fromUuid(targetActorUuid);
    if (targetActor?.documentName !== "Actor" || !targetActor.isOwner) {
        return sharedStratagemFailure(
            "noTargetPermission",
            language
        );
    }

    const requestedIds = new Set(activationIds ?? []);
    const effects = getSharedStratagemEffects(targetActor).filter(
        (effect) => {
            const data = getSharedStratagemData(effect);
            return (
                requestedIds.has(data.activationId) &&
                data.selectedAllyActorUuid === attackerActorUuid &&
                data.sourceActorUuid !== attackerActorUuid &&
                data.targetActorUuid === targetActorUuid &&
                data.targetTokenUuid === targetTokenUuid &&
                !data.consumed
            );
        }
    );
    const consumed = [];

    for (const effect of effects) {
        const data = getSharedStratagemData(effect);
        if (
            processingSharedStratagemActivations.has(
                data.activationId
            )
        ) {
            continue;
        }
        processingSharedStratagemActivations.add(data.activationId);
        try {
            await effect.update({
                [`flags.${MODULE_ID}.sharedStratagem.consumed`]: true,
                "system.rules": [],
            });
            await effect.delete();
            consumed.push(data.activationId);
        } finally {
            processingSharedStratagemActivations.delete(
                data.activationId
            );
        }
    }

    const result = {
        ok: true,
        consumed,
        processedAt: Date.now(),
    };
    if (requestId) {
        processedSharedStratagemSocketRequests.set(
            requestId,
            result
        );
    }
    cleanupSharedStratagemCaches();
    log("Shared Stratagem effects consumed.", {
        messageId,
        consumed,
    });
    return result;
}

function getSharedStratagemEffects(actor) {
    return Array.from(actor?.items ?? []).filter(
        (item) =>
            item.type === "effect" &&
            getSharedStratagemData(item)?.feature ===
                SHARED_STRATAGEM_FEATURE_ID
    );
}

function getSharedStratagemData(effect) {
    return (
        effect?.getFlag?.(MODULE_ID, "sharedStratagem") ??
        effect?.flags?.[MODULE_ID]?.sharedStratagem ??
        null
    );
}

function registerSharedStratagemActivation(effect) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;
    const data = getSharedStratagemData(effect);
    if (!data?.activationId || !effect.parent?.uuid) return;

    sharedStratagemActivations.set(data.activationId, {
        activationId: data.activationId,
        effectId: effect.id,
        targetActorUuid: effect.parent.uuid,
        sourceActorUuid: data.sourceActorUuid,
        sourceCombatantId: data.sourceCombatantId,
        combatId: data.combatId,
        createdRound: Number(data.createdRound),
        createdTurn: Number(data.createdTurn),
    });
}

function unregisterSharedStratagemActivation(effect) {
    const activationId =
        getSharedStratagemData(effect)?.activationId;
    if (activationId) {
        sharedStratagemActivations.delete(activationId);
    }
}

function handleSharedStratagemItemCreated(item) {
    if (!item?.isEmbedded || item.parent?.documentName !== "Actor") {
        return;
    }
    registerSharedStratagemActivation(item);
}

function handleSharedStratagemItemDeleted(item) {
    unregisterSharedStratagemActivation(item);
}

async function rebuildSharedStratagemActivationRegistry() {
    if (!game.user?.isGM || game.users.activeGM !== game.user) return;

    sharedStratagemActivations.clear();
    const actors = new Map();
    for (const actor of game.actors ?? []) {
        actors.set(actor.uuid, actor);
    }
    for (const scene of game.scenes ?? []) {
        for (const token of scene.tokens ?? []) {
            if (token.actor) actors.set(token.actor.uuid, token.actor);
        }
    }
    for (const combat of game.combats ?? []) {
        for (const combatant of combat.combatants ?? []) {
            if (combatant.actor) {
                actors.set(combatant.actor.uuid, combatant.actor);
            }
        }
    }

    for (const actor of actors.values()) {
        for (const effect of getSharedStratagemEffects(actor)) {
            const data = getSharedStratagemData(effect);
            const combat = game.combats.get(data.combatId);
            const sourceCombatant = combat?.combatants.get(
                data.sourceCombatantId
            );
            const sourceTurnRestarted =
                combat?.combatant?.id ===
                    data.sourceCombatantId &&
                (
                    Number(combat.round) !==
                        Number(data.createdRound) ||
                    Number(combat.turn) !==
                        Number(data.createdTurn)
                );
            if (
                !combat ||
                combat.active === false ||
                !(combat.started ?? Number(combat.round) > 0) ||
                !sourceCombatant ||
                sourceTurnRestarted
            ) {
                await effect.delete();
                continue;
            }
            registerSharedStratagemActivation(effect);
        }
    }
}

async function handleSharedStratagemCombatUpdate(combat, changed) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;
    if (sharedStratagemActivations.size === 0) {
        await rebuildSharedStratagemActivationRegistry();
    }

    if (
        changed.active === false ||
        (
            ("round" in changed || "turn" in changed) &&
            !(combat.started ?? Number(combat.round) > 0)
        )
    ) {
        await removeRegisteredSharedStratagemEffects(
            (entry) => entry.combatId === combat.id
        );
        return;
    }
    if (!("round" in changed || "turn" in changed)) return;

    const current = combat.combatant;
    if (!current) return;
    await removeRegisteredSharedStratagemEffects((entry) => {
        if (
            entry.combatId !== combat.id ||
            entry.sourceCombatantId !== current.id
        ) {
            return false;
        }
        return !(
            entry.createdRound === Number(combat.round) &&
            entry.createdTurn === Number(combat.turn)
        );
    });
}

async function handleSharedStratagemCombatantDeleted(combatant) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;
    if (sharedStratagemActivations.size === 0) {
        await rebuildSharedStratagemActivationRegistry();
    }
    await removeRegisteredSharedStratagemEffects(
        (entry) =>
            entry.combatId === combatant.parent?.id &&
            entry.sourceCombatantId === combatant.id
    );
}

async function handleSharedStratagemCombatDeleted(combat) {
    if (!game.user.isGM || game.users.activeGM !== game.user) return;
    if (sharedStratagemActivations.size === 0) {
        await rebuildSharedStratagemActivationRegistry();
    }
    await removeRegisteredSharedStratagemEffects(
        (entry) => entry.combatId === combat.id
    );
}

async function removeRegisteredSharedStratagemEffects(predicate) {
    const entries = Array.from(
        sharedStratagemActivations.values()
    ).filter(predicate);
    for (const entry of entries) {
        if (
            processingSharedStratagemActivations.has(
                entry.activationId
            )
        ) {
            continue;
        }
        processingSharedStratagemActivations.add(entry.activationId);
        try {
            const actor = await fromUuid(entry.targetActorUuid);
            const effect =
                actor?.items?.get(entry.effectId) ?? null;
            if (
                effect &&
                getSharedStratagemData(effect)?.activationId ===
                    entry.activationId
            ) {
                await effect.delete();
            }
            sharedStratagemActivations.delete(entry.activationId);
        } finally {
            processingSharedStratagemActivations.delete(
                entry.activationId
            );
        }
    }
}

function cleanupSharedStratagemCaches(now = Date.now()) {
    for (
        const [messageId, timestamp]
        of processedSharedStratagemAttackMessages
    ) {
        if (now - timestamp > SHARED_STRATAGEM_MESSAGE_TTL_MS) {
            processedSharedStratagemAttackMessages.delete(messageId);
        }
    }
    for (
        const [activationId, result]
        of processedSharedStratagemApplications
    ) {
        const timestamp = Number(result?.processedAt ?? 0);
        if (
            timestamp &&
            now - timestamp > SHARED_STRATAGEM_MESSAGE_TTL_MS
        ) {
            processedSharedStratagemApplications.delete(
                activationId
            );
        }
    }
    for (
        const [requestId, result]
        of processedSharedStratagemSocketRequests
    ) {
        const timestamp = Number(result?.processedAt ?? 0);
        if (
            timestamp &&
            now - timestamp > SHARED_STRATAGEM_MESSAGE_TTL_MS
        ) {
            processedSharedStratagemSocketRequests.delete(requestId);
        }
    }
}




/**
 * Реагирует на карточку Telekinetic Maneuver, созданную кнопкой Cast.
 * Hook создания документа срабатывает на всех клиентах, поэтому окно
 * открывается только у пользователя, который создал сообщение.
 */
function handleTelekineticManeuverMessage(message, _options, userId) {
    if (userId !== game.user.id) return;
    if (message?.author?.id && message.author.id !== game.user.id) return;
    if (pendingTelekineticMessages.has(message.id)) return;

    const spell = message?.item ?? null;
    if (!isTelekineticManeuverSpell(spell)) return;

    const casting = message.flags?.pf2e?.casting ?? null;
    if (!casting?.id) return;

    pendingTelekineticMessages.add(message.id);

    window.setTimeout(async () => {
        try {
            await processTelekineticManeuverCast(message, spell);
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Ошибка автоматизации Telekinetic Maneuver.`,
                error
            );

            ui.notifications.error(
                localizeModule("telekinetic.genericError")
            );
        } finally {
            pendingTelekineticMessages.delete(message.id);
        }
    }, 0);
}

function isTelekineticManeuverSpell(item) {
    if (!item || item.type !== "spell") return false;

    const slug = getItemSlug(item);
    const name = String(item.name ?? "").trim().toLocaleLowerCase();

    return (
        TELEKINETIC_MANEUVER_SLUGS.includes(slug) ||
        TELEKINETIC_MANEUVER_NAMES.some(
            (spellName) => spellName.toLocaleLowerCase() === name
        )
    );
}

async function processTelekineticManeuverCast(message, spell) {
    const actor = message.speakerActor ?? spell.actor ?? null;
    const controlled = Array.from(canvas?.tokens?.controlled ?? []);
    const targets = Array.from(game.user.targets ?? []);

    if (!actor) {
        ui.notifications.error(
            localizeModule("telekinetic.casterMissing")
        );
        return;
    }

    if (controlled.length !== 1) {
        ui.notifications.warn(
            localizeModule("telekinetic.controlOne")
        );
        return;
    }

    const sourceTokenObject = controlled[0];

    if (
        sourceTokenObject.actor?.uuid !== actor.uuid ||
        (message.token?.uuid &&
            message.token.uuid !== sourceTokenObject.document.uuid)
    ) {
        ui.notifications.warn(
            localizeModule("telekinetic.wrongToken")
        );
        return;
    }

    if (!userOwnsActor(actor, game.user)) {
        ui.notifications.warn(
            localizeModule("telekinetic.noPermission")
        );
        return;
    }

    if (targets.length !== 1) {
        ui.notifications.warn(
            localizeModule("telekinetic.targetOne")
        );
        return;
    }

    const targetTokenObject = targets[0];
    if (!targetTokenObject.actor) {
        ui.notifications.warn(
            localizeModule("telekinetic.targetMissing")
        );
        return;
    }

    const statistic = getTelekineticSpellAttackStatistic(message, spell, actor);
    if (!statistic?.slug) {
        ui.notifications.error(
            localizeModule("telekinetic.statisticMissing")
        );
        return;
    }

    const selectedMap = await chooseTelekineticManeuverMap();
    if (selectedMap === null) return;

    const selectedAction = await chooseTelekineticManeuverAction();
    if (!selectedAction) return;

    // Фиксируем ту цель, которая была выбрана в момент сотворения:
    // системные действия PF2e сами определят нужную защиту и степень успеха.
    targetTokenObject.setTarget(true, {
        user: game.user,
        releaseOthers: true,
        groupSelection: false,
    });

    await useTelekineticManeuverAction({
        actionSlug: selectedAction,
        actor,
        castMessageId: message.id,
        spellcastingEntryId: message.flags.pf2e.casting.id,
        sourceTokenObject,
        targetTokenObject,
        statistic,
        mapStage: selectedMap,
    });
}

function getTelekineticSpellAttackStatistic(message, spell, actor) {
    const directStatistic = spell?.spellcasting?.statistic ?? null;
    if (directStatistic) return directStatistic;

    const castingId = message.flags?.pf2e?.casting?.id ?? null;
    if (!castingId) return null;

    const casting =
        actor.spellcasting?.get?.(castingId) ??
        actor.spellcasting?.contents?.find?.(
            (entry) => entry.id === castingId
        ) ??
        null;

    return casting?.statistic ?? null;
}

function chooseTelekineticManeuverMap() {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;

    if (!DialogClass) {
        ui.notifications.error(
            localizeModule("common.dialogUnavailable")
        );
        return Promise.resolve(null);
    }

    return new Promise((resolve) => {
        let settled = false;

        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        new DialogClass({
            title: localizeModule("telekinetic.map.title"),
            content: localizeModule("telekinetic.map.prompt"),
            buttons: {
                attack: {
                    label: localizeModule("telekinetic.map.attack"),
                    callback: () => finish(0),
                },
                map5: {
                    label: localizeModule("telekinetic.map.map5"),
                    callback: () => finish(1),
                },
                map10: {
                    label: localizeModule("telekinetic.map.map10"),
                    callback: () => finish(2),
                },
                cancel: {
                    icon: '<i class="fa-solid fa-xmark"></i>',
                    label: localizeModule("common.cancel"),
                    callback: () => finish(null),
                },
            },
            default: "attack",
            close: () => finish(null),
        }).render(true);
    });
}

function chooseTelekineticManeuverAction() {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;

    if (!DialogClass) {
        ui.notifications.error(
            localizeModule("common.dialogUnavailable")
        );
        return Promise.resolve(null);
    }

    return new Promise((resolve) => {
        let settled = false;

        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        const buttons = Object.fromEntries(
            Object.entries(TELEKINETIC_ACTIONS).map(
                ([slug, localizationKey]) => [
                    slug,
                    {
                        label: localizeModule(localizationKey),
                        callback: () => finish(slug),
                    },
                ]
            )
        );

        buttons.cancel = {
            icon: '<i class="fa-solid fa-xmark"></i>',
            label: localizeModule("common.cancel"),
            callback: () => finish(null),
        };

        new DialogClass({
            title: localizeModule("telekinetic.action.title"),
            content: localizeModule("telekinetic.action.prompt"),
            buttons,
            render: (html) => {
                const root = getApplicationElement(html);
                const windowElement =
                    root?.closest?.(".window-app") ??
                    root?.closest?.(".app") ??
                    null;
                windowElement?.classList.add(
                    "telekinetic-maneuver-action-dialog"
                );
            },
            close: () => finish(null),
        }).render(true);
    });
}

async function useTelekineticManeuverAction({
    actionSlug,
    actor,
    castMessageId,
    spellcastingEntryId,
    sourceTokenObject,
    targetTokenObject,
    statistic,
    mapStage,
}) {
    const statisticSlug = String(statistic?.slug ?? "").trim();

    if (!statisticSlug) {
        throw new Error(
            "У статистики атаки заклинанием отсутствует slug."
        );
    }

    const actionRegistry = game.pf2e?.actions;
    const modernAction = actionRegistry?.get?.(actionSlug) ?? null;

    if (!(modernAction?.use instanceof Function)) {
        throw new Error(
            `Системное действие PF2e «${actionSlug}» не найдено.`
        );
    }

    /**
     * PF2e правильно находит саму заклинательскую Statistic через
     * actor.getStatistic(slug), но заголовок action-helper ищет подпись
     * нестандартной статистики в actor.skills[slug].
     */
    const skills = actor.skills ?? null;
    const hadExistingSkill =
        Boolean(skills) &&
        Object.prototype.hasOwnProperty.call(skills, statisticSlug);
    const previousSkill = hadExistingSkill
        ? skills[statisticSlug]
        : undefined;

    if (skills) {
        skills[statisticSlug] = statistic;
    }

    let results = [];

    try {
        results = await modernAction.use({
            actors: [actor],
            target: targetTokenObject,
            statistic: statisticSlug,
            multipleAttackPenalty: mapStage,
        });
    } finally {
        if (skills) {
            if (hadExistingSkill) {
                skills[statisticSlug] = previousSkill;
            } else {
                delete skills[statisticSlug];
            }
        }
    }

    const result = Array.isArray(results) ? results[0] : null;
    const actionRollMessageId = result?.message?.id ?? null;

    if (!actionRollMessageId) {
        console.warn(
            `${MODULE_TITLE} | Telekinetic Maneuver: системное действие не вернуло сообщение броска.`,
            { actionSlug, results }
        );
        return;
    }

    await requestTelekineticManeuverOutcomeApplication({
        requestingUserId: game.user.id,
        requestedAt: Date.now(),
        castMessageId,
        actionRollMessageId,
        actionSlug,
        spellcastingEntryId,
        statisticSlug,
        sourceActorUuid: actor.uuid,
        sourceTokenUuid: sourceTokenObject.document.uuid,
        targetActorUuid: targetTokenObject.actor.uuid,
        targetTokenUuid: targetTokenObject.document.uuid,
        language: getModuleLanguage(),
    });
}

function normalizeDegreeOfSuccess(outcome) {
    const normalized = String(outcome ?? "")
        .trim()
        .replaceAll("-", "")
        .replaceAll("_", "")
        .toLocaleLowerCase();

    return {
        criticalsuccess: "criticalSuccess",
        success: "success",
        failure: "failure",
        criticalfailure: "criticalFailure",
    }[normalized] ?? null;
}

async function requestTelekineticManeuverOutcomeApplication(payload) {
    const requestId = foundry.utils.randomID();
    const requestPayload = {
        ...payload,
        requestId,
        language: normalizeModuleLanguage(payload.language),
    };

    const result = await executeAuthorityAsGM(
        "applyTelekineticManeuverOutcome",
        requestPayload
    );

    if (!result?.ok && result?.message) {
        ui.notifications.warn(result.message);
    }
}

function getTelekineticMessageTimestamp(message) {
    const timestamp = Number(
        message?.timestamp ??
        message?._source?.timestamp
    );

    return Number.isFinite(timestamp) && timestamp > 0
        ? timestamp
        : null;
}

function isFreshTelekineticMessage(message, maximumAge) {
    const timestamp = getTelekineticMessageTimestamp(message);
    if (timestamp === null) return false;

    const age = Date.now() - timestamp;
    return age >= -TELEKINETIC_CLOCK_SKEW_MS && age <= maximumAge;
}

function cleanupProcessedTelekineticRollMessages(now = Date.now()) {
    for (const [messageId, entry] of processedTelekineticRollMessages) {
        if (
            now - entry.processedAt >
            TELEKINETIC_CAST_MESSAGE_TTL_MS
        ) {
            processedTelekineticRollMessages.delete(messageId);
        }
    }
}

function getTelekineticRequestSignature(payload) {
    return JSON.stringify([
        payload.requestingUserId,
        payload.castMessageId,
        payload.actionRollMessageId,
        payload.sourceActorUuid,
        payload.sourceTokenUuid,
        payload.targetActorUuid,
        payload.targetTokenUuid,
        payload.actionSlug,
        payload.spellcastingEntryId,
        payload.statisticSlug,
    ]);
}

function getTelekineticSpellcastingEntry(actor, entryId) {
    return (
        actor?.spellcasting?.get?.(entryId) ??
        actor?.spellcasting?.contents?.find?.(
            (entry) => entry.id === entryId
        ) ??
        null
    );
}

function telekineticValidationFailure(language) {
    return {
        ok: false,
        message: localizeModule(
            "telekinetic.documentsMissing",
            {},
            language
        ),
    };
}

async function applyTelekineticManeuverOutcome({
    requestingUserId,
    requestedAt,
    castMessageId,
    actionRollMessageId,
    sourceActorUuid,
    sourceTokenUuid,
    targetActorUuid,
    targetTokenUuid,
    actionSlug,
    spellcastingEntryId,
    statisticSlug,
    language,
}) {
    language = normalizeModuleLanguage(language);
    const requestTimestamp = Number(requestedAt);
    if (
        !Number.isFinite(requestTimestamp) ||
        Date.now() - requestTimestamp < -TELEKINETIC_CLOCK_SKEW_MS ||
        Date.now() - requestTimestamp > TELEKINETIC_SOCKET_TTL_MS ||
        !actionRollMessageId
    ) {
        return telekineticValidationFailure(language);
    }

    cleanupProcessedTelekineticRollMessages();
    const requestSignature = getTelekineticRequestSignature({
        requestingUserId,
        castMessageId,
        actionRollMessageId,
        sourceActorUuid,
        sourceTokenUuid,
        targetActorUuid,
        targetTokenUuid,
        actionSlug,
        spellcastingEntryId,
        statisticSlug,
    });
    const processed = processedTelekineticRollMessages.get(
        actionRollMessageId
    );
    if (processed) {
        return processed.signature === requestSignature
            ? processed.result
            : telekineticValidationFailure(language);
    }
    if (processingTelekineticRollMessages.has(actionRollMessageId)) {
        return telekineticValidationFailure(language);
    }
    processingTelekineticRollMessages.add(actionRollMessageId);

    try {
        const requestingUser = game.users.get(requestingUserId);
        const [sourceToken, targetToken] = await Promise.all([
            resolveTokenUuid(sourceTokenUuid),
            resolveTokenUuid(targetTokenUuid),
        ]);
        const sourceActor = sourceToken?.actor ?? null;
        const targetActor = targetToken?.actor ?? null;
        const castMessage = game.messages.get(castMessageId);
        const actionRollMessage = game.messages.get(actionRollMessageId);

        if (
            !requestingUser ||
            !sourceActor ||
            !targetActor ||
            sourceActor.uuid !== sourceActorUuid ||
            targetActor.uuid !== targetActorUuid ||
            sourceToken.parent?.id !== targetToken.parent?.id ||
            !castMessage ||
            !actionRollMessage ||
            castMessage.id === actionRollMessage.id
        ) {
            return telekineticValidationFailure(language);
        }

        if (!userOwnsActor(sourceActor, requestingUser)) {
            return {
                ok: false,
                message: localizeModule(
                    "telekinetic.requestPermission",
                    {},
                    language
                ),
            };
        }

        const castTimestamp = getTelekineticMessageTimestamp(castMessage);
        const actionTimestamp = getTelekineticMessageTimestamp(
            actionRollMessage
        );
        const castContext = castMessage.flags?.pf2e?.context ?? null;
        const castOptions = Array.isArray(castContext?.options)
            ? castContext.options
            : [];
        const castDomains = Array.isArray(castContext?.domains)
            ? castContext.domains
            : [];
        const castOrigin = castMessage.flags?.pf2e?.origin ?? null;
        const castSpell = castMessage.item ?? null;
        const casting = castMessage.flags?.pf2e?.casting ?? null;
        const spellcastingEntry = getTelekineticSpellcastingEntry(
            sourceActor,
            casting?.id
        );
        const spellcastingIds = new Set([
            castSpell?.spellcasting?.id,
            castSpell?.spellcasting?.original?.id,
        ].filter(Boolean));
        const expectedStatistic = getTelekineticSpellAttackStatistic(
            castMessage,
            castSpell,
            sourceActor
        );
        const expectedStatisticSlug = String(
            expectedStatistic?.slug ?? ""
        ).trim();
        const expectedSpellcastingOptions =
            spellcastingEntry?.getRollOptions?.("spellcasting") ?? [];
        const expectedCastDomains = Array.from(
            expectedStatistic?.dc?.domains ?? []
        );

        if (
            !isFreshTelekineticMessage(
                castMessage,
                TELEKINETIC_CAST_MESSAGE_TTL_MS
            ) ||
            castMessage.author?.id !== requestingUserId ||
            castContext?.type !== "spell-cast" ||
            castOrigin?.type !== "spell" ||
            castOrigin?.actor !== sourceActorUuid ||
            castMessage.speakerActor?.uuid !== sourceActorUuid ||
            castMessage.token?.uuid !== sourceTokenUuid ||
            castMessage.speaker?.actor !== sourceActor.id ||
            castMessage.speaker?.token !== sourceToken.id ||
            castMessage.speaker?.scene !== sourceToken.parent?.id ||
            !isTelekineticManeuverSpell(castSpell) ||
            castSpell.actor?.uuid !== sourceActorUuid ||
            castOrigin?.uuid !== castSpell.uuid ||
            casting?.id !== spellcastingEntryId ||
            !spellcastingEntry ||
            !spellcastingIds.has(casting.id) ||
            !expectedStatisticSlug ||
            expectedStatisticSlug !== statisticSlug ||
            expectedSpellcastingOptions.length === 0 ||
            !expectedSpellcastingOptions.every((option) =>
                castOptions.includes(option)
            ) ||
            expectedCastDomains.length === 0 ||
            !expectedCastDomains.every((domain) =>
                castDomains.includes(domain)
            )
        ) {
            return telekineticValidationFailure(language);
        }

        const context = actionRollMessage.flags?.pf2e?.context ?? null;
        const options = Array.isArray(context?.options)
            ? context.options
            : [];
        const domains = Array.isArray(context?.domains)
            ? context.domains
            : [];
        const traits = Array.isArray(context?.traits)
            ? context.traits
            : [];
        const verifiedActions = Object.keys(TELEKINETIC_ACTIONS).filter(
            (slug) => options.includes(`action:${slug}`)
        );
        const verifiedActionSlug = verifiedActions[0] ?? null;
        const outcome = normalizeDegreeOfSuccess(context?.outcome);
        const checkRoll = actionRollMessage.rolls?.at?.(0) ?? null;
        const rollOutcome = degreeOfSuccessStringFromRoll(checkRoll);
        const expectedDomains = Array.from(
            expectedStatistic.check?.domains ?? []
        );

        if (
            !isFreshTelekineticMessage(
                actionRollMessage,
                TELEKINETIC_ACTION_MESSAGE_TTL_MS
            ) ||
            actionTimestamp < castTimestamp - TELEKINETIC_CLOCK_SKEW_MS ||
            actionTimestamp > requestTimestamp + TELEKINETIC_CLOCK_SKEW_MS ||
            !actionRollMessage.isRoll ||
            !actionRollMessage.isCheckRoll ||
            actionRollMessage.author?.id !== requestingUserId ||
            checkRoll?.options?.rollerId !== requestingUserId ||
            checkRoll?.options?.type !== "attack-roll" ||
            actionRollMessage.speakerActor?.uuid !== sourceActorUuid ||
            actionRollMessage.token?.uuid !== sourceTokenUuid ||
            actionRollMessage.speaker?.actor !== sourceActor.id ||
            actionRollMessage.speaker?.token !== sourceToken.id ||
            actionRollMessage.speaker?.scene !== sourceToken.parent?.id ||
            context?.type !== "attack-roll" ||
            context?.actor !== sourceActor.id ||
            context?.token !== sourceToken.id ||
            context?.origin?.actor !== sourceActorUuid ||
            context?.origin?.token !== sourceTokenUuid ||
            context?.target?.actor !== targetActorUuid ||
            context?.target?.token !== targetTokenUuid ||
            verifiedActions.length !== 1 ||
            verifiedActionSlug !== actionSlug ||
            !traits.includes("attack") ||
            !options.includes(
                `check:statistic:${expectedStatisticSlug}`
            ) ||
            expectedDomains.length === 0 ||
            !expectedDomains.every((domain) => domains.includes(domain)) ||
            expectedSpellcastingOptions.length === 0 ||
            !expectedSpellcastingOptions.every((option) =>
                options.includes(option)
            ) ||
            !outcome ||
            rollOutcome !== outcome
        ) {
            return telekineticValidationFailure(language);
        }

        const persistedGuard = actionRollMessage.getFlag?.(
            MODULE_ID,
            "telekineticManeuverProcessed"
        );
        if (persistedGuard) {
            return persistedGuard.signature === requestSignature
                ? { ok: true }
                : telekineticValidationFailure(language);
        }

        switch (verifiedActionSlug) {
            case "trip":
                if (outcome === "criticalSuccess") {
                    await rollAndApplyTelekineticTripDamage({
                        sourceActor,
                        sourceToken,
                        targetActor,
                        targetToken,
                        language,
                    });

                    await ensureTelekineticCondition(targetActor, {
                        slug: "prone",
                        cacheKey: "condition-prone",
                        names: PRONE_NAMES,
                        slugs: PRONE_SLUGS,
                    });
                } else if (outcome === "success") {
                    await ensureTelekineticCondition(targetActor, {
                        slug: "prone",
                        cacheKey: "condition-prone",
                        names: PRONE_NAMES,
                        slugs: PRONE_SLUGS,
                    });
                } else if (outcome === "criticalFailure") {
                    await ensureTelekineticCondition(sourceActor, {
                        slug: "prone",
                        cacheKey: "condition-prone",
                        names: PRONE_NAMES,
                        slugs: PRONE_SLUGS,
                    });
                }
                break;

            case "shove":
                // Перемещение на успехе и критическом успехе остаётся ручным.
                if (outcome === "criticalFailure") {
                    await ensureTelekineticCondition(sourceActor, {
                        slug: "prone",
                        cacheKey: "condition-prone",
                        names: PRONE_NAMES,
                        slugs: PRONE_SLUGS,
                    });
                }
                break;

            case "disarm":
                if (outcome === "success") {
                    await applyDisarmSuccessEffect(targetActor, language);
                } else if (outcome === "criticalFailure") {
                    await applyTemporaryTelekineticCondition(sourceActor, {
                        slug: "off-guard",
                        cacheKey: "condition-off-guard",
                        names: OFF_GUARD_NAMES,
                        slugs: OFF_GUARD_SLUGS,
                        rounds: 1,
                        expiry: "turn-start",
                        trackerName:
                            localizeModule(
                                "telekinetic.temporaryOffGuardName",
                                {},
                                language
                            ),
                        language,
                    });
                }
                // На критическом успехе конкретный удерживаемый предмет
                // должен быть выбит ведущим или владельцем вручную.
                break;

            case "reposition":
            default:
                break;
        }

        const result = { ok: true };
        processedTelekineticRollMessages.set(actionRollMessageId, {
            processedAt: Date.now(),
            signature: requestSignature,
            result,
        });
        try {
            await actionRollMessage.setFlag(
                MODULE_ID,
                "telekineticManeuverProcessed",
                {
                    feature: "telekinetic-maneuver",
                    signature: requestSignature,
                    appliedByUserId: game.user.id,
                    appliedAt: Date.now(),
                }
            );
        } catch (error) {
            console.warn(
                `${MODULE_TITLE} | Telekinetic Maneuver: не удалось сохранить постоянную защиту от повтора.`,
                error
            );
        }
        return result;
    } finally {
        processingTelekineticRollMessages.delete(actionRollMessageId);
    }
}

/**
 * Проверяет подготовленные PF2e immunities. Используется actor.attributes,
 * поскольку туда входят как записанные в листе иммунитеты, так и иммунитеты,
 * автоматически добавленные системой от traits существа.
 */
function isActorImmuneToCondition(actor, conditionSlug) {
    const aliases = {
        prone: new Set(["prone"]),
        "off-guard": new Set(["off-guard", "flat-footed"]),
    }[conditionSlug] ?? new Set([conditionSlug]);

    return getActorImmunityTypes(actor).some(
        (type) => aliases.has(type)
    );
}

function getActorImmunityTypes(actor) {
    const raw =
        actor?.attributes?.immunities ??
        actor?.system?.attributes?.immunities ??
        [];

    let immunities;

    if (Array.isArray(raw)) {
        immunities = raw;
    } else if (raw instanceof Map) {
        immunities = Array.from(raw.values());
    } else if (
        raw &&
        typeof raw !== "string" &&
        typeof raw[Symbol.iterator] === "function"
    ) {
        immunities = Array.from(raw);
    } else {
        immunities = Object.values(raw ?? {});
    }

    return immunities.flatMap((immunity) => {
        const rawType =
            typeof immunity === "string"
                ? immunity
                : immunity?.type?.value ??
                  immunity?.type ??
                  immunity?.slug ??
                  null;

        const types = Array.isArray(rawType)
            ? rawType
            : [rawType];

        return types
            .filter((type) => typeof type === "string")
            .map((type) =>
                type
                    .trim()
                    .replaceAll("_", "-")
                    .toLocaleLowerCase()
            );
    });
}

/**
 * На критическом успехе Trip заклинание наносит отдельные 1d6 bludgeoning.
 * Создаётся обычная PF2e damage-card без кнопок повторного применения,
 * после чего урон сразу проходит через штатные IWR цели.
 */
async function rollAndApplyTelekineticTripDamage({
    sourceActor,
    sourceToken,
    targetActor,
    targetToken,
    language,
}) {
    language = normalizeModuleLanguage(language);
    const DamageRollClass =
        game.pf2e?.DamageRoll ??
        CONFIG.Dice?.rolls?.find?.(
            (RollClass) => RollClass.name === "DamageRoll"
        ) ??
        null;

    if (typeof DamageRollClass !== "function") {
        throw new Error(
            "Не удалось определить класс PF2e DamageRoll для урона Trip."
        );
    }

    const roll = await new DamageRollClass(
        "1d6[bludgeoning]"
    ).evaluate();

    const flavor = await localizeChatForFoundryLanguage(
        "telekinetic.tripDamageFlavor",
        {},
        language
    );

    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({
            actor: sourceActor,
            token: sourceToken,
        }),
        flavor,
        flags: {
            pf2e: {
                suppressDamageButtons: true,
            },
            [MODULE_ID]: {
                language,
                telekineticManeuverDamage: {
                    feature: "telekinetic-maneuver",
                    action: "trip",
                    outcome: "criticalSuccess",
                    targetActorUuid: targetActor.uuid,
                    targetTokenUuid: targetToken.uuid,
                },
            },
        },
    });

    const damageData = {
        damage: roll,
        token: targetToken,
        item: null,
        rollOptions: new Set([
            "item:type:spell",
            "item:slug:telekinetic-maneuver",
            "item:magical",
            "origin:action:slug:telekinetic-maneuver",
        ]),
        skipIWR: false,
        shieldBlockRequest: false,
        breakdown: [
            flavor.replace(/<[^>]+>/g, " "),
        ],
        notes: [],
        outcome: "criticalSuccess",
        final: false,
    };

    if (typeof originalApplyDamage === "function") {
        await originalApplyDamage.call(targetActor, damageData);
    } else if (typeof targetActor.applyDamage === "function") {
        // Резервный путь: безопасен, поскольку этот урон bludgeoning и не
        // может повторно запустить Bloodspray Curse.
        await targetActor.applyDamage(damageData);
    } else {
        throw new Error(
            "У цели отсутствует штатный обработчик применения урона."
        );
    }
}

async function ensureTelekineticCondition(
    actor,
    { slug, cacheKey, names, slugs }
) {
    if (isActorImmuneToCondition(actor, slug)) {
        log("Telekinetic Maneuver: состояние не применено из-за иммунитета.", {
            actor: actor.name,
            condition: slug,
        });
        return null;
    }

    const existing = findActorItemBySlug(actor, slug, ["condition"]);
    if (existing) return existing;

    const template = await findPf2eSystemItem({
        cacheKey,
        preferredCollections: ["pf2e.conditionitems"],
        names,
        slugs,
        types: ["condition"],
    });

    if (!template) {
        throw new Error(
            `В сборниках PF2e не найдено состояние «${names[0]}».`
        );
    }

    const source = template.toObject();
    delete source._id;

    source._stats = {
        ...(source._stats ?? {}),
        compendiumSource: template.uuid,
    };

    const [created] = await actor.createEmbeddedDocuments(
        "Item",
        [source]
    );

    if (!created) {
        throw new Error(
            `Не удалось применить состояние «${names[0]}».`
        );
    }

    return created;
}

async function applyTemporaryTelekineticCondition(
    actor,
    {
        slug,
        cacheKey,
        names,
        slugs,
        rounds,
        expiry,
        trackerName,
        language,
    }
) {
    const existing = findActorItemBySlug(actor, slug, ["condition"]);
    if (existing) return existing;

    const condition = await ensureTelekineticCondition(actor, {
        slug,
        cacheKey,
        names,
        slugs,
    });

    if (!condition) return null;

    let tracker = null;

    try {
        const [createdTracker] = await actor.createEmbeddedDocuments(
            "Item",
            [
                createTemporaryConditionTrackerSource({
                    name: trackerName,
                    img: condition.img,
                    conditionItemId: condition.id,
                    rounds,
                    expiry,
                    language,
                }),
            ]
        );

        tracker = createdTracker ?? null;

        if (!tracker) {
            throw new Error(
                "Не удалось создать таймер временного состояния."
            );
        }

        return condition;
    } catch (error) {
        if (actor.items.has(condition.id)) {
            await condition.delete();
        }
        throw error;
    }
}

function createTemporaryConditionTrackerSource({
    name,
    img,
    conditionItemId,
    rounds,
    expiry,
    language,
}) {
    return {
        name,
        type: "effect",
        img,
        system: {
            description: {
                value: localizeModule(
                    "telekinetic.temporaryTrackerDescription",
                    {},
                    language
                ),
                gm: "",
            },
            rules: [],
            slug: "telekinetic-maneuver-temporary-condition",
            level: { value: 1 },
            traits: {
                value: [],
                otherTags: [],
            },
            duration: {
                value: rounds,
                unit: "rounds",
                expiry,
                sustained: false,
            },
            tokenIcon: { show: false },
            unidentified: false,
            fromSpell: true,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                temporaryConditionTracker: {
                    feature: "telekinetic-maneuver",
                    conditionItemId,
                },
            },
        },
    };
}

async function handleTemporaryConditionTrackerDeleted(
    item,
    _options,
    userId
) {
    if (userId !== game.user.id) return;
    if (item?.type !== "effect") return;

    const tracker = item.getFlag(
        MODULE_ID,
        "temporaryConditionTracker"
    );

    if (
        tracker?.feature !== "telekinetic-maneuver" ||
        !tracker.conditionItemId
    ) {
        return;
    }

    const actor = item.actor;
    const condition = actor?.items?.get(tracker.conditionItemId) ?? null;

    if (condition) {
        await condition.delete();
    }
}

async function applyDisarmSuccessEffect(actor, language = getModuleLanguage()) {
    const existing = actor.items.find((item) => {
        const slug = getItemSlug(item);
        return (
            item.type === "effect" &&
            (
                DISARM_SUCCESS_SLUGS.includes(slug) ||
                DISARM_SUCCESS_NAMES.includes(item.name)
            )
        );
    });

    if (existing) return existing;

    const template = await findPf2eSystemItem({
        cacheKey: "effect-disarm-success",
        preferredCollections: [
            "pf2e.feat-effects",
            "pf2e.spell-effects",
            "pf2e.equipment-effects",
        ],
        names: DISARM_SUCCESS_NAMES,
        slugs: DISARM_SUCCESS_SLUGS,
        types: ["effect"],
    });

    const source = template
        ? template.toObject()
        : createDisarmSuccessReminderSource(language);

    delete source._id;

    if (template) {
        source._stats = {
            ...(source._stats ?? {}),
            compendiumSource: template.uuid,
        };
    }

    const [created] = await actor.createEmbeddedDocuments(
        "Item",
        [source]
    );

    if (!created) {
        throw new Error(
            "Не удалось применить Effect: Disarm Success."
        );
    }

    return created;
}

function createDisarmSuccessReminderSource(language = getModuleLanguage()) {
    return {
        name: localizeModule(
            "telekinetic.disarmEffectName",
            {},
            language
        ),
        type: "effect",
        img: "icons/skills/melee/hand-grip-sword-orange.webp",
        system: {
            description: {
                value: localizeModule(
                    "telekinetic.disarmEffectDescription",
                    {},
                    language
                ),
                gm: "",
            },
            rules: [],
            slug: "effect-disarm-success",
            level: { value: 1 },
            traits: {
                value: [],
                otherTags: [],
            },
            duration: {
                value: -1,
                unit: "unlimited",
                expiry: null,
                sustained: false,
            },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: true,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                telekineticManeuver: {
                    feature: "telekinetic-maneuver",
                    outcome: "disarm-success",
                    reminderOnly: true,
                },
            },
        },
    };
}

function findActorItemBySlug(actor, slug, types = []) {
    return (
        actor?.items?.find((item) => {
            if (types.length > 0 && !types.includes(item.type)) {
                return false;
            }

            return getItemSlug(item) === slug;
        }) ?? null
    );
}


/**
 * Проверяет наличие именно фиты Whispers of Weakness на выбранном актёре.
 * Эффекты, состояния и временные предметы с похожим названием не учитываются.
 */
function hasWhispersOfWeaknessFeat(actor) {
    if (!actor) return false;

    const allowedTypes = new Set(["feat", "action"]);

    return actor.items.some((item) => {
        if (!allowedTypes.has(item.type)) return false;

        const slug = getItemSlug(item);
        const name = String(item.name ?? "").trim().toLocaleLowerCase();

        return (
            WHISPERS_FEAT_SLUGS.includes(slug) ||
            WHISPERS_FEAT_NAMES.some(
                (featName) => featName.toLocaleLowerCase() === name
            )
        );
    });
}


/**
 * Проверяет наличие именно фиты Oracular Warning на выбранном актёре.
 */
function findOracularWarningFeat(actor) {
    if (!actor) return null;

    const allowedTypes = new Set(["feat", "action"]);

    return actor.items.find((item) => {
        if (!allowedTypes.has(item.type)) return false;

        const slug = getItemSlug(item);
        const name = String(item.name ?? "").trim().toLocaleLowerCase();

        return (
            ORACULAR_FEAT_SLUGS.includes(slug) ||
            ORACULAR_FEAT_NAMES.some(
                (featName) => featName.toLocaleLowerCase() === name
            )
        );
    }) ?? null;
}

function hasOracularWarningFeat(actor) {
    return Boolean(findOracularWarningFeat(actor));
}

/**
 * Измеряет кратчайшее расстояние между токенами в единицах сцены.
 * Сначала используется системный TokenPF2e#distanceTo, который учитывает
 * размеры токенов и правила сетки. Резервный путь перебирает клетки токенов.
 */
function measureTokenDistance(sourceTokenObject, targetTokenObject) {
    if (!sourceTokenObject || !targetTokenObject) return Number.NaN;

    if (typeof sourceTokenObject.distanceTo === "function") {
        try {
            const measured = Number(
                sourceTokenObject.distanceTo(targetTokenObject)
            );

            if (Number.isFinite(measured)) return measured;
        } catch (error) {
            log("TokenPF2e#distanceTo завершился ошибкой; используется резервный расчёт.", {
                error,
            });
        }
    }

    const sourcePoints = getTokenMeasurementPoints(sourceTokenObject);
    const targetPoints = getTokenMeasurementPoints(targetTokenObject);

    let minimum = Number.POSITIVE_INFINITY;

    for (const sourcePoint of sourcePoints) {
        for (const targetPoint of targetPoints) {
            const distance = measurePointDistance(sourcePoint, targetPoint);
            if (Number.isFinite(distance)) {
                minimum = Math.min(minimum, distance);
            }
        }
    }

    return Number.isFinite(minimum) ? minimum : Number.NaN;
}

function getTokenMeasurementPoints(tokenObject) {
    const document = tokenObject.document ?? tokenObject;
    const gridSize = Number(canvas?.grid?.size ?? 0);

    if (!document || !Number.isFinite(gridSize) || gridSize <= 0) {
        const center = tokenObject.center;
        return center ? [center] : [];
    }

    const width = Math.max(1, Math.round(Number(document.width ?? 1)));
    const height = Math.max(1, Math.round(Number(document.height ?? 1)));
    const points = [];

    for (let column = 0; column < width; column += 1) {
        for (let row = 0; row < height; row += 1) {
            points.push({
                x: Number(document.x ?? 0) + (column + 0.5) * gridSize,
                y: Number(document.y ?? 0) + (row + 0.5) * gridSize,
            });
        }
    }

    return points;
}

function measurePointDistance(origin, destination) {
    if (typeof canvas?.grid?.measurePath === "function") {
        try {
            const measurement = canvas.grid.measurePath([
                origin,
                destination,
            ]);

            const candidates = [
                measurement?.distance,
                measurement?.cost,
                measurement?.euclidean,
            ];

            for (const candidate of candidates) {
                const distance = Number(candidate);
                if (Number.isFinite(distance)) return distance;
            }
        } catch (error) {
            log("BaseGrid#measurePath завершился ошибкой.", { error });
        }
    }

    const pixels = Math.hypot(
        Number(destination.x) - Number(origin.x),
        Number(destination.y) - Number(origin.y)
    );
    const distancePixels = Number(canvas?.dimensions?.distancePixels ?? 0);

    return distancePixels > 0 ? pixels / distancePixels : Number.NaN;
}


/**
 * Проверяет линию эффекта между токенами. Для крупных токенов перебираются
 * центры занимаемых клеток: достаточно одной незаблокированной линии.
 *
 * Если ни один совместимый API столкновений недоступен, возвращается true:
 * отсутствие технической проверки не должно лишать союзника эффекта.
 */
function hasOracularLineOfEffect(sourceTokenObject, targetTokenObject) {
    if (!sourceTokenObject || !targetTokenObject) return false;
    if (sourceTokenObject === targetTokenObject) return true;

    const sourcePoints = getTokenMeasurementPoints(sourceTokenObject);
    const targetPoints = getTokenMeasurementPoints(targetTokenObject);

    if (sourcePoints.length === 0 || targetPoints.length === 0) return true;

    let collisionWasTested = false;

    for (const origin of sourcePoints) {
        for (const destination of targetPoints) {
            const collision = testSightWallCollision(
                origin,
                destination,
                sourceTokenObject
            );

            if (collision === null) continue;

            collisionWasTested = true;
            if (!collision) return true;
        }
    }

    return collisionWasTested ? false : true;
}

function testSightWallCollision(origin, destination, sourceTokenObject) {
    const sourceElevation = Number(
        sourceTokenObject?.document?.elevation ??
        sourceTokenObject?.document?.elevation?.value ??
        0
    );

    const elevatedOrigin = {
        x: Number(origin.x),
        y: Number(origin.y),
        elevation: sourceElevation,
    };

    const elevatedDestination = {
        x: Number(destination.x),
        y: Number(destination.y),
        elevation: sourceElevation,
    };

    const backend =
        CONFIG.Canvas?.polygonBackends?.sight ??
        CONFIG.Canvas?.polygonBackends?.vision ??
        null;

    if (backend && typeof backend.testCollision === "function") {
        try {
            const result = backend.testCollision(
                elevatedOrigin,
                elevatedDestination,
                {
                    type: "sight",
                    mode: "any",
                    source: sourceTokenObject,
                }
            );

            return normalizeCollisionResult(result);
        } catch (error) {
            log("Проверка стены через polygonBackends завершилась ошибкой.", {
                error,
            });
        }
    }

    const RayClass =
        foundry.canvas?.geometry?.Ray ??
        globalThis.Ray ??
        null;

    if (
        RayClass &&
        typeof canvas?.walls?.checkCollision === "function"
    ) {
        try {
            const ray = new RayClass(elevatedOrigin, elevatedDestination);
            const result = canvas.walls.checkCollision(ray, {
                type: "sight",
                mode: "any",
            });

            return normalizeCollisionResult(result);
        } catch (error) {
            log("Резервная проверка стены завершилась ошибкой.", { error });
        }
    }

    return null;
}

function normalizeCollisionResult(result) {
    if (typeof result === "boolean") return result;
    if (Array.isArray(result)) return result.length > 0;
    if (result === null || result === undefined) return false;
    return Boolean(result);
}

function isPartyAllianceActor(actor) {
    if (!actor) return false;

    const alliance = String(
        actor.alliance ??
        actor.system?.details?.alliance ??
        ""
    ).toLocaleLowerCase();

    if (alliance === "party") return true;
    if (alliance) return false;

    const parties = actor.parties;
    if (parties instanceof Set) return parties.size > 0;
    if (Array.isArray(parties)) return parties.length > 0;

    return false;
}

/**
 * Основная команда макроса Oracular Warning.
 */
async function useOracularWarning() {
    const controlled = Array.from(canvas?.tokens?.controlled ?? []);

    if (controlled.length !== 1) {
        ui.notifications.warn(
            localizeModule("oracular.controlOne")
        );
        return;
    }

    const sourceTokenObject = controlled[0];
    const sourceToken = sourceTokenObject.document;
    const sourceActor = sourceToken.actor;

    if (!sourceActor) {
        ui.notifications.error(
            localizeModule("oracular.actorMissing")
        );
        return;
    }

    if (!userOwnsActor(sourceActor, game.user)) {
        ui.notifications.warn(
            localizeModule("oracular.noPermission", {
                actor: sourceActor.name,
            })
        );
        return;
    }

    if (!hasOracularWarningFeat(sourceActor)) {
        ui.notifications.warn(
            localizeModule("oracular.featMissing", {
                actor: sourceActor.name,
            })
        );
        return;
    }

    const curseboundStatus = getCurseboundStatus(sourceActor);

    if (curseboundStatus.current >= curseboundStatus.maximum) {
        ui.notifications.warn(
            localizeModule("oracular.curseboundMaximum", {
                maximum: curseboundStatus.maximum,
            })
        );
        return;
    }

    const recipientTokenObjects = Array.from(
        canvas?.tokens?.placeables ?? []
    ).filter((tokenObject) => {
        const actor = tokenObject.actor;
        if (!actor) return false;

        if (tokenObject === sourceTokenObject) return true;
        if (tokenObject.document?.hidden) return false;
        if (!isPartyAllianceActor(actor)) return false;

        const distance = measureTokenDistance(
            sourceTokenObject,
            tokenObject
        );

        if (!Number.isFinite(distance) || distance > 20) return false;

        return hasOracularLineOfEffect(
            sourceTokenObject,
            tokenObject
        );
    });

    if (!recipientTokenObjects.includes(sourceTokenObject)) {
        recipientTokenObjects.unshift(sourceTokenObject);
    }

    const recipientTokenUuids = Array.from(
        new Set(
            recipientTokenObjects
                .map((tokenObject) => tokenObject.document?.uuid)
                .filter(Boolean)
        )
    );

    const requestId = foundry.utils.randomID();
    const payload = {
        requestId,
        sourceTokenUuid: sourceToken.uuid,
        recipientTokenUuids,
        language: getModuleLanguage(),
    };

    try {
        const result = await executeAuthorityAsGM(
            "applyOracularWarning",
            payload
        );

        if (!result?.ok) {
            ui.notifications.warn(
                result?.message ??
                localizeModule("oracular.genericFailure")
            );
        }
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Ошибка Oracular Warning.`,
            error
        );

        ui.notifications.error(
            localizeModule("oracular.genericError")
        );
    }
}

function collectOracularWarningRecipients(sourceToken) {
    const sourceScene = sourceToken?.parent ?? sourceToken?.scene ?? null;
    const sourceActor = sourceToken?.actor ?? null;
    const sourceTokenObject = sourceToken?.object ?? null;

    if (
        sourceScene?.documentName !== "Scene" ||
        !sourceActor ||
        !sourceTokenObject ||
        canvas?.scene?.id !== sourceScene.id
    ) {
        return null;
    }

    const actorsByUuid = new Map([
        [
            sourceActor.uuid,
            { actor: sourceActor, token: sourceToken },
        ],
    ]);

    for (const token of sourceScene.tokens ?? []) {
        if (token.uuid === sourceToken.uuid || token.hidden) continue;

        const actor = token.actor;
        if (!actor || !isPartyAllianceActor(actor)) continue;

        const tokenObject = token.object ?? null;
        if (!tokenObject) continue;

        const distance = measureTokenDistance(
            sourceTokenObject,
            tokenObject
        );
        if (!Number.isFinite(distance) || distance > 20) continue;
        if (!hasOracularLineOfEffect(sourceTokenObject, tokenObject)) {
            continue;
        }

        if (!actorsByUuid.has(actor.uuid)) {
            actorsByUuid.set(actor.uuid, { actor, token });
        }
    }

    return Array.from(actorsByUuid.values());
}

/**
 * Ведущий применяет штатный эффект ко всем отобранным токенам и повышает
 * Cursebound персонажа-источника.
 */
async function applyOracularWarningApplication({
    requestId,
    requestingUserId,
    sourceTokenUuid,
    language,
}) {
    language = normalizeModuleLanguage(language);

    const requestingUser = game.users.get(requestingUserId);
    const sourceToken = await resolveTokenUuid(sourceTokenUuid);
    const sourceActor = sourceToken?.actor ?? null;

    if (!requestingUser?.active || !sourceToken || !sourceActor) {
        return {
            ok: false,
            message: localizeModule(
                "oracular.requestDocumentsMissing",
                {},
                language
            ),
        };
    }

    if (!userOwnsActor(sourceActor, requestingUser)) {
        return {
            ok: false,
            message: localizeModule(
                "oracular.requestPermission",
                {},
                language
            ),
        };
    }

    const oracularFeat = findOracularWarningFeat(sourceActor);
    if (!oracularFeat) {
        return {
            ok: false,
            message: localizeModule(
                "oracular.requestFeatMissing",
                {},
                language
            ),
        };
    }

    // recipientTokenUuids из socket payload намеренно не используется:
    // active GM заново определяет всех получателей по сцене source token.
    const recipients = collectOracularWarningRecipients(sourceToken);
    if (!recipients) {
        return {
            ok: false,
            message: localizeModule(
                "oracular.requestDocumentsMissing",
                {},
                language
            ),
        };
    }

    const curseboundStatus = getCurseboundStatus(sourceActor);
    if (curseboundStatus.current >= curseboundStatus.maximum) {
        return {
            ok: false,
            message: localizeModule(
                "oracular.curseboundMaximum",
                { maximum: curseboundStatus.maximum },
                language
            ),
        };
    }

    let effectTemplate;
    let curseboundTemplate;

    try {
        [effectTemplate, curseboundTemplate] = await Promise.all([
            findPf2eSystemItem({
                cacheKey: "oracular-warning-effect",
                preferredCollections: ["pf2e.feat-effects"],
                names: ORACULAR_EFFECT_NAMES,
                slugs: ORACULAR_EFFECT_SLUGS,
                types: ["effect"],
            }),
            findPf2eSystemItem({
                cacheKey: "cursebound",
                preferredCollections: [
                    "pf2e.conditionitems",
                    "pf2e.feat-effects",
                ],
                names: CURSEBOUND_NAMES,
                slugs: CURSEBOUND_SLUGS,
                types: ["condition", "effect"],
            }),
        ]);
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Ошибка поиска системных предметов Oracular Warning.`,
            error
        );
    }

    if (!effectTemplate) {
        return {
            ok: false,
            message: localizeModule(
                "oracular.effectMissing",
                {},
                language
            ),
        };
    }

    if (!curseboundTemplate) {
        return {
            ok: false,
            message: localizeModule(
                "oracular.curseboundMissing",
                {},
                language
            ),
        };
    }

    const originData = oracularFeat.getOriginData?.();
    if (!Array.isArray(originData?.rollOptions)) {
        throw new Error(
            "PF2e не предоставила origin roll options для Oracular Warning."
        );
    }

    const effectTransactions = [];
    let curseboundTransaction = null;

    try {
        for (const recipient of recipients) {
            const transaction = await applyOracularEffectToActor({
                actor: recipient.actor,
                token: recipient.token,
                template: effectTemplate,
                requestId,
                sourceActor,
                sourceToken,
                sourceItem: oracularFeat,
                originRollOptions: originData.rollOptions,
            });

            effectTransactions.push(transaction);
        }

        curseboundTransaction = await increaseCursebound({
            actor: sourceActor,
            template: curseboundTemplate,
        });

        for (const transaction of effectTransactions) {
            await finalizeOracularEffectTransaction(transaction);
        }

        await postOracularWarningChat({
            sourceActor,
            sourceToken,
            recipientCount: recipients.length,
            language,
        });

        return {
            ok: true,
            recipientCount: recipients.length,
        };
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Не удалось завершить Oracular Warning.`,
            error
        );

        const rollbackErrors = [];

        try {
            await rollbackCurseboundTransaction(curseboundTransaction);
        } catch (rollbackError) {
            rollbackErrors.push(rollbackError);
        }

        for (const transaction of effectTransactions.reverse()) {
            try {
                await rollbackOracularEffectTransaction(transaction);
            } catch (rollbackError) {
                rollbackErrors.push(rollbackError);
            }
        }

        if (rollbackErrors.length > 0) {
            console.error(
                `${MODULE_TITLE} | Ошибка rollback Oracular Warning.`,
                rollbackErrors
            );
        }

        throw error;
    }
}

async function applyOracularEffectToActor({
    actor,
    token,
    template,
    requestId,
    sourceActor,
    sourceToken,
    sourceItem,
    originRollOptions,
}) {
    const oldEffects = actor.items.filter((item) => {
        const slug = getItemSlug(item);
        const sourceId =
            item.sourceId ??
            item._stats?.compendiumSource ??
            null;

        return (
            item.type === "effect" &&
            (
                sourceId === template.uuid ||
                ORACULAR_EFFECT_SLUGS.includes(slug) ||
                ORACULAR_EFFECT_NAMES.includes(item.name)
            )
        );
    });

    const source = template.toObject();
    delete source._id;

    source._stats = {
        ...(source._stats ?? {}),
        compendiumSource: template.uuid,
    };

    source.system = foundry.utils.deepClone(source.system ?? {});
    source.system.context = {
        origin: {
            actor: sourceActor.uuid,
            token: sourceToken.uuid,
            item: sourceItem.uuid,
            spellcasting: null,
            rollOptions: foundry.utils.deepClone(originRollOptions),
        },
        target: {
            actor: actor.uuid,
            token: token.uuid,
        },
        roll: null,
    };

    source.flags = foundry.utils.mergeObject(
        source.flags ?? {},
        {
            [MODULE_ID]: {
                oracularWarning: {
                    feature: ORACULAR_FEATURE_ID,
                    requestId,
                    sourceActorUuid: sourceActor.uuid,
                },
            },
        },
        { inplace: false }
    );

    const [created] = await actor.createEmbeddedDocuments(
        "Item",
        [source]
    );

    if (!created) {
        throw new Error(
            `PF2e не создала Effect: Oracular Warning на «${actor.name}».`
        );
    }

    return {
        actor,
        createdItemId: created.id,
        oldItemIds: oldEffects.map((item) => item.id),
        oldItemSources: oldEffects.map((item) => item.toObject()),
    };
}

async function finalizeOracularEffectTransaction(transaction) {
    if (!transaction?.actor || transaction.oldItemIds.length === 0) return;

    const deletable = transaction.oldItemIds.filter(
        (id) =>
            id !== transaction.createdItemId &&
            transaction.actor.items.has(id)
    );

    if (deletable.length > 0) {
        await transaction.actor.deleteEmbeddedDocuments(
            "Item",
            deletable
        );
    }
}

async function rollbackOracularEffectTransaction(transaction) {
    if (!transaction?.actor || !transaction.createdItemId) return;

    if (transaction.actor.items.has(transaction.createdItemId)) {
        await transaction.actor.deleteEmbeddedDocuments(
            "Item",
            [transaction.createdItemId]
        );
    }

    const missingOldSources = (transaction.oldItemSources ?? []).filter(
        (source) => !transaction.actor.items.has(source._id)
    );
    if (missingOldSources.length > 0) {
        await transaction.actor.createEmbeddedDocuments(
            "Item",
            missingOldSources,
            { keepId: true }
        );
    }
}

async function postOracularWarningChat({
    sourceActor,
    sourceToken,
    recipientCount,
    language,
}) {
    language = normalizeModuleLanguage(language);
    const content = await localizeChatForFoundryLanguage(
        "oracular.chat",
        { count: recipientCount },
        language
    );

    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({
            actor: sourceActor,
            token: sourceToken,
        }),
        content,
        flags: {
            [MODULE_ID]: { language },
        },
    });
}

/**
 * Основная команда макроса Whispers of Weakness.
 */
async function useWhispersOfWeakness() {
    const controlled = Array.from(canvas?.tokens?.controlled ?? []);
    const targets = Array.from(game.user.targets ?? []);

    if (controlled.length !== 1) {
        ui.notifications.warn(
            localizeModule("whispers.controlOne")
        );
        return;
    }

    if (targets.length !== 1) {
        ui.notifications.warn(
            localizeModule("whispers.targetOne")
        );
        return;
    }

    const sourceTokenObject = controlled[0];
    const targetTokenObject = targets[0];
    const sourceToken = sourceTokenObject.document;
    const targetToken = targetTokenObject.document;
    const sourceActor = sourceToken.actor;
    const targetActor = targetToken.actor;

    if (!sourceActor || !targetActor) {
        ui.notifications.error(
            localizeModule("whispers.actorsMissing")
        );
        return;
    }

    if (!userOwnsActor(sourceActor, game.user)) {
        ui.notifications.warn(
            localizeModule("whispers.noPermission", {
                actor: sourceActor.name,
            })
        );
        return;
    }

    if (!hasWhispersOfWeaknessFeat(sourceActor)) {
        ui.notifications.warn(
            localizeModule("whispers.featMissing", {
                actor: sourceActor.name,
            })
        );
        return;
    }

    const curseboundStatus = getCurseboundStatus(sourceActor);

    if (curseboundStatus.current >= curseboundStatus.maximum) {
        ui.notifications.warn(
            localizeModule("whispers.curseboundMaximum", {
                maximum: curseboundStatus.maximum,
            })
        );
        return;
    }

    const distance = measureTokenDistance(sourceTokenObject, targetTokenObject);

    if (!Number.isFinite(distance)) {
        ui.notifications.error(
            localizeModule("whispers.distanceUnavailable")
        );
        return;
    }

    if (distance > 60) {
        ui.notifications.warn(
            localizeModule("whispers.outOfRange", { distance: 60 })
        );
        return;
    }

    const confirmed = await confirmWhispersOfWeakness();
    if (!confirmed) return;

    let whispersTemplate;
    let curseboundTemplate;

    try {
        [whispersTemplate, curseboundTemplate] = await Promise.all([
            findPf2eSystemItem({
                cacheKey: "whispers-effect",
                preferredCollections: ["pf2e.feat-effects"],
                names: WHISPERS_EFFECT_NAMES,
                slugs: WHISPERS_EFFECT_SLUGS,
                types: ["effect"],
            }),
            findPf2eSystemItem({
                cacheKey: "cursebound",
                preferredCollections: ["pf2e.conditionitems", "pf2e.feat-effects"],
                names: CURSEBOUND_NAMES,
                slugs: CURSEBOUND_SLUGS,
                types: ["condition", "effect"],
            }),
        ]);
    } catch (error) {
        console.error(`${MODULE_TITLE} | Ошибка поиска системных эффектов.`, error);
    }

    if (!whispersTemplate) {
        ui.notifications.error(
            localizeModule("whispers.effectMissing")
        );
        return;
    }

    if (!curseboundTemplate) {
        ui.notifications.error(
            localizeModule("whispers.curseboundMissing")
        );
        return;
    }

    const requestId = foundry.utils.randomID();
    const targetPreparation = await executeAuthorityAsGM(
        "prepareWhispersTarget",
        {
            requestId,
            sourceTokenUuid: sourceToken.uuid,
            targetTokenUuid: targetToken.uuid,
        }
    );

    if (!targetPreparation?.ok) {
        const message =
            targetPreparation?.code === "immune"
                ? localizeModule("whispers.immune")
                : targetPreparation?.message ??
                  localizeModule("whispers.prepareFailed");

        ui.notifications.warn(`${message}`);
        return;
    }

    let whispersTransaction = null;
    let curseboundTransaction = null;

    try {
        // Повторно фиксируем исходную цель на случай, если пользователь
        // успел изменить таргет, пока ведущий обрабатывал запрос.
        targetTokenObject.setTarget(true, {
            user: game.user,
            releaseOthers: true,
            groupSelection: false,
        });

        whispersTransaction = await applyWhispersEffectToSource({
            sourceActor,
            sourceToken,
            targetActor,
            targetToken,
            template: whispersTemplate,
        });

        curseboundTransaction = await increaseCursebound({
            actor: sourceActor,
            template: curseboundTemplate,
        });

        await finalizeWhispersEffectTransaction(whispersTransaction);

        await postWhispersOfWeaknessChat({
            sourceActor,
            sourceToken,
            weaknessTypes: targetPreparation.weaknessTypes ?? [],
            lowestSave: targetPreparation.lowestSave,
            language: getModuleLanguage(),
        });

    } catch (error) {
        console.error(`${MODULE_TITLE} | Ошибка Whispers of Weakness.`, error);

        await rollbackCurseboundTransaction(curseboundTransaction);
        await rollbackWhispersEffectTransaction(whispersTransaction);

        const rollbackPayload = {
            requestId,
            targetTokenUuid: targetToken.uuid,
            sourceActorUuid: sourceActor.uuid,
            immunityItemId: targetPreparation.immunityItemId,
        };

        try {
                await executeAuthorityAsGM(
                    "rollbackWhispersTarget",
                    rollbackPayload
                );
            } catch (rollbackError) {
                console.error(
                    `${MODULE_TITLE} | Не удалось откатить иммунитет Whispers of Weakness.`,
                    rollbackError
                );
            }

        ui.notifications.error(
            localizeModule("whispers.genericError")
        );
    }
}

/**
 * Ведущий читает скрытые характеристики цели и резервирует применение,
 * сразу создавая персональный суточный иммунитет.
 */
async function prepareWhispersTargetApplication({
    requestId,
    requestingUserId,
    sourceTokenUuid,
    targetTokenUuid,
    language,
}) {
    language = normalizeModuleLanguage(language);

    const requestingUser = game.users.get(requestingUserId);
    const sourceToken = await resolveTokenUuid(sourceTokenUuid);
    const targetToken = await resolveTokenUuid(targetTokenUuid);
    const sourceActor = sourceToken?.actor ?? null;
    const targetActor = targetToken?.actor ?? null;

    if (
        !requestingUser?.active ||
        sourceToken?.documentName !== "Token" ||
        targetToken?.documentName !== "Token" ||
        sourceActor?.documentName !== "Actor" ||
        targetActor?.documentName !== "Actor"
    ) {
        return {
            ok: false,
            code: "invalid-documents",
            message: localizeModule(
                "whispers.requestDocumentsMissing",
                {},
                language
            ),
        };
    }

    if (!userOwnsActor(sourceActor, requestingUser)) {
        return {
            ok: false,
            code: "permission",
            message: localizeModule(
                "whispers.requestPermission",
                {},
                language
            ),
        };
    }

    if (!hasWhispersOfWeaknessFeat(sourceActor)) {
        return {
            ok: false,
            code: "feat-missing",
            message: localizeModule(
                "whispers.prepareFailed",
                {},
                language
            ),
        };
    }

    const curseboundStatus = getCurseboundStatus(sourceActor);
    if (curseboundStatus.current >= curseboundStatus.maximum) {
        return {
            ok: false,
            code: "cursebound-maximum",
            message: localizeModule(
                "whispers.prepareFailed",
                {},
                language
            ),
        };
    }

    const sourceScene = sourceToken.parent ?? null;
    const targetScene = targetToken.parent ?? null;
    const sourceTokenObject = sourceToken.object ?? null;
    const targetTokenObject = targetToken.object ?? null;
    const targetIsCurrent =
        requestingUser.targets?.has?.(targetTokenObject) === true;

    if (
        sourceScene?.documentName !== "Scene" ||
        targetScene !== sourceScene ||
        requestingUser.viewedScene !== sourceScene.id ||
        canvas?.scene?.id !== sourceScene.id ||
        sourceScene.tokens?.get(sourceToken.id) !== sourceToken ||
        sourceScene.tokens?.get(targetToken.id) !== targetToken ||
        !sourceTokenObject ||
        !targetTokenObject ||
        targetToken.hidden ||
        !targetIsCurrent
    ) {
        return {
            ok: false,
            code: "invalid-target",
            message: localizeModule(
                "whispers.prepareFailed",
                {},
                language
            ),
        };
    }

    const distance = measureTokenDistance(
        sourceTokenObject,
        targetTokenObject
    );
    if (!Number.isFinite(distance) || distance > 60) {
        return {
            ok: false,
            code: "out-of-range",
            message: localizeModule(
                "whispers.prepareFailed",
                {},
                language
            ),
        };
    }

    const existingImmunities = targetActor.items.filter((item) => {
        const flag = item.getFlag(MODULE_ID, "whispersOfWeaknessImmunity");
        return (
            item.type === "effect" &&
            flag?.feature === WHISPERS_FEATURE_ID &&
            flag?.sourceActorUuid === sourceActor.uuid
        );
    });

    const activeImmunity = existingImmunities.find((item) => !item.isExpired);
    if (activeImmunity) {
        return {
            ok: false,
            code: "immune",
            message: localizeModule(
                "whispers.requestImmune",
                {},
                language
            ),
        };
    }

    const expiredIds = existingImmunities
        .filter((item) => item.isExpired)
        .map((item) => item.id);

    const weaknessTypes = getTargetWeaknessTypes(targetActor);
    const lowestSave = chooseRandomLowestSave(targetActor);

    if (!lowestSave) {
        return {
            ok: false,
            code: "saves-unavailable",
            message: localizeModule(
                "whispers.savesUnavailable",
                {},
                language
            ),
        };
    }

    if (expiredIds.length > 0) {
        await targetActor.deleteEmbeddedDocuments("Item", expiredIds);
    }

    const [immunity] = await targetActor.createEmbeddedDocuments("Item", [
        createWhispersImmunitySource({
            requestId,
            sourceActor,
            sourceToken,
            targetActor,
            targetToken,
            language,
        }),
    ]);

    if (!immunity) {
        return {
            ok: false,
            code: "immunity-create-failed",
            message: localizeModule(
                "whispers.immunityCreateFailed",
                {},
                language
            ),
        };
    }

    return {
        ok: true,
        weaknessTypes,
        lowestSave,
        immunityItemId: immunity.id,
    };
}

async function rollbackWhispersTargetApplication({
    requestId,
    requestingUserId,
    targetTokenUuid,
    sourceActorUuid,
    immunityItemId,
}) {
    const requestingUser = game.users.get(requestingUserId);
    const sourceActor = await fromUuid(sourceActorUuid);
    const targetToken = await resolveTokenUuid(targetTokenUuid);
    const targetActor = targetToken?.actor ?? null;
    if (
        !requestingUser?.active ||
        sourceActor?.documentName !== "Actor" ||
        !userOwnsActor(sourceActor, requestingUser) ||
        !targetActor
    ) {
        return { ok: false };
    }

    const immunity = targetActor.items.find((item) => {
        const flag = item.getFlag(MODULE_ID, "whispersOfWeaknessImmunity");
        return (
            item.id === immunityItemId &&
            flag?.feature === WHISPERS_FEATURE_ID &&
            flag?.sourceActorUuid === sourceActorUuid &&
            flag?.requestId === requestId
        );
    });

    if (immunity) {
        await immunity.delete();
    }

    return { ok: true };
}

function createWhispersImmunitySource({
    requestId,
    sourceActor,
    sourceToken,
    targetActor,
    targetToken,
    language,
}) {
    language = normalizeModuleLanguage(language);
    return {
        name: localizeModule("whispers.immunityName", {}, language),
        type: "effect",
        img: WHISPERS_ICON,
        system: {
            description: {
                value: localizeModule(
                    "whispers.immunityDescription",
                    {},
                    language
                ),
                gm: "",
            },
            rules: [],
            slug: WHISPERS_IMMUNITY_SLUG,
            level: { value: 1 },
            traits: {
                value: ["cursebound", "divine"],
                otherTags: [],
            },
            duration: {
                value: 1,
                unit: "days",
                expiry: "turn-start",
                sustained: false,
            },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                language,
                whispersOfWeaknessImmunity: {
                    feature: WHISPERS_FEATURE_ID,
                    requestId,
                    sourceActorUuid: sourceActor.uuid,
                    sourceTokenUuid: sourceToken.uuid,
                    targetActorUuid: targetActor.uuid,
                    targetTokenUuid: targetToken.uuid,
                    appliedAt: Number(game.time?.worldTime ?? 0),
                },
            },
        },
    };
}

/**
 * Копирует штатный системный эффект на пользователя. Существующие старые
 * копии удаляются только после полного успеха транзакции.
 */
async function applyWhispersEffectToSource({
    sourceActor,
    sourceToken,
    targetActor,
    targetToken,
    template,
}) {
    const oldEffects = sourceActor.items.filter((item) => {
        const slug = getItemSlug(item);
        const sourceId = item.sourceId ?? item._stats?.compendiumSource ?? null;
        return (
            item.type === "effect" &&
            (
                sourceId === template.uuid ||
                WHISPERS_EFFECT_SLUGS.includes(slug) ||
                WHISPERS_EFFECT_NAMES.includes(item.name)
            )
        );
    });

    const source = template.toObject();
    delete source._id;

    source._stats = {
        ...(source._stats ?? {}),
        compendiumSource: template.uuid,
    };

    source.flags = foundry.utils.mergeObject(
        source.flags ?? {},
        {
            [MODULE_ID]: {
                whispersOfWeakness: {
                    feature: WHISPERS_FEATURE_ID,
                    sourceActorUuid: sourceActor.uuid,
                    sourceTokenUuid: sourceToken.uuid,
                    targetActorUuid: targetActor.uuid,
                    targetTokenUuid: targetToken.uuid,
                },
            },
        },
        { inplace: false }
    );

    const [created] = await sourceActor.createEmbeddedDocuments("Item", [source]);
    if (!created) {
        throw new Error("PF2e не создала Effect: Whispers of Weakness.");
    }

    return {
        actor: sourceActor,
        createdItemId: created.id,
        oldItemIds: oldEffects.map((item) => item.id),
    };
}

async function finalizeWhispersEffectTransaction(transaction) {
    if (!transaction?.actor || transaction.oldItemIds.length === 0) return;

    const deletable = transaction.oldItemIds.filter(
        (id) => id !== transaction.createdItemId && transaction.actor.items.has(id)
    );

    if (deletable.length > 0) {
        await transaction.actor.deleteEmbeddedDocuments("Item", deletable);
    }
}

async function rollbackWhispersEffectTransaction(transaction) {
    if (!transaction?.actor || !transaction.createdItemId) return;
    if (transaction.actor.items.has(transaction.createdItemId)) {
        await transaction.actor.deleteEmbeddedDocuments("Item", [
            transaction.createdItemId,
        ]);
    }
}

/**
 * Повышает штатный Cursebound на одну ступень либо создаёт его со значением 1.
 */
async function increaseCursebound({ actor, template }) {
    const status = getCurseboundStatus(actor);
    const existing = status.item;
    const maximum = status.maximum;

    if (status.current >= maximum) {
        throw new Error(
            `Cursebound уже достиг максимума ${maximum} для уровня персонажа.`
        );
    }

    if (existing) {
        const valuePath = getCurseboundValuePath(existing);
        const next = Math.min(maximum, status.current + 1);

        await existing.update({
            [valuePath]: next,
        });

        return {
            actor,
            mode: "updated",
            itemId: existing.id,
            previousValue: status.current,
            valuePath,
        };
    }

    const source = template.toObject();
    delete source._id;

    source._stats = {
        ...(source._stats ?? {}),
        compendiumSource: template.uuid,
    };

    source.system = foundry.utils.deepClone(source.system ?? {});

    const valuePath =
        source.type === "condition" ||
        source.system?.value?.isValued !== undefined ||
        source.system?.value?.value !== undefined
            ? "system.value.value"
            : "system.badge.value";

    if (valuePath === "system.value.value") {
        source.system.value = {
            ...(source.system.value ?? {}),
            value: 1,
        };
    } else {
        source.system.badge = {
            ...(source.system.badge ?? {}),
            value: 1,
        };
    }

    const [created] = await actor.createEmbeddedDocuments("Item", [source]);
    if (!created) {
        throw new Error("PF2e не создала Cursebound.");
    }

    return {
        actor,
        mode: "created",
        itemId: created.id,
        previousValue: 0,
        valuePath,
    };
}

function getCurseboundStatus(actor) {
    const item = findCurseboundItem(actor);
    const current = item ? getCurseboundValue(item, actor) : 0;
    const maximum = getCurseboundMaximumForActor(actor);

    return {
        item,
        current,
        maximum,
        actorLevel: getActorLevel(actor),
    };
}

function findCurseboundItem(actor) {
    return (
        actor?.items?.find((item) => {
            const slug = getItemSlug(item);
            return (
                CURSEBOUND_SLUGS.includes(slug) ||
                CURSEBOUND_NAMES.includes(item.name)
            );
        }) ?? null
    );
}

function getActorLevel(actor) {
    const candidates = [
        actor?.level,
        actor?.system?.details?.level?.value,
        actor?.system?.details?.level,
        actor?.system?.level?.value,
        actor?.system?.level,
    ];

    for (const candidate of candidates) {
        const level = Number(candidate);
        if (Number.isFinite(level) && level >= 0) return level;
    }

    return 1;
}

function getCurseboundMaximumForActor(actor) {
    const level = getActorLevel(actor);

    if (level <= 10) return 2;
    if (level <= 16) return 3;
    return 4;
}

function getCurseboundValuePath(item) {
    if (
        item.type === "condition" ||
        item.system?.value?.isValued !== undefined ||
        item.system?.value?.value !== undefined
    ) {
        return "system.value.value";
    }

    return "system.badge.value";
}

function getCurseboundValue(item, actor) {
    const candidates = [
        item.system?.value?.value,
        item.value,
        item.system?.badge?.value,
        actor.conditions?.cursebound?.value,
        actor.conditions?.get?.("cursebound")?.value,
    ];

    for (const candidate of candidates) {
        const number = Number(candidate);
        if (Number.isFinite(number) && number >= 0) return number;
    }

    return 1;
}

async function rollbackCurseboundTransaction(transaction) {
    if (!transaction?.actor || !transaction.itemId) return;

    const item = transaction.actor.items.get(transaction.itemId);
    if (!item) return;

    if (transaction.mode === "created") {
        await item.delete();
    } else if (transaction.mode === "updated") {
        await item.update({
            [transaction.valuePath ?? getCurseboundValuePath(item)]:
                transaction.previousValue,
        });
    }
}

function getTargetWeaknessTypes(actor) {
    const raw =
        actor.system?.attributes?.weaknesses ??
        actor.attributes?.weaknesses ??
        [];

    const weaknesses = Array.isArray(raw) ? raw : Array.from(raw ?? []);
    const types = weaknesses
        .map((entry) => {
            if (typeof entry === "string") return entry;

            const type =
                entry?.type ??
                entry?.slug ??
                entry?.name ??
                entry?.label ??
                null;

            if (type === "custom") {
                return (
                    entry?.custom?.label ??
                    entry?.custom ??
                    entry?.label ??
                    "custom"
                );
            }

            return type;
        })
        .filter((type) => typeof type === "string" && type.trim().length > 0)
        .map((type) => type.trim());

    return Array.from(new Set(types));
}

function chooseRandomLowestSave(actor) {
    const saves = ["fortitude", "reflex", "will"]
        .map((key) => ({
            key,
            modifier: getSaveModifier(actor, key),
        }))
        .filter((save) => Number.isFinite(save.modifier));

    if (saves.length === 0) return null;

    const minimum = Math.min(...saves.map((save) => save.modifier));
    const tied = saves.filter((save) => save.modifier === minimum);

    return tied[Math.floor(Math.random() * tied.length)]?.key ?? null;
}

function getSaveModifier(actor, key) {
    const candidates = [
        actor.saves?.[key]?.mod,
        actor.saves?.[key]?.modifier,
        actor.system?.saves?.[key]?.mod,
        actor.system?.saves?.[key]?.value,
    ];

    for (const candidate of candidates) {
        const number = Number(candidate);
        if (Number.isFinite(number)) return number;
    }

    return Number.NaN;
}

async function postWhispersOfWeaknessChat({
    sourceActor,
    sourceToken,
    weaknessTypes,
    lowestSave,
    language,
}) {
    language = normalizeModuleLanguage(language);
    const weaknessText =
        weaknessTypes.length > 0
            ? (
                  await Promise.all(
                      weaknessTypes.map((type) =>
                          localizeWeaknessTypeForChat(type, language)
                      )
                  )
              )
                  .map(escapeHtml)
                  .join(", ")
            : await localizeChatForFoundryLanguage(
                  "whispers.weaknessesNone",
                  {},
                  language
              );

    const saveLabel = ["fortitude", "reflex", "will"].includes(lowestSave)
        ? await localizeChatForFoundryLanguage(
              `whispers.save.${lowestSave}`,
              {},
              language
          )
        : await localizeChatForFoundryLanguage(
              "whispers.saveUnknown",
              {},
              language
          );

    const content = await localizeChatForFoundryLanguage(
        "whispers.chat",
        { weaknesses: weaknessText, save: escapeHtml(saveLabel) },
        language
    );

    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({
            actor: sourceActor,
            token: sourceToken,
        }),
        content,
        flags: {
            [MODULE_ID]: { language },
        },
    });
}

async function localizeWeaknessTypeForChat(type, language) {
    const normalized = String(type ?? "").trim();
    const key = `whispers.weaknessType.${normalized}`;
    const localized = await localizeChatForFoundryLanguage(
        key,
        {},
        language
    );
    if (localized !== `${I18N_PREFIX}.${key}`) return localized;
    return normalized
        .replaceAll("-", " ")
        .replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
}

function confirmWhispersOfWeakness() {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) {
        ui.notifications.error(
            localizeModule("common.dialogUnavailable")
        );
        return Promise.resolve(false);
    }

    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        new DialogClass({
            title: localizeModule("whispers.title"),
            content: localizeModule("whispers.confirmPrompt"),
            buttons: {
                yes: {
                    icon: '<i class="fa-solid fa-check"></i>',
                    label: localizeModule("common.yes"),
                    callback: () => finish(true),
                },
                no: {
                    icon: '<i class="fa-solid fa-xmark"></i>',
                    label: localizeModule("common.no"),
                    callback: () => finish(false),
                },
            },
            default: "yes",
            close: () => finish(false),
        }).render(true);
    });
}

/**
 * Ищет штатный PF2e Item по стабильному slug и резервно по названию.
 * UUID не зашивается в модуль, поэтому обновление локализации не ломает поиск.
 */
async function findPf2eSystemItem({
    cacheKey,
    preferredCollections = [],
    names = [],
    slugs = [],
    types = [],
}) {
    const cached = systemItemCache.get(cacheKey);
    if (cached) return cached;

    const preferred = preferredCollections
        .map((collection) => game.packs.get(collection))
        .filter(Boolean);

    const other = game.packs.filter(
        (pack) =>
            pack.documentName === "Item" &&
            pack.metadata?.packageName === "pf2e" &&
            !preferred.includes(pack)
    );

    const packs = [...preferred, ...other];
    const normalizedNames = names.map((name) => name.toLocaleLowerCase());
    const normalizedSlugs = slugs.map((slug) => slug.toLocaleLowerCase());

    for (const pack of packs) {
        if (pack.documentName !== "Item") continue;

        let index;
        try {
            index = await pack.getIndex({ fields: ["system.slug", "type"] });
        } catch (error) {
            log("Не удалось прочитать индекс сборника PF2e.", {
                collection: pack.collection,
                error,
            });
            continue;
        }

        const entry = index.find((candidate) => {
            const candidateType = String(candidate.type ?? "");
            if (types.length > 0 && !types.includes(candidateType)) return false;

            const name = String(candidate.name ?? "").toLocaleLowerCase();
            const slug = String(candidate.system?.slug ?? "").toLocaleLowerCase();

            return normalizedNames.includes(name) || normalizedSlugs.includes(slug);
        });

        if (!entry) continue;

        const document = await pack.getDocument(entry._id);
        if (document) {
            systemItemCache.set(cacheKey, document);
            return document;
        }
    }

    return null;
}

function getItemSlug(item) {
    return String(item?.slug ?? item?.system?.slug ?? "").toLocaleLowerCase();
}

async function resolveTokenUuid(uuid) {
    const document = await fromUuid(uuid);
    if (document?.documentName === "Token") return document;
    if (document?.document?.documentName === "Token") return document.document;
    return null;
}

async function ensureMacroCompendium() {
    const pack = game.packs.get(MACRO_PACK_ID);

    if (!pack) {
        console.error(`${MODULE_TITLE} | Не найден сборник ${MACRO_PACK_ID}.`);
        ui.notifications.error(
            localizeModule("common.packMissing", {
                pack: "Oleg's QoL Macros",
            })
        );
        return;
    }

    const sources = [
        getWhispersMacroSource(),
        getOracularMacroSource(),
        getGuidingShotMacroSource(),
        getCombatActionsMacroSource(),
        getSkillNotebookMacroSource(),
        getSkillNotebookAutomatedMacroSource(),
        getQuickDamageMacroSource(),
    ];

    const index = await pack.getIndex();
    const missingSources = sources.filter((source) => {
        return !(
            index.get(source._id) ??
            index.find((entry) => entry.name === source.name)
        );
    });

    // Stable IDs identify module-owned Macro documents. This deliberately
    // changes only the requested image field, preserving all other data.
    const iconSources = [
        getWhispersMacroSource(),
        getOracularMacroSource(),
        getQuickDamageMacroSource(),
    ];
    const iconUpdates = [];
    for (const source of iconSources) {
        const macro = await pack.getDocument(source._id);
        if (macro?.img !== source.img) iconUpdates.push({ macro, source });
    }

    if (missingSources.length === 0 && iconUpdates.length === 0) return;

    const wasLocked = pack.locked;

    try {
        if (wasLocked) await pack.configure({ locked: false });

        for (const source of missingSources) {
            await pack.documentClass.create(source, {
                pack: MACRO_PACK_ID,
                keepId: true,
            });
        }

        for (const { macro, source } of iconUpdates) {
            if (macro) {
                await macro.update({ img: source.img });
            }
        }

        await pack.getIndex();

        if (missingSources.length > 0 || iconUpdates.length > 0) console.info(
            `${MODULE_TITLE} | Недостающие макросы восстановлены в сборнике.`
        );
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Не удалось восстановить макросы в сборнике.`,
            error
        );
        ui.notifications.error(
            localizeModule("common.packRestoreFailed", {
                pack: "Oleg's QoL Macros",
            })
        );
    } finally {
        if (wasLocked && !pack.locked) {
            await pack.configure({ locked: true });
        }
    }
}

function getWhispersMacroSource() {
    return {
        _id: WHISPERS_MACRO_ID,
        name: WHISPERS_MACRO_NAME,
        type: "script",
        img: WHISPERS_MACRO_ICON,
        command:
            `game.modules.get("${MODULE_ID}")?.api?.useWhispersOfWeakness();`,
        scope: "global",
        ownership: {
            default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER,
        },
        flags: {},
    };
}

function getOracularMacroSource() {
    return {
        _id: ORACULAR_MACRO_ID,
        name: ORACULAR_MACRO_NAME,
        type: "script",
        img: ORACULAR_ICON,
        command:
            `game.modules.get("${MODULE_ID}")?.api?.useOracularWarning();`,
        scope: "global",
        ownership: {
            default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER,
        },
        flags: {},
    };
}

function getGuidingShotMacroSource() {
    return {
        _id: GUIDING_SHOT_MACRO_ID,
        name: GUIDING_SHOT_MACRO_NAME,
        type: "script",
        img: GUIDING_SHOT_ICON,
        command:
            `game.modules.get("${MODULE_ID}")?.api?.useGuidingShot({ event });`,
        scope: "global",
        ownership: {
            default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER,
        },
        flags: {},
    };
}

function getCombatActionsMacroSource() {
    return {
        _id: COMBAT_ACTIONS_MACRO_ID,
        name: COMBAT_ACTIONS_MACRO_NAME,
        type: "script",
        img: COMBAT_ACTIONS_ICON,
        command:
            `game.modules.get("${MODULE_ID}")?.api?.openCombatActions({ event });`,
        scope: "global",
        ownership: {
            default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER,
        },
        flags: {},
    };
}

function getSkillNotebookMacroSource() {
    return {
        _id: SKILL_NOTEBOOK_MACRO_ID,
        name: SKILL_NOTEBOOK_MACRO_NAME,
        type: "script",
        img: SKILL_NOTEBOOK_ICON,
        command:
            `game.modules.get("${MODULE_ID}")?.api?.openSkillNotebook();`,
        scope: "global",
        ownership: {
            default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER,
        },
        flags: {},
    };
}

function getSkillNotebookAutomatedMacroSource() {
    return {
        _id: SKILL_NOTEBOOK_AUTOMATED_MACRO_ID,
        name: SKILL_NOTEBOOK_AUTOMATED_MACRO_NAME,
        type: "script",
        img: SKILL_NOTEBOOK_AUTOMATED_ICON,
        command:
            `game.modules.get("${MODULE_ID}")?.api?.openSkillNotebookAutomated();`,
        scope: "global",
        ownership: {
            default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER,
        },
        flags: {},
    };
}

/**
 * Удаляет только автоматически созданный мировой макрос прошлой сборки.
 * Импортированные игроками копии с новым названием не затрагиваются.
 */
async function removeLegacyWhispersWorldMacro() {
    const generatedCommand =
        `game.modules.get("${MODULE_ID}")?.api?.useWhispersOfWeakness();`;

    const macros = game.macros.filter((macro) => {
        if (macro.type !== "script") return false;

        return (
            macro.name === LEGACY_WHISPERS_MACRO_NAME &&
            String(macro.command ?? "").trim() === generatedCommand
        );
    });

    for (const macro of macros) {
        await macro.delete();
        console.info(
            `${MODULE_TITLE} | Удалён устаревший мировой макрос «${macro.name}».`
        );
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function stampOlegsQolChatLanguage(message, _data, _options, userId) {
    if (userId !== game.user.id) return;

    const contextType = message?.flags?.pf2e?.context?.type ?? null;
    if (
        !["attack-roll", "spell-cast", "saving-throw"].includes(contextType)
    ) {
        return;
    }

    message.updateSource({
        [`flags.${MODULE_ID}.language`]: getModuleLanguage(),
    });
}



/**
 * Автоматически обрабатывает результат спасброска, сделанного кнопкой из
 * карточки Bloodspray Curse.
 *
 * Обработку выполняет активный ведущий. Если ведущего нет, её может выполнить
 * автор броска, только когда у него есть права на актёра спасброска.
 */
function handleBloodspraySavingThrowMessage(message, _options, userId) {
    cleanupPendingBloodsprayCasts();

    const contextType =
        message?.flags?.pf2e?.context?.type ?? null;

    if (contextType === "spell-cast") {
        try {
            registerPendingBloodsprayCast(message);
        } catch (error) {
            errorBloodsprayRecognition(
                message,
                "не удалось зарегистрировать карточку spell-cast.",
                error
            );
        }
        return;
    }

    if (contextType !== "saving-throw") return;
    if (processingBloodspraySaveMessages.has(message.id)) return;
    if (processedBloodspraySaveMessages.has(message.id)) return;

    const recognition = inspectBloodsprayRecognition(message);
    if (!recognition?.candidate) return;

    const targetActor = message.speakerActor ?? null;
    const activeGM = game.users.activeGM ?? null;
    const isExecutor = activeGM
        ? activeGM === game.user
        : userId === game.user.id &&
          targetActor?.canUserModify(game.user, "update") === true;

    if (!isExecutor) return;

    processingBloodspraySaveMessages.add(message.id);

    window.setTimeout(async () => {
        try {
            const success = await processBloodspraySavingThrowMessage(message);
            if (success) {
                processedBloodspraySaveMessages.add(message.id);
            }
        } catch (error) {
            console.error(
                `${MODULE_TITLE} | Ошибка автоматического применения Bloodspray Curse.`,
                error
            );

            ui.notifications.error(
                localizeModule(
                    "bloodspray.automaticError",
                    {},
                    getMessageModuleLanguage(message)
                )
            );
        } finally {
            processingBloodspraySaveMessages.delete(message.id);
        }
    }, 0);
}

function isBloodspraySavingThrowMessage(message) {
    return Boolean(inspectBloodsprayRecognition(message)?.candidate);
}

function debugBloodsprayRecognition(message, reason, details = {}) {
    log(`Bloodspray Curse: ${reason}`, {
        messageId: message?.id ?? null,
        ...details,
    });
}

function warnBloodsprayRecognition(message, reason, details = {}) {
    console.warn(`${MODULE_TITLE} | Bloodspray Curse: ${reason}`, {
        messageId: message?.id ?? null,
        ...details,
    });
}

function errorBloodsprayRecognition(message, reason, error, details = {}) {
    console.error(`${MODULE_TITLE} | Bloodspray Curse: ${reason}`, error, {
        messageId: message?.id ?? null,
        ...details,
    });
}

function bloodsprayMessageTimestamp(message) {
    const timestamp = Number(
        message?.timestamp ??
        message?._source?.timestamp
    );

    return Number.isFinite(timestamp) && timestamp > 0
        ? timestamp
        : Date.now();
}

function bloodsprayReferenceId(value) {
    const reference = String(value ?? "").trim();
    if (!reference) return null;
    return reference.split(".").at(-1) || null;
}

function emptyBloodsprayTargetReferences() {
    return {
        actorUuids: [],
        actorIds: [],
        tokenUuids: [],
        tokenIds: [],
    };
}

function addBloodsprayReference(uuids, ids, value) {
    const uuid =
        typeof value === "string"
            ? value.trim()
            : String(value?.uuid ?? "").trim();
    const id =
        typeof value === "string" && !value.includes(".")
            ? value.trim()
            : String(value?.id ?? bloodsprayReferenceId(uuid) ?? "").trim();

    if (uuid && uuid.includes(".") && !uuids.includes(uuid)) {
        uuids.push(uuid);
    }
    if (id && !ids.includes(id)) {
        ids.push(id);
    }
}

function collectBloodsprayTargetReferences(
    message,
    { includeSpeaker = false } = {}
) {
    const references = emptyBloodsprayTargetReferences();
    const pf2eFlags = message?.flags?.pf2e ?? {};
    const context = pf2eFlags.context ?? {};
    const targetEntries = [
        context.target,
        pf2eFlags.target,
        ...(Array.isArray(context.targets) ? context.targets : []),
        ...(Array.isArray(pf2eFlags.targets) ? pf2eFlags.targets : []),
    ].filter(Boolean);

    for (const target of targetEntries) {
        addBloodsprayReference(
            references.actorUuids,
            references.actorIds,
            target?.actor
        );
        addBloodsprayReference(
            references.tokenUuids,
            references.tokenIds,
            target?.token
        );
    }

    const resolvedTarget = message?.target ?? null;
    addBloodsprayReference(
        references.actorUuids,
        references.actorIds,
        resolvedTarget?.actor
    );
    addBloodsprayReference(
        references.tokenUuids,
        references.tokenIds,
        resolvedTarget?.token
    );

    if (includeSpeaker) {
        addBloodsprayReference(
            references.actorUuids,
            references.actorIds,
            message?.speakerActor
        );
        addBloodsprayReference(
            references.tokenUuids,
            references.tokenIds,
            message?.token
        );
        addBloodsprayReference(
            references.actorUuids,
            references.actorIds,
            context.actor
        );
        addBloodsprayReference(
            references.tokenUuids,
            references.tokenIds,
            context.token
        );
    }

    return references;
}

function hasBloodsprayTargetReferences(references) {
    return Object.values(references ?? {}).some(
        (values) => Array.isArray(values) && values.length > 0
    );
}

function bloodsprayTargetReferencesOverlap(left, right) {
    return [
        "actorUuids",
        "actorIds",
        "tokenUuids",
        "tokenIds",
    ].some((key) => {
        const rightValues = new Set(right?.[key] ?? []);
        return (left?.[key] ?? []).some((value) => rightValues.has(value));
    });
}

function cleanupPendingBloodsprayCasts(now = Date.now()) {
    for (const [messageId, pendingCast] of pendingBloodsprayCasts) {
        if (
            now - pendingCast.registeredAt >=
            BLOODSPRAY_PENDING_CAST_TTL_MS
        ) {
            pendingBloodsprayCasts.delete(messageId);
        }
    }
}

function registerPendingBloodsprayCast(message) {
    if (
        message?.flags?.pf2e?.context?.type !== "spell-cast" ||
        !message?.id
    ) {
        return null;
    }

    const origin = message.flags?.pf2e?.origin ?? null;
    const spell =
        message.item ??
        resolveBloodsprayOriginItem(origin);
    if (!isBloodsprayCurseSpell(spell)) return null;

    const casterActorUuid =
        origin?.actor ??
        message.speakerActor?.uuid ??
        null;
    const spellItemUuid =
        origin?.uuid ??
        spell?.uuid ??
        null;
    const registeredAt = Date.now();
    const pendingCast = {
        sourceMessageId: message.id,
        casterActorUuid,
        casterActorId:
            message.speakerActor?.id ??
            bloodsprayReferenceId(casterActorUuid),
        casterTokenUuid: message.token?.uuid ?? null,
        casterTokenId: message.token?.id ?? null,
        spellItemUuid,
        spellItemId:
            spell?.id ??
            bloodsprayReferenceId(spellItemUuid),
        spellSlug: getItemSlug(spell),
        spellName: spell?.name ?? null,
        castRank: getBloodsprayCastRank({
            sourceMessage: message,
        }),
        language: getMessageModuleLanguage(message),
        rollOptions: Array.isArray(origin?.rollOptions)
            ? [...origin.rollOptions]
            : [],
        timestamp: bloodsprayMessageTimestamp(message),
        registeredAt,
        targets: collectBloodsprayTargetReferences(message),
    };

    pendingBloodsprayCasts.set(message.id, pendingCast);
    window.setTimeout(() => {
        const current = pendingBloodsprayCasts.get(message.id);
        if (
            current === pendingCast &&
            Date.now() - current.registeredAt >=
                BLOODSPRAY_PENDING_CAST_TTL_MS
        ) {
            pendingBloodsprayCasts.delete(message.id);
        }
    }, BLOODSPRAY_PENDING_CAST_TTL_MS);

    return pendingCast;
}

async function waitForBloodspraySourceMessage(origin, message) {
    const sourceMessageId = origin?.messageId ?? null;
    if (!sourceMessageId) return null;

    let sourceMessage = game.messages.get(sourceMessageId) ?? null;
    if (sourceMessage) return sourceMessage;

    const delays = [100, 250, 500];
    for (let attempt = 0; attempt < delays.length; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, delays[attempt]));
        sourceMessage = game.messages.get(sourceMessageId) ?? null;
        if (sourceMessage) return sourceMessage;
    }

    debugBloodsprayRecognition(message, "исходное ChatMessage не найдено после повторных попыток.", {
        sourceMessageId,
    });
    return null;
}

async function waitForPendingBloodsprayCast(message) {
    const delays = [100, 250, 500];
    for (const delay of delays) {
        await new Promise((resolve) => window.setTimeout(resolve, delay));
        const recognition = inspectBloodsprayRecognition(message);
        if (
            recognition?.ok ||
            recognition?.reason === "ambiguous-pending-cast"
        ) {
            return recognition;
        }
    }

    return inspectBloodsprayRecognition(message);
}

function bloodspraySlugFromRollOptions(rollOptions) {
    for (const option of rollOptions ?? []) {
        const normalized = String(option ?? "").trim().toLocaleLowerCase();
        const prefix = "origin:item:slug:";
        if (normalized.startsWith(prefix)) {
            return normalized.slice(prefix.length) || null;
        }

        const matchingSlug = BLOODSPRAY_SPELL_SLUGS.find(
            (slug) => normalized === `origin:item:${slug}`
        );
        if (matchingSlug) return matchingSlug;
    }

    return null;
}

function getBloodspraySaveIdentity(message) {
    const origin = message?.flags?.pf2e?.origin ?? null;
    const spell =
        message?.item ??
        resolveBloodsprayOriginItem(origin);
    const rollOptions = Array.isArray(origin?.rollOptions)
        ? origin.rollOptions
        : [];
    const spellItemUuid =
        origin?.uuid ??
        spell?.uuid ??
        null;
    const casterActorUuid = origin?.actor ?? null;
    const spellSlug =
        getItemSlug(spell) ||
        bloodspraySlugFromRollOptions(rollOptions);
    const spellName = spell?.name ?? null;

    return {
        casterActorUuid,
        casterActorId: bloodsprayReferenceId(casterActorUuid),
        spellItemUuid,
        spellItemId:
            spell?.id ??
            bloodsprayReferenceId(spellItemUuid),
        spellSlug,
        spellName,
        castRank: normalizeAutomaticBloodsprayRank(origin?.castRank),
        spell,
        rollOptions,
        targets: collectBloodsprayTargetReferences(message, {
            includeSpeaker: true,
        }),
        isBloodsprayHint:
            isBloodsprayCurseSpell(spell) ||
            BLOODSPRAY_SPELL_SLUGS.includes(spellSlug),
    };
}

function bloodsprayCasterMatch(pendingCast, identity) {
    if (
        pendingCast.casterActorUuid &&
        identity.casterActorUuid
    ) {
        return pendingCast.casterActorUuid === identity.casterActorUuid;
    }

    return Boolean(
        pendingCast.casterActorId &&
        identity.casterActorId &&
        pendingCast.casterActorId === identity.casterActorId
    );
}

function bloodspraySpellMatchScore(pendingCast, identity) {
    if (
        pendingCast.spellItemUuid &&
        identity.spellItemUuid
    ) {
        return pendingCast.spellItemUuid === identity.spellItemUuid
            ? 12
            : 0;
    }

    if (
        pendingCast.spellItemId &&
        identity.spellItemId
    ) {
        return pendingCast.spellItemId === identity.spellItemId
            ? 10
            : 0;
    }

    if (
        pendingCast.spellSlug &&
        identity.spellSlug &&
        pendingCast.spellSlug === identity.spellSlug
    ) {
        return 6;
    }

    if (
        pendingCast.spellName &&
        identity.spellName &&
        pendingCast.spellName.toLocaleLowerCase() ===
            identity.spellName.toLocaleLowerCase()
    ) {
        return 4;
    }

    return 0;
}

function matchPendingBloodsprayCast(message, identity) {
    cleanupPendingBloodsprayCasts();

    const saveTimestamp = bloodsprayMessageTimestamp(message);
    const matches = [];

    for (const pendingCast of pendingBloodsprayCasts.values()) {
        const age = saveTimestamp - pendingCast.timestamp;
        if (
            age < 0 ||
            age > BLOODSPRAY_PENDING_MATCH_WINDOW_MS ||
            !bloodsprayCasterMatch(pendingCast, identity)
        ) {
            continue;
        }

        const spellScore =
            bloodspraySpellMatchScore(pendingCast, identity);
        if (!spellScore) continue;

        if (
            pendingCast.castRank !== null &&
            identity.castRank !== null &&
            pendingCast.castRank !== identity.castRank
        ) {
            continue;
        }

        const pendingHasTargets =
            hasBloodsprayTargetReferences(pendingCast.targets);
        const saveHasTargets =
            hasBloodsprayTargetReferences(identity.targets);
        const targetMatch =
            pendingHasTargets &&
            saveHasTargets &&
            bloodsprayTargetReferencesOverlap(
                pendingCast.targets,
                identity.targets
            );
        if (
            pendingHasTargets &&
            saveHasTargets &&
            !targetMatch
        ) {
            continue;
        }

        matches.push({
            pendingCast,
            age,
            score:
                spellScore +
                (pendingCast.casterActorUuid ===
                identity.casterActorUuid
                    ? 8
                    : 6) +
                (pendingCast.castRank !== null &&
                pendingCast.castRank === identity.castRank
                    ? 4
                    : 0) +
                (targetMatch ? 6 : 0),
        });
    }

    matches.sort(
        (left, right) =>
            right.score - left.score ||
            left.age - right.age
    );

    const best = matches[0] ?? null;
    const next = matches[1] ?? null;
    const ambiguous = Boolean(
        best &&
        next &&
        best.score === next.score &&
        best.age === next.age
    );

    return {
        pendingCast: ambiguous
            ? null
            : best?.pendingCast ?? null,
        ambiguous,
        matchCount: matches.length,
    };
}

function inspectBloodsprayRecognition(message) {
    const context = message?.flags?.pf2e?.context ?? null;
    if (context?.type !== "saving-throw") {
        return { ok: false, candidate: false, reason: "not-saving-throw" };
    }

    const origin = message?.flags?.pf2e?.origin ?? null;
    if (origin?.type && origin.type !== "spell") {
        return { ok: false, candidate: false, reason: "origin-not-spell" };
    }

    const identity = getBloodspraySaveIdentity(message);
    let sourceMessage = null;
    let sourceMessageId = origin?.messageId ?? null;
    let pendingCast = null;
    let spell = null;
    let matchMethod = null;

    if (sourceMessageId) {
        sourceMessage = game.messages.get(sourceMessageId) ?? null;
        if (!sourceMessage) {
            return {
                ok: false,
                candidate: identity.isBloodsprayHint,
                reason: "source-message-not-yet-available",
                context,
                origin,
                identity,
                sourceMessageId,
                matchMethod: "direct-message-id",
            };
        }

        if (
            sourceMessage.flags?.pf2e?.context?.type !==
            "spell-cast"
        ) {
            return {
                ok: false,
                candidate: identity.isBloodsprayHint,
                reason: "source-message-not-spell-cast",
                context,
                origin,
                identity,
                sourceMessage,
                sourceMessageId,
                matchMethod: "direct-message-id",
            };
        }

        const sourceOrigin =
            sourceMessage.flags?.pf2e?.origin ?? null;
        spell =
            sourceMessage.item ??
            resolveBloodsprayOriginItem(sourceOrigin);
        if (!isBloodsprayCurseSpell(spell)) {
            return {
                ok: false,
                candidate: identity.isBloodsprayHint,
                reason: spell
                    ? "source-spell-not-bloodspray"
                    : "missing-source-spell",
                context,
                origin,
                identity,
                sourceMessage,
                sourceMessageId,
                matchMethod: "direct-message-id",
            };
        }

        pendingCast =
            pendingBloodsprayCasts.get(sourceMessageId) ??
            registerPendingBloodsprayCast(sourceMessage);
        matchMethod = "direct-message-id";
    } else {
        const match = matchPendingBloodsprayCast(message, identity);
        if (match.ambiguous) {
            return {
                ok: false,
                candidate: true,
                reason: "ambiguous-pending-cast",
                context,
                origin,
                identity,
                matchCount: match.matchCount,
                matchMethod: "pending-cast",
            };
        }

        pendingCast = match.pendingCast;
        if (!pendingCast) {
            return {
                ok: false,
                candidate: identity.isBloodsprayHint,
                reason: "pending-cast-not-found",
                context,
                origin,
                identity,
                matchCount: match.matchCount,
                matchMethod: "pending-cast",
            };
        }

        sourceMessageId = pendingCast.sourceMessageId;
        sourceMessage =
            game.messages.get(sourceMessageId) ?? null;
        spell =
            identity.spell ??
            sourceMessage?.item ??
            null;
        matchMethod = "pending-cast";
    }

    const outcome = normalizeBloodspraySaveOutcome(
        context.outcome ??
        degreeOfSuccessStringFromRoll(message?.rolls?.[0])
    );
    if (!outcome) {
        return {
            ok: false,
            candidate: true,
            reason: "missing-outcome",
            context,
            origin,
            identity,
            sourceMessage,
            sourceMessageId,
            pendingCast,
            spell,
            matchMethod,
        };
    }

    return {
        ok: true,
        candidate: true,
        reason: null,
        context,
        origin,
        identity,
        sourceMessage,
        sourceMessageId,
        pendingCast,
        spell,
        outcome,
        matchMethod,
    };
}

function isBloodsprayCurseSpell(item) {
    if (!item || item.type !== "spell") return false;

    const slug = getItemSlug(item);
    const name = String(item.name ?? "")
        .trim()
        .toLocaleLowerCase();

    return (
        BLOODSPRAY_SPELL_SLUGS.includes(slug) ||
        BLOODSPRAY_SPELL_NAMES.some(
            (spellName) =>
                spellName.toLocaleLowerCase() === name
        )
    );
}

function resolveBloodsprayOriginItem(origin) {
    const uuid = String(origin?.uuid ?? "");
    if (!uuid || uuid.startsWith("Compendium.")) return null;

    try {
        return fromUuidSync(uuid);
    } catch (_error) {
        return null;
    }
}

function summarizeBloodsprayOrigin(origin) {
    const rollOptions = Array.isArray(origin?.rollOptions)
        ? origin.rollOptions
            .map((option) => String(option))
            .filter(
                (option) =>
                    option.includes("bloodspray") ||
                    option.includes("blood-spray") ||
                    option.startsWith("origin:item:")
            )
            .slice(0, 20)
        : [];

    return {
        messageId: origin?.messageId ?? null,
        actor: origin?.actor ?? null,
        uuid: origin?.uuid ?? null,
        type: origin?.type ?? null,
        castRank: origin?.castRank ?? null,
        rollOptions,
    };
}

function debugBloodspraySaveDiagnostic(
    message,
    recognition,
    {
        castRank = null,
        reason = null,
    } = {}
) {
    const origin =
        recognition?.origin ??
        message?.flags?.pf2e?.origin ??
        null;
    const context =
        recognition?.context ??
        message?.flags?.pf2e?.context ??
        null;
    const spellItemUuids = [
        origin?.uuid,
        recognition?.identity?.spellItemUuid,
        recognition?.sourceMessage?.flags?.pf2e?.origin?.uuid,
        recognition?.pendingCast?.spellItemUuid,
        recognition?.spell?.uuid,
    ].filter((value, index, values) => value && values.indexOf(value) === index);

    log("Bloodspray Curse: диагностика saving throw.", {
        saveMessageId: message?.id ?? null,
        context: {
            type: context?.type ?? null,
        },
        outcome:
            recognition?.outcome ??
            context?.outcome ??
            degreeOfSuccessStringFromRoll(message?.rolls?.[0]),
        origin: summarizeBloodsprayOrigin(origin),
        saveActorUuid: message?.speakerActor?.uuid ?? null,
        spellItemUuids,
        sourceMessageId: recognition?.sourceMessageId ?? null,
        matchMethod: recognition?.matchMethod ?? null,
        castRank,
        reason: reason ?? recognition?.reason ?? null,
    });
}

function rejectBloodsprayCandidate(
    message,
    recognition,
    {
        reason,
        notification,
    }
) {
    warnBloodsprayRecognition(message, reason, {
        sourceMessageId: recognition?.sourceMessageId ?? null,
        matchMethod: recognition?.matchMethod ?? null,
        matchCount: recognition?.matchCount ?? null,
    });
    debugBloodspraySaveDiagnostic(message, recognition, {
        reason: recognition?.reason ?? reason,
    });
    ui.notifications.warn(notification);
    return false;
}

async function processBloodspraySavingThrowMessage(message) {
    let recognition = inspectBloodsprayRecognition(message);
    if (!recognition?.candidate) return false;

    if (recognition.reason === "source-message-not-yet-available") {
        const sourceMessage = await waitForBloodspraySourceMessage(
            recognition.origin,
            message
        );
        if (sourceMessage) {
            recognition = inspectBloodsprayRecognition(message);
        }
    } else if (recognition.reason === "pending-cast-not-found") {
        recognition = await waitForPendingBloodsprayCast(message);
    }

    const language = normalizeModuleLanguage(
        message?.getFlag?.(MODULE_ID, "language") ??
        message?.flags?.[MODULE_ID]?.language ??
        recognition?.sourceMessage?.getFlag?.(MODULE_ID, "language") ??
        recognition?.sourceMessage?.flags?.[MODULE_ID]?.language ??
        recognition?.pendingCast?.language
    );

    if (!recognition?.ok) {
        const ambiguous =
            recognition?.reason === "ambiguous-pending-cast";
        return rejectBloodsprayCandidate(message, recognition, {
            reason: ambiguous
                ? "найдено несколько одинаково подходящих карточек spell-cast."
                : "не удалось безопасно сопоставить saving throw с карточкой spell-cast.",
            notification: ambiguous
                ? localizeModule("bloodspray.ambiguousCast", {}, language)
                : localizeModule("bloodspray.castNotMatched", {}, language),
        });
    }

    const sourceMessage = recognition.sourceMessage;
    const origin = recognition.origin;
    const context = recognition.context;
    const targetActor = message.speakerActor ?? null;
    if (!targetActor) {
        return rejectBloodsprayCandidate(message, recognition, {
            reason: "не удалось определить актёра спасброска.",
            notification: localizeModule(
                "bloodspray.processingFailed",
                {},
                language
            ),
        });
    }

    const outcome = recognition.outcome;

    const castRank = getBloodsprayCastRank({
        sourceMessage,
        pendingCast: recognition.pendingCast,
    });

    if (castRank === null) {
        const notificationMessage =
            localizeModule("bloodspray.rankMissing", {}, language);
        warnBloodsprayRecognition(message, "не удалось определить ранг сотворения.", {
            sourceMessageId: recognition.sourceMessageId,
            matchMethod: recognition.matchMethod,
        });
        debugBloodspraySaveDiagnostic(message, recognition, {
            reason: "missing-cast-rank",
        });
        ui.notifications.warn(notificationMessage);
        return false;
    }

    const sourceMessageId = recognition.sourceMessageId;
    debugBloodspraySaveDiagnostic(message, recognition, {
        castRank,
    });

    if (outcome === "criticalSuccess") {
        // Ничего не создаём. При перебросе удаляем только эффект,
        // автоматически созданный этим же конкретным сотворением.
        if (sourceMessageId) {
            await removeAutomatedBloodsprayCurseForSource(
                targetActor,
                sourceMessageId
            );
        }

        log("Bloodspray Curse: критический успех, эффект не создан.", {
            messageId: message.id,
            sourceMessageId,
            targetActorUuid: targetActor.uuid,
            castRank,
        });
        return true;
    }

    const configuredOutcome =
        outcome === "success"
            ? "success"
            : "failure";

    try {
        await createAutomatedBloodsprayEffect(targetActor, {
            outcome: configuredOutcome,
            castRank,
            sourceMessageId,
            sourceActorUuid:
                recognition.pendingCast?.casterActorUuid ??
                sourceMessage?.speakerActor?.uuid ??
                origin?.actor ??
                null,
            sourceTokenUuid:
                recognition.pendingCast?.casterTokenUuid ??
                sourceMessage?.token?.uuid ??
                context?.origin?.token ??
                null,
            targetTokenUuid:
                message.token?.uuid ??
                context?.target?.token ??
                context?.token ??
                null,
            saveMessageId: message.id,
            saveOutcome: outcome,
            language,
        });
    } catch (error) {
        debugBloodspraySaveDiagnostic(message, recognition, {
            castRank,
            reason: "effect-creation-error",
        });
        errorBloodsprayRecognition(message, "не удалось создать автоматический эффект.", error, {
            saveOutcome: outcome,
            castRank,
        });
        throw error;
    }

    log("Bloodspray Curse автоматически настроен по спасброску.", {
        messageId: message.id,
        sourceMessageId,
        targetActorUuid: targetActor.uuid,
        saveOutcome: outcome,
        configuredOutcome,
        castRank,
        dice: diceForAutomaticBloodsprayRank(castRank),
    });
    return true;
}

function normalizeBloodspraySaveOutcome(outcome) {
    const normalized = String(outcome ?? "")
        .trim()
        .replaceAll("-", "")
        .replaceAll("_", "")
        .toLocaleLowerCase();

    return {
        criticalsuccess: "criticalSuccess",
        success: "success",
        failure: "failure",
        criticalfailure: "criticalFailure",
    }[normalized] ?? null;
}

function degreeOfSuccessStringFromRoll(roll) {
    const degree = Number(roll?.options?.degreeOfSuccess);

    return {
        0: "criticalFailure",
        1: "failure",
        2: "success",
        3: "criticalSuccess",
    }[degree] ?? null;
}

function findEsvadirInvocationMarker(value, seen = new Set()) {
    if (typeof value === "string") return value.startsWith(ESVADIR_INVOCATION_OPTION_PREFIX) ? value : null;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        const marker = findEsvadirInvocationMarker(entry, seen);
        if (marker) return marker;
    }
    return null;
}

function collectEsvadirStructuredStrings(value, seen = new Set(), strings = []) {
    if (typeof value === "string") { strings.push(value); return strings; }
    if (!value || typeof value !== "object" || seen.has(value)) return strings;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        collectEsvadirStructuredStrings(entry, seen, strings);
    }
    return strings;
}

function getEsvadirInvocationIdFromSave(message) {
    const marker = findEsvadirInvocationMarker(message?.rolls?.[0]?.options) ??
        findEsvadirInvocationMarker(message?.flags?.pf2e?.context);
    return marker?.slice(ESVADIR_INVOCATION_OPTION_PREFIX.length) || null;
}

function getMessageSpeakerActor(message) {
    return message?.speakerActor ?? message?.actor ??
        (message?.speaker?.actor ? game.actors?.get(message.speaker.actor) : null);
}

async function handleMarssylInvocationSaveMessage(message) {
    if (!isRunesmithChangesEnabled() || !message?.isCheckRoll || message?.flags?.pf2e?.context?.type !== "saving-throw") return;
    const invocationId = getMarssylInvocationIdFromSave(message);
    if (!invocationId) return;
    try {
        await executeAuthorityAsGM("resolveMarssylInvocationSave", { invocationId, saveMessageId: message.id }, { notify: false });
    } catch (error) {
        console.error("Oleg's QoL | Failed to resolve Marssyl invocation save.", { invocationId, error });
    }
}

async function handleEsvadirInvocationSaveMessage(message) {
    if (!isRunesmithChangesEnabled()) return;
    if (!message?.isCheckRoll || message?.flags?.pf2e?.context?.type !== "saving-throw") return;
    const invocationId = getEsvadirInvocationIdFromSave(message);
    if (!invocationId || pendingEsvadirSaveResolutionRequests.has(invocationId)) return;
    pendingEsvadirSaveResolutionRequests.add(invocationId);
    try {
        await executeAuthorityAsGM("resolveEsvadirInvocationSave", {
            invocationId,
            saveMessageId: message.id,
        }, { notify: false });
    } catch (error) {
        console.error("Oleg's QoL | Failed to request Esvadir invocation save resolution.", { invocationId, error });
    } finally {
        pendingEsvadirSaveResolutionRequests.delete(invocationId);
    }
}

function findRanshuInvocationMarker(value, seen = new Set()) {
    if (typeof value === "string") return value.startsWith(RANSHU_INVOCATION_OPTION_PREFIX) ? value : null;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        const marker = findRanshuInvocationMarker(entry, seen);
        if (marker) return marker;
    }
    return null;
}

function getRanshuInvocationIdFromSave(message) {
    const marker = findRanshuInvocationMarker(message?.rolls?.[0]?.options) ?? findRanshuInvocationMarker(message?.flags?.pf2e?.context);
    return marker?.slice(RANSHU_INVOCATION_OPTION_PREFIX.length) || null;
}

async function handleRanshuInvocationSaveMessage(message) {
    if (!isRunesmithChangesEnabled()) return;
    if (!message?.isCheckRoll || message?.flags?.pf2e?.context?.type !== "saving-throw") return;
    const invocationId = getRanshuInvocationIdFromSave(message);
    if (!invocationId || pendingRanshuSaveResolutionRequests.has(invocationId)) return;
    pendingRanshuSaveResolutionRequests.add(invocationId);
    try { await executeAuthorityAsGM("resolveRanshuInvocationSave", { invocationId, saveMessageId: message.id }, { notify: false }); }
    catch (error) { console.error("Oleg's QoL | Failed to request Ranshu invocation save resolution.", { invocationId, error }); }
    finally { pendingRanshuSaveResolutionRequests.delete(invocationId); }
}

function findAtrylInvocationMarker(value, seen = new Set()) {
    if (typeof value === "string") return value.startsWith(ATRYL_INVOCATION_OPTION_PREFIX) ? value : null;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        const marker = findAtrylInvocationMarker(entry, seen);
        if (marker) return marker;
    }
    return null;
}

function getAtrylInvocationIdFromSave(message) {
    const marker = findAtrylInvocationMarker(message?.rolls?.[0]?.options) ?? findAtrylInvocationMarker(message?.flags?.pf2e?.context);
    return marker?.slice(ATRYL_INVOCATION_OPTION_PREFIX.length) || null;
}

async function handleAtrylInvocationSaveMessage(message) {
    if (!isRunesmithChangesEnabled()) return;
    if (!message?.isCheckRoll || message?.flags?.pf2e?.context?.type !== "saving-throw") return;
    const invocationId = getAtrylInvocationIdFromSave(message);
    if (!invocationId || pendingAtrylSaveResolutionRequests.has(invocationId)) return;
    pendingAtrylSaveResolutionRequests.add(invocationId);
    try { await executeAuthorityAsGM("resolveAtrylInvocationSave", { invocationId, saveMessageId: message.id }, { notify: false }); }
    catch (error) { console.error("Oleg's QoL | Failed to request Atryl invocation save resolution.", { invocationId, error }); }
    finally { pendingAtrylSaveResolutionRequests.delete(invocationId); }
}

function findLyskelInvocationMarker(value, seen = new Set()) {
    if (typeof value === "string") return value.startsWith(LYSKEL_INVOCATION_OPTION_PREFIX) ? value : null;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        const marker = findLyskelInvocationMarker(entry, seen);
        if (marker) return marker;
    }
    return null;
}

function getLyskelInvocationIdFromSave(message) {
    const marker = findLyskelInvocationMarker(message?.rolls?.[0]?.options) ?? findLyskelInvocationMarker(message?.flags?.pf2e?.context);
    return marker?.slice(LYSKEL_INVOCATION_OPTION_PREFIX.length) || null;
}

async function handleLyskelInvocationSaveMessage(message) {
    if (!isRunesmithChangesEnabled() || !message?.isCheckRoll || message?.flags?.pf2e?.context?.type !== "saving-throw") return;
    const invocationId = getLyskelInvocationIdFromSave(message);
    if (!invocationId || pendingLyskelSaveResolutionRequests.has(invocationId)) return;
    pendingLyskelSaveResolutionRequests.add(invocationId);
    try { await executeAuthorityAsGM("resolveLyskelInvocationSave", { invocationId, saveMessageId: message.id }, { notify: false }); }
    catch (error) { console.error("Oleg's QoL | Failed to request Lyskel invocation save resolution.", { invocationId, error }); }
    finally { pendingLyskelSaveResolutionRequests.delete(invocationId); }
}

function findThullaxInvocationMarker(value, seen = new Set()) {
    if (typeof value === "string") return value.startsWith(THULLAX_INVOCATION_OPTION_PREFIX) ? value : null;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        const marker = findThullaxInvocationMarker(entry, seen);
        if (marker) return marker;
    }
    return null;
}

function getThullaxInvocationIdFromSave(message) {
    const marker = findThullaxInvocationMarker(message?.rolls?.[0]?.options) ?? findThullaxInvocationMarker(message?.flags?.pf2e?.context);
    return marker?.slice(THULLAX_INVOCATION_OPTION_PREFIX.length) || null;
}

async function handleThullaxInvocationSaveMessage(message) {
    if (!isRunesmithChangesEnabled() || !message?.isCheckRoll || message?.flags?.pf2e?.context?.type !== "saving-throw") return;
    const invocationId = getThullaxInvocationIdFromSave(message);
    if (!invocationId || pendingThullaxSaveResolutionRequests.has(invocationId)) return;
    pendingThullaxSaveResolutionRequests.add(invocationId);
    try { await executeAuthorityAsGM("resolveThullaxInvocationSave", { invocationId, saveMessageId: message.id }, { notify: false }); }
    catch (error) { console.error("Oleg's QoL | Failed to request Thullax invocation save resolution.", { invocationId, error }); }
    finally { pendingThullaxSaveResolutionRequests.delete(invocationId); }
}

function findCamonicaInvocationMarker(value, seen = new Set()) {
    if (typeof value === "string") return value.startsWith(CAMONICA_INVOCATION_OPTION_PREFIX) ? value : null;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    for (const entry of Array.isArray(value) ? value : Object.values(value)) {
        const marker = findCamonicaInvocationMarker(entry, seen);
        if (marker) return marker;
    }
    return null;
}

function getCamonicaInvocationIdFromSave(message) {
    const marker = findCamonicaInvocationMarker(message?.rolls?.[0]?.options) ?? findCamonicaInvocationMarker(message?.flags?.pf2e?.context);
    return marker?.slice(CAMONICA_INVOCATION_OPTION_PREFIX.length) || null;
}

async function handleCamonicaInvocationSaveMessage(message) {
    if (!isRunesmithChangesEnabled()) return;
    if (!message?.isCheckRoll || message?.flags?.pf2e?.context?.type !== "saving-throw") return;
    const invocationId = getCamonicaInvocationIdFromSave(message);
    if (!invocationId || pendingCamonicaSaveResolutionRequests.has(invocationId)) return;
    pendingCamonicaSaveResolutionRequests.add(invocationId);
    try { await executeAuthorityAsGM("resolveCamonicaInvocationSave", { invocationId, saveMessageId: message.id }, { notify: false }); }
    catch (error) { console.error("Oleg's QoL | Failed to request Camonica invocation save resolution.", { invocationId, error }); }
    finally { pendingCamonicaSaveResolutionRequests.delete(invocationId); }
}

function getBloodsprayCastRank({
    sourceMessage,
    pendingCast = null,
}) {
    const candidates = [
        sourceMessage?.flags?.pf2e?.origin?.castRank,
        pendingCast?.castRank,
    ];

    for (const candidate of candidates) {
        if (
            candidate === null ||
            candidate === undefined ||
            (typeof candidate === "string" && !candidate.trim())
        ) {
            continue;
        }

        const rank = Number(candidate);
        if (
            Number.isInteger(rank) &&
            rank >= 4 &&
            rank <= 10
        ) {
            return rank;
        }
    }

    return null;
}

function normalizeAutomaticBloodsprayRank(rank) {
    if (
        rank === null ||
        rank === undefined ||
        (typeof rank === "string" && !rank.trim())
    ) {
        return null;
    }

    const numeric = Number(rank);
    return Number.isInteger(numeric) &&
        numeric >= 4 &&
        numeric <= 10
        ? numeric
        : null;
}

function diceForAutomaticBloodsprayRank(rank) {
    const normalized = normalizeAutomaticBloodsprayRank(rank);
    if (normalized === null) return null;
    return 2 + Math.floor((normalized - 4) / 2);
}

function supportedBloodsprayRankForCastRank(rank) {
    const normalized = normalizeAutomaticBloodsprayRank(rank);
    if (normalized === null) return null;
    return 4 + 2 * Math.floor((normalized - 4) / 2);
}

async function createAutomatedBloodsprayEffect(
    actor,
    {
        outcome,
        castRank,
        sourceMessageId,
        sourceActorUuid,
        sourceTokenUuid,
        targetTokenUuid,
        saveMessageId,
        saveOutcome,
        language,
    }
) {
    language = normalizeModuleLanguage(language);

    if (!actor) {
        throw new Error(
            "Не передан актёр для автоматического Bloodspray Curse."
        );
    }

    // Сохраняется прежнее правило модуля: на жертве находится одна
    // действующая копия Bloodspray Curse.
    await removeBloodsprayCurse(actor);

    const normalizedRank =
        normalizeAutomaticBloodsprayRank(castRank);
    if (normalizedRank === null) {
        throw new Error(
            "Не передан достоверный ранг сотворения Bloodspray Curse."
        );
    }

    const supportedRank =
        supportedBloodsprayRankForCastRank(normalizedRank);
    const dice =
        diceForAutomaticBloodsprayRank(normalizedRank);

    const configured = getConfiguredBloodsprayData({
        outcome,
        rank: supportedRank,
        language,
    });

    const presentation = getBloodsprayEffectPresentation({
        outcome,
        rank: normalizedRank,
        dice,
        language,
    });
    configured.name = presentation.name;
    configured.system.level.value = normalizedRank;
    configured.system.description.value = presentation.description;

    const flag =
        configured.flags[MODULE_ID].bloodsprayCurse;

    flag.rank = normalizedRank;
    flag.dice = dice;
    flag.language = language;
    flag.automatic = {
        source: "saving-throw",
        sourceMessageId,
        sourceActorUuid,
        sourceTokenUuid,
        targetActorUuid: actor.uuid,
        targetTokenUuid,
        saveMessageId,
        saveOutcome,
    };

    const [created] = await actor.createEmbeddedDocuments(
        "Item",
        [configured]
    );

    if (!created) {
        throw new Error(
            "PF2e не создала автоматический эффект Bloodspray Curse."
        );
    }

    return created;
}

async function removeAutomatedBloodsprayCurseForSource(
    actor,
    sourceMessageId
) {
    const ids = actor.items
        .filter((item) => {
            const flag = item.getFlag(
                MODULE_ID,
                "bloodsprayCurse"
            );

            return (
                item.type === "effect" &&
                flag?.feature === FEATURE_ID &&
                flag?.automatic?.sourceMessageId === sourceMessageId
            );
        })
        .map((item) => item.id);

    if (ids.length > 0) {
        await actor.deleteEmbeddedDocuments("Item", ids);
    }
}

/**
 * Обрабатывает эффект-шаблон после его перетаскивания на актёра.
 * createItem вызывается на всех клиентах, поэтому меню открывает только
 * пользователь, который начал создание документа.
 */
async function handleBloodsprayTemplateCreated(item, _options, userId) {
    if (userId !== game.user.id) return;
    if (!item?.isEmbedded || item.parent?.documentName !== "Actor") return;

    const marker = item.getFlag(MODULE_ID, "bloodsprayTemplate");
    if (marker?.feature !== FEATURE_ID) return;

    const actor = item.parent;

    try {
        const selection = await promptForBloodsprayConfiguration(actor);

        if (!selection) {
            await item.delete();
            ui.notifications.info(
                localizeModule("bloodspray.manualCancelled")
            );
            return;
        }

        await configureBloodsprayEffect(item, selection);

        ui.notifications.info(
            localizeModule("bloodspray.manualConfigured", {
                actor: actor.name,
            })
        );
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Не удалось настроить перетащенный Bloodspray Curse.`,
            error
        );

        if (item.parent) {
            try {
                await item.delete();
            } catch (deleteError) {
                console.error(
                    `${MODULE_TITLE} | Не удалось удалить незавершённый эффект.`,
                    deleteError
                );
            }
        }

        ui.notifications.error(
            localizeModule("bloodspray.configurationError")
        );
    }
}

/**
 * Гарантирует наличие эффекта-шаблона в модульном сборнике.
 * В архив также включён legacy NeDB pack; этот код является резервной
 * самопроверкой на случай пустого или повреждённого сборника.
 */
async function ensureEffectCompendium() {
    const pack = game.packs.get(EFFECT_PACK_ID);

    if (!pack) {
        console.error(
            `${MODULE_TITLE} | Не найден сборник ${EFFECT_PACK_ID}.`
        );
        ui.notifications.error(
            localizeModule("common.packMissing", {
                pack: "Oleg's QoL Effects",
            })
        );
        return;
    }

    const sources = [
        getBloodsprayTemplateSource(),
        getGuidingShotEffectSource(),
        getGuidingShotBonusEffectSource(),
        getSharedStratagemEffectSource(),
        getPluunaStealthPenaltyEffectSource(),
        getPluunaDazzledEffectSource(),
        getLyskelClumsyEffectSource(),
        getYudiciAcBonusEffectSource(),
        getJurrozOffGuardEffectSource(),
        getJurrozInvocationEffectTemplateSource(),
        getUlgatusInvocationEffectTemplateSource(10),
        getUlgatusInvocationEffectTemplateSource(20),
    ];
    const index = await pack.getIndex();
    const missingSources = sources.filter(
        (source) =>
            !(
                index.get(source._id) ??
                index.find((entry) => entry.name === source.name)
            )
    );

    if (missingSources.length === 0) return;

    const wasLocked = pack.locked;

    try {
        if (wasLocked) await pack.configure({ locked: false });

        for (const source of missingSources) {
            await pack.documentClass.create(source, {
                pack: EFFECT_PACK_ID,
                keepId: true,
            });
        }

        await pack.getIndex();

        console.info(
            `${MODULE_TITLE} | Недостающие эффекты восстановлены в сборнике.`
        );
    } catch (error) {
        console.error(
            `${MODULE_TITLE} | Не удалось восстановить эффект в сборнике.`,
            error
        );
        ui.notifications.error(
            localizeModule("common.packRestoreFailed", {
                pack: "Oleg's QoL Effects",
            })
        );
    } finally {
        if (wasLocked && !pack.locked) {
            await pack.configure({ locked: true });
        }
    }
}

/**
 * Удаляет только старый макрос, который автоматически создавала предыдущая
 * сборка модуля. Пользовательские макросы с другим кодом не затрагиваются.
 */
async function removeLegacyMacro() {
    const generatedCommand =
        `game.modules.get("${MODULE_ID}")?.api?.applyBloodsprayCurse();`;

    const macros = game.macros.filter((macro) => {
        if (macro.type !== "script") return false;

        const command = String(macro.command ?? "").trim();
        return (
            macro.name === MACRO_NAME &&
            (
                command === generatedCommand ||
                (
                    command.includes(`game.modules.get("${MODULE_ID}")`) &&
                    command.includes("applyBloodsprayCurse")
                )
            )
        );
    });

    for (const macro of macros) {
        await macro.delete();
        console.info(
            `${MODULE_TITLE} | Удалён устаревший автоматически созданный макрос «${macro.name}».`
        );
    }
}

function getBloodsprayTemplateSource() {
    return {
        _id: BLOODSPRAY_TEMPLATE_ID,
        name: "Bloodspray Curse",
        type: "effect",
        img: EFFECT_ICON,
        system: {
            description: {
                value:
                    `<p>Перетащи этот эффект на жертву. Модуль предложит выбрать ` +
                    `результат спасброска и ранг заклинания.</p>` +
                    `<p>При отмене выбора незавершённый эффект будет удалён.</p>`,
                gm: "",
            },
            rules: [],
            slug: "bloodspray-curse-template",
            level: { value: 4 },
            traits: {
                value: ["curse"],
                otherTags: [],
            },
            duration: {
                value: 1,
                unit: "minutes",
                expiry: "turn-start",
                sustained: false,
            },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: true,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                bloodsprayTemplate: {
                    feature: FEATURE_ID,
                },
            },
        },
    };
}

function getGuidingShotEffectSource() {
    return {
        _id: GUIDING_SHOT_EFFECT_ID,
        name: "Effect: Guiding Shot",
        type: "effect",
        img: GUIDING_SHOT_ICON,
        system: {
            description: { value: "", gm: "" },
            rules: [
                {
                    key: "EphemeralEffect",
                    uuid: GUIDING_SHOT_BONUS_EFFECT_UUID,
                    selectors: ["attack-roll"],
                    affects: "origin",
                    adjustName: false,
                    predicate: [
                        `${MODULE_ID}:guiding-shot:configured`,
                    ],
                    alterations: [
                        {
                            mode: "override",
                            property: "badge-value",
                            value: "@item.badge.value",
                        },
                    ],
                },
            ],
            slug: "effect-guiding-shot",
            level: { value: 4 },
            traits: {
                value: [],
                otherTags: [],
            },
            duration: {
                value: -1,
                unit: "unlimited",
                expiry: null,
                sustained: false,
            },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: {
                type: "counter",
                value: 1,
                min: 1,
                max: 2,
            },
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                guidingShotTemplate: {
                    feature: GUIDING_SHOT_FEATURE_ID,
                },
            },
        },
    };
}

function getGuidingShotBonusEffectSource() {
    return {
        _id: GUIDING_SHOT_BONUS_EFFECT_ID,
        name: "Effect: Guiding Shot Attack Bonus",
        type: "effect",
        img: GUIDING_SHOT_ICON,
        system: {
            description: { value: "", gm: "" },
            rules: [
                {
                    key: "FlatModifier",
                    selector: ["attack-roll"],
                    slug: "guiding-shot",
                    label: "Guiding Shot",
                    type: "circumstance",
                    value: "@item.badge.value",
                },
            ],
            slug: "effect-guiding-shot-attack-bonus",
            level: { value: 4 },
            traits: {
                value: [],
                otherTags: [],
            },
            duration: {
                value: -1,
                unit: "unlimited",
                expiry: null,
                sustained: false,
            },
            tokenIcon: { show: false },
            unidentified: false,
            fromSpell: false,
            badge: {
                type: "counter",
                value: 1,
                min: 1,
                max: 2,
            },
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                guidingShotBonusTemplate: {
                    feature: GUIDING_SHOT_FEATURE_ID,
                },
            },
        },
    };
}

function getSharedStratagemEffectSource() {
    return {
        _id: SHARED_STRATAGEM_EFFECT_ID,
        name: "Effect: Shared Stratagem",
        type: "effect",
        img: SHARED_STRATAGEM_ICON,
        system: {
            description: { value: "", gm: "" },
            rules: [
                {
                    key: "FlatModifier",
                    selector: ["ac"],
                    slug: "off-guard",
                    type: "circumstance",
                    value: -2,
                    predicate: [
                        `${MODULE_ID}:shared-stratagem:configured`,
                    ],
                },
                {
                    key: "RollOption",
                    domain: "all",
                    option: "self:condition:off-guard",
                    predicate: [
                        `${MODULE_ID}:shared-stratagem:configured`,
                    ],
                },
            ],
            slug: "effect-shared-stratagem",
            level: { value: 1 },
            traits: {
                value: [],
                otherTags: [],
            },
            duration: {
                value: -1,
                unit: "unlimited",
                expiry: null,
                sustained: false,
            },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                sharedStratagemTemplate: {
                    feature: SHARED_STRATAGEM_FEATURE_ID,
                },
            },
        },
    };
}

function getPluunaStealthPenaltyEffectSource() {
    return {
        _id: PLUUNA_STEALTH_PENALTY_EFFECT_ID,
        name: "Effect: Pluuna Stealth Penalty",
        type: "effect",
        img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: {
                value: "<p>@Localize[OLEGSQOL.Runesmith.passiveEffects.pluunaAuraPenaltyDescription]</p>",
                gm: "",
            },
            rules: [{
                key: "FlatModifier",
                selector: ["stealth"],
                slug: "pluuna-stealth-penalty",
                type: "item",
                value: -1,
            }],
            slug: "effect-pluuna-stealth-penalty",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                pluunaStealthPenaltyTemplate: {
                    feature: "runesmith.rune.pluuna",
                },
            },
        },
    };
}

function getPluunaDazzledEffectSource() {
    return {
        _id: PLUUNA_DAZZLED_EFFECT_ID,
        name: "Effect: Pluuna — Dazzled (1 round)",
        type: "effect",
        img: "systems/pf2e/icons/conditions/dazzled.webp",
        system: {
            description: { value: "<p>@Localize[OLEGSQOL.Runesmith.pluunaDazzledDescription]</p>", gm: "" },
            rules: [{
                key: "GrantItem",
                uuid: PF2E_DAZZLED_CONDITION_UUID,
                flag: "pluunaDazzled",
                allowDuplicate: true,
                onDeleteActions: { grantee: "cascade", granter: "cascade" },
            }],
            slug: "effect-pluuna-dazzled",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: false },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: { [MODULE_ID]: { pluunaDazzledTemplate: { feature: PLUUNA_CONTENT_ID } } },
    };
}

function getLyskelClumsyEffectSource() {
    return {
        _id: LYSKEL_CLUMSY_EFFECT_ID,
        name: "Effect: Lyskel — Clumsy 1",
        type: "effect",
        img: "systems/pf2e/icons/conditions/clumsy.webp",
        system: {
            description: { value: "<p>@Localize[OLEGSQOL.Runesmith.lyskelClumsyDescription]</p>", gm: "" },
            rules: [{
                key: "GrantItem",
                uuid: "Compendium.pf2e.conditionitems.Item.i3OJZU2nk64Df3xm",
                flag: "lyskelClumsy",
                allowDuplicate: true,
                onDeleteActions: { grantee: "cascade", granter: "cascade" },
            }],
            slug: "effect-lyskel-clumsy-1",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: false },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: { [MODULE_ID]: { lyskelClumsyTemplate: { feature: LYSKEL_CONTENT_ID } } },
    };
}

function getJurrozOffGuardEffectSource() {
    return {
        _id: JURROZ_OFF_GUARD_EFFECT_ID,
        name: "Effect: Jurroz Off-Guard — 1 Round",
        type: "effect",
        img: "systems/pf2e/icons/conditions/off-guard.webp",
        system: {
            description: { value: "<p>@Localize[OLEGSQOL.Runesmith.jurrozOffGuardRoundDescription]</p>", gm: "" },
            rules: jurrozOffGuardRules(),
            slug: "effect-jurroz-off-guard-round",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null, context: null,
        },
        flags: { [MODULE_ID]: { jurrozOffGuardTemplate: { feature: JURROZ_CONTENT_ID } } },
    };
}

function getQuickDamageMacroSource() {
    return {
        _id: QUICK_DAMAGE_MACRO_ID,
        name: QUICK_DAMAGE_MACRO_NAME,
        type: "script",
        img: QUICK_DAMAGE_ICON,
        command: `game.modules.get("${MODULE_ID}")?.api?.openQuickDamage();`,
        scope: "global",
        ownership: {
            default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER,
        },
        flags: {},
    };
}

function getJurrozInvocationEffectTemplateSource() {
    return {
        _id: JURROZ_INVOCATION_EFFECT_TEMPLATE_ID,
        name: "Jurroz Off-Guard",
        type: "effect",
        img: "systems/pf2e/icons/conditions/off-guard.webp",
        system: {
            description: { value: "<p>@Localize[OLEGSQOL.Runesmith.jurrozInvocationEffectDescription]</p>", gm: "" },
            // Each Invoke uses an actor-embedded copy with bearer-specific
            // lifecycle data; this pack document is the portable source.
            rules: [], slug: "effect-jurroz-invocation-off-guard", level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: false }, unidentified: false, fromSpell: false, badge: null, context: null,
        },
        flags: { [MODULE_ID]: { jurrozInvocationEffectTemplate: { feature: JURROZ_CONTENT_ID } } },
    };
}

function getUlgatusInvocationEffectTemplateSource(resistance) {
    const validResistance = Number(resistance) === 20 ? 20 : 10;
    return {
        _id: ULGATUS_INVOCATION_EFFECT_TEMPLATE_IDS[validResistance],
        name: "Effect: Ulgatus Invocation",
        type: "effect",
        img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: { value: `<p>@Localize[OLEGSQOL.Runesmith.ulgatusInvocationEffect${validResistance}Description]</p>`, gm: "" },
            rules: [{ key: "Resistance", type: ["critical-hits"], value: validResistance }],
            slug: "effect-ulgatus-invocation",
            level: { value: validResistance === 20 ? 17 : 9 },
            traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "minutes", expiry: null, sustained: false },
            tokenIcon: { show: true }, unidentified: false, fromSpell: false, badge: null, context: null,
        },
        flags: { [MODULE_ID]: { ulgatusInvocationEffectTemplate: { feature: ULGATUS_CONTENT_ID, resistance: validResistance } } },
    };
}

function getYudiciAcBonusEffectSource() {
    return {
        _id: YUDICI_AC_BONUS_EFFECT_ID,
        name: "Effect: Yudici AC Bonus",
        type: "effect",
        img: "systems/pf2e/icons/abilities/blue-rune-ancient.webp",
        system: {
            description: {
                value: "<p>@Localize[OLEGSQOL.Runesmith.passiveEffects.yudiciAuraBonusDescription]</p>",
                gm: "",
            },
            rules: [{
                key: "FlatModifier",
                selector: ["ac"],
                slug: "yudici-ac-bonus",
                type: "circumstance",
                value: 1,
            }],
            slug: "effect-yudici-ac-bonus",
            level: { value: 1 },
            traits: { value: [], otherTags: [] },
            duration: { value: -1, unit: "unlimited", expiry: null, sustained: false },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: false,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                yudiciAcBonusTemplate: {
                    feature: "runesmith.rune.yudici",
                },
            },
        },
    };
}

/**
 * PF2e передаёт точное значение итогового урона в options.damageTaken
 * во время штатного обновления актёра. Это значение уже учитывает IWR,
 * твёрдость и Shield Block и не обрезается оставшимися ОЗ.
 */
function captureAppliedDamage(actor, _changes, options = {}) {
    const damageTaken = Number(options.damageTaken);
    if (!Number.isFinite(damageTaken)) return;

    for (let index = activeDamageApplications.length - 1; index >= 0; index -= 1) {
        const application = activeDamageApplications[index];
        if (application.actorUuid !== actor.uuid || application.captured) continue;

        application.damageTaken = damageTaken;
        application.captured = true;

        log("Получено итоговое значение damageTaken от PF2e.", {
            actor: actor.name,
            actorUuid: actor.uuid,
            damageTaken,
        });
        return;
    }
}

function getOljinexEffectFlags(effect) {
    const passive = effect?.flags?.[MODULE_ID]?.passiveRuneEffect;
    if (passive?.contentId === OLJINEX_CONTENT_ID) return { ...passive, placement: "etched" };
    const traced = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
    return traced?.contentId === OLJINEX_CONTENT_ID && traced?.type === "traced-rune-placeholder"
        ? { ...traced, placement: "traced" }
        : null;
}

function getPhysicalDamageTotal(damage) {
    return Array.from(damage?.instances ?? []).reduce((total, instance) => {
        if (instance?.persistent || !["bludgeoning", "piercing", "slashing", "bleed"].includes(instance?.type)) return total;
        const value = Number(instance.total ?? instance._total ?? instance.head?.total);
        return Number.isFinite(value) ? total + Math.max(value, 0) : total;
    }, 0);
}

function isRangedDamageContext(params) {
    const options = new Set(normalizeRollOptions(params?.rollOptions));
    // PF2e adds item:ranged to the strike's damage options. The unprefixed
    // option is retained for NPC melee-item Strikes, whose damage context
    // carries the attack category directly.
    return options.has("item:ranged") || options.has("ranged") || params?.item?.isRanged === true;
}

async function getOljinexShieldBlockContext(actor, params) {
    if (!isRunesmithChangesEnabled() || params?.shieldBlockRequest !== true || !isRangedDamageContext(params)) return null;
    if (!params.damage || typeof params.damage === "number") return null;
    const physicalDamage = getPhysicalDamageTotal(params.damage);
    if (physicalDamage <= 0) return null;

    const shield = actor?.heldShield;
    const shieldId = actor?.attributes?.shield?.itemId;
    if (!shield || shield.type !== "shield" || shield.id !== shieldId) return null;

    for (const effect of actor.itemTypes?.effect ?? []) {
        const flags = getOljinexEffectFlags(effect);
        if (!flags || flags.bearerActorUuid !== actor.uuid || flags.itemId !== shield.id || flags.shieldUuid !== shield.uuid ||
            typeof flags.applicationId !== "string" || typeof flags.sourceActorUuid !== "string") continue;
        let sourceActor = null;
        try {
            sourceActor = await fromUuid(flags.sourceActorUuid);
        } catch {
            continue;
        }
        if (sourceActor?.documentName !== "Actor" || !getRunesmithPrimaryClass(sourceActor)) continue;
        const application = [
            ...(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []),
            ...(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.traced ?? []),
        ].find((entry) => entry?.applicationId === flags.applicationId && entry?.contentId === OLJINEX_CONTENT_ID &&
            entry?.bearerActorUuid === actor.uuid && entry?.targetKind === "item" && entry?.targetUuid === shield.uuid);
        if (!application) continue;
        const placement = Array.isArray(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.[flags.placement]) ? flags.placement : null;
        if (!placement || !sourceActor.flags[MODULE_ID].runesmith.applications[placement].some((entry) => entry?.applicationId === application.applicationId)) continue;
        return {
            bonus: Math.min(getOljinexHardnessBonus(sourceActor), physicalDamage),
            shieldId: shield.id,
        };
    }
    return null;
}

function getOljinexDamageContextClone(actor, { bonus, shieldId }) {
    // PF2e itself calls applyDamage on a contextual Actor clone. Clone again
    // for this one operation so the prepared shield data cannot leak between
    // simultaneous damage messages or into the displayed Item hardness.
    const clone = actor.clone({}, { keepId: true });
    const shield = clone?.system?.attributes?.shield;
    if (!shield || shield.itemId !== shieldId || !Number.isFinite(Number(shield.hardness))) return actor;
    clone.system.attributes.shield = {
        ...shield,
        hardness: Number(shield.hardness) + bonus,
    };
    return clone;
}

let cruonignIwrVersionWarningShown = false;

async function getCruonignStrikeContext(targetActor, params) {
    const bearerActor = params?.item?.actor ?? null;
    if (!targetActor?.isOfType?.("creature") || targetActor.modeOfBeing !== "living" ||
        bearerActor?.documentName !== "Actor" || params?.item?.type !== "weapon" ||
        !isStrikeDamage(params.item, params.rollOptions, params.damage)) return null;
    const passive = bearerActor.itemTypes?.effect?.map((effect) => ({
        flags: effect?.flags?.[MODULE_ID]?.passiveRuneEffect ?? effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder,
        placement: effect?.flags?.[MODULE_ID]?.passiveRuneEffect ? "etched" : "traced",
    })).find((entry) => entry.flags?.contentId === CRUONIGN_CONTENT_ID && entry.flags.itemId === params.item.id &&
        entry.flags.bearerActorUuid === bearerActor.uuid && typeof entry.flags.applicationId === "string") ?? null;
    if (!passive?.flags) return null;
    const flags = passive.flags;
    const sourceActor = await fromUuid(flags.sourceActorUuid).catch(() => null);
    if (!getRunesmithPrimaryClass(sourceActor)) return null;
    const applications = [
        ...(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.etched ?? []),
        ...(sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.traced ?? []),
    ];
    const application = applications.find((entry) => entry?.applicationId === flags.applicationId &&
        entry?.contentId === CRUONIGN_CONTENT_ID && entry?.bearerActorUuid === bearerActor.uuid &&
        entry?.targetKind === "item" && entry?.targetUuid === params.item.uuid);
    return application ? { bearerActor, sourceActor, application } : null;
}

function getCruonignVoidInstance(damage) {
    const instances = Array.from(damage?.instances ?? []).filter((instance) => instance?.type === "void" && !instance?.persistent);
    return instances.length === 1 ? instances[0] : null;
}

function getCruonignTempHpEffects(actor) {
    return (actor?.itemTypes?.effect ?? []).filter((effect) =>
        effect?.flags?.[MODULE_ID]?.[CRUONIGN_TEMP_HP_FLAG]?.feature === CRUONIGN_CONTENT_ID
    );
}

async function grantCruonignTemporaryHp({ bearerActor, sourceActor, application, value }) {
    const current = Number(bearerActor.system?.attributes?.hp?.temp) || 0;
    if (!Number.isInteger(value) || value <= current) return false;
    const source = {
        name: localizeModule("Runesmith.cruonignLeechingTempHpName"), type: "effect",
        img: "systems/pf2e/icons/spells/grim-tendrils.webp",
        system: {
            description: { value: localizeModule("Runesmith.cruonignLeechingTempHpDescription", { value }), gm: "" },
            rules: [{ key: "TempHP", value }], slug: "effect-cruonign-leeching-temp-hp",
            level: { value: 1 }, traits: { value: [], otherTags: [] },
            duration: { value: 1, unit: "rounds", expiry: "turn-start", sustained: false },
            tokenIcon: { show: true }, unidentified: false, fromSpell: false, badge: null, context: null,
        },
        flags: { [MODULE_ID]: { [CRUONIGN_TEMP_HP_FLAG]: {
            feature: CRUONIGN_CONTENT_ID, sourceActorUuid: sourceActor.uuid,
            applicationId: application.applicationId, value,
        } } },
    };
    const previous = getCruonignTempHpEffects(bearerActor).map((effect) => effect.id);
    const [created] = await bearerActor.createEmbeddedDocuments("Item", [source]);
    if (!created) return false;
    // TempHP assigns this new Effect as tempsource during creation. Deleting
    // old Cruonign sources afterwards therefore cannot clear its new value.
    const stale = previous.filter((id) => bearerActor.items?.has(id));
    if (stale.length) await bearerActor.deleteEmbeddedDocuments("Item", stale);
    return true;
}

async function processCruonignLeeching({ targetActor, params, context }) {
    // Damage is authoritatively applied by the active GM. Do not accept a
    // player-side post-damage value as a socket payload.
    if (!game.user?.isGM || game.users?.activeGM !== game.user) return;
    if (!context || !isCruonignIwrAdapterSupported()) {
        if (context && !cruonignIwrVersionWarningShown) {
            cruonignIwrVersionWarningShown = true;
            console.warn("Oleg's QoL | Cruonign leeching is disabled: the PF2e IWR adapter supports only PF2e 8.4.0.");
        }
        return;
    }
    const instance = getCruonignVoidInstance(params.damage);
    if (!instance) return;
    const value = getCruonignPostIwrVoidDamage({
        actor: targetActor, instance, rollOptions: params.rollOptions,
        bypass: params.damage?.options?.bypass, degreeOfSuccess: params.damage?.options?.degreeOfSuccess,
    });
    if (value === null || value <= 0) return;
    try {
        await grantCruonignTemporaryHp({ ...context, value });
    } catch (error) {
        console.error("Oleg's QoL | Failed to grant Cruonign temporary HP.", { targetActorUuid: targetActor.uuid, value, error });
    }
}

const activeGermantriaDamageContexts = [];
let germantriaHealthDeltaVersionWarningShown = false;

function isGermantriaTransferDamage(params) {
    return params?.olegsQolGermantriaTransfer === true;
}

function isGermantriaInstrumentationSupported() {
    return game.system?.id === "pf2e" && game.system?.version === "8.4.0";
}

function getGermantriaEffectFlags(effect) {
    const passive = effect?.flags?.[MODULE_ID]?.passiveRuneEffect;
    if (passive?.contentId === GERMANTRIA_CONTENT_ID) return { ...passive, placement: "etched" };
    const traced = effect?.flags?.[MODULE_ID]?.tracedRunePlaceholder;
    return traced?.contentId === GERMANTRIA_CONTENT_ID && traced?.type === "traced-rune-placeholder"
        ? { ...traced, placement: "traced" }
        : null;
}

function getGermantriaTokenCenter(token) {
    const size = Number(token?.parent?.grid?.size);
    const x = Number(token?.x);
    const y = Number(token?.y);
    const width = Number(token?.width);
    const height = Number(token?.height);
    if (![size, x, y, width, height].every(Number.isFinite) || size <= 0 || width <= 0 || height <= 0) return null;
    return { x: x + ((width * size) / 2), y: y + ((height * size) / 2) };
}

async function resolveGermantriaToken(uuid, actor) {
    if (typeof uuid === "string" && uuid) {
        const document = await fromUuid(uuid).catch(() => null);
        return document?.documentName === "Token" && document.actor?.uuid === actor?.uuid ? document : null;
    }
    const active = actor?.getActiveTokens?.(false, true) ?? actor?.getActiveTokens?.() ?? [];
    const tokens = active.map((token) => token?.document ?? token).filter((token) => token?.documentName === "Token");
    return tokens.length === 1 ? tokens[0] : null;
}

async function getGermantriaRangeContext({ bearerActor, sourceActor, application, bearerTokenUuid = null, sourceTokenUuid = null }) {
    const bearerToken = await resolveGermantriaToken(bearerTokenUuid ?? application?.bearerTokenUuid, bearerActor);
    const sourceToken = await resolveGermantriaToken(sourceTokenUuid, sourceActor);
    const scene = bearerToken?.parent;
    if (scene?.documentName !== "Scene" || sourceToken?.parent?.id !== scene.id || canvas.scene?.id !== scene.id ||
        scene.grid?.units !== "ft" || typeof canvas.grid?.measurePath !== "function") return null;
    const bearerCenter = getGermantriaTokenCenter(bearerToken);
    const sourceCenter = getGermantriaTokenCenter(sourceToken);
    if (!bearerCenter || !sourceCenter) return null;
    let distance = null;
    try { distance = Number(canvas.grid.measurePath([bearerCenter, sourceCenter]).distance); }
    catch { return null; }
    return Number.isFinite(distance) && distance <= 5280
        ? { bearerTokenUuid: bearerToken.uuid, sourceTokenUuid: sourceToken.uuid }
        : null;
}

async function getGermantriaDamageContext(targetActor, params) {
    if (!isRunesmithChangesEnabled() || isGermantriaTransferDamage(params) ||
        !targetActor?.isOfType?.("creature") || targetActor.modeOfBeing !== "living") {
        return null;
    }
    const seenPairs = new Set();
    for (const effect of targetActor.itemTypes?.effect ?? []) {
        const flags = getGermantriaEffectFlags(effect);
        if (!flags || flags.bearerActorUuid !== targetActor.uuid || typeof flags.applicationId !== "string" ||
            typeof flags.sourceActorUuid !== "string") continue;
        const sourceActor = await fromUuid(flags.sourceActorUuid).catch(() => null);
        if (sourceActor?.documentName !== "Actor" || sourceActor.uuid === targetActor.uuid) {
            continue;
        }
        const pairKey = `${sourceActor.uuid}:${targetActor.uuid}`;
        if (seenPairs.has(pairKey)) continue;
        seenPairs.add(pairKey);
        const applicationContext = await getGermantriaApplicationContext({
            sourceActor, bearerActorUuid: targetActor.uuid, applicationId: flags.applicationId, placement: flags.placement,
        });
        if (!applicationContext) {
            continue;
        }
        const suppliedToken = resolveTokenDocument(targetActor, params?.token);
        const range = await getGermantriaRangeContext({
            bearerActor: targetActor,
            sourceActor,
            application: applicationContext.application,
            bearerTokenUuid: suppliedToken?.uuid,
        });
        if (!range) {
            continue;
        }
        if (!isGermantriaInstrumentationSupported()) {
            if (!germantriaHealthDeltaVersionWarningShown) {
                germantriaHealthDeltaVersionWarningShown = true;
                console.warn("Oleg's QoL | Germantria damage sharing is disabled: it supports only PF2e 8.4.0.");
            }
            return null;
        }
        const context = {
            applicationId: flags.applicationId,
            placement: flags.placement,
            sourceActor,
            bearerActor: targetActor,
            bearerActorUuid: targetActor.uuid,
            sourceActorUuid: sourceActor.uuid,
            ...range,
            transfer: 0,
            healthDeltaInstrumented: false,
        };
        return context;
    }
    return null;
}

function installGermantriaHealthDeltaInstrumentation() {
    const prototype = CONFIG.Actor.documentClass?.prototype;
    if (!isGermantriaInstrumentationSupported()) {
        if (!germantriaHealthDeltaVersionWarningShown) {
            germantriaHealthDeltaVersionWarningShown = true;
            console.warn("Oleg's QoL | Germantria damage sharing is disabled: it supports only PF2e 8.4.0.");
        }
        return;
    }
    if (!prototype || typeof prototype.calculateHealthDelta !== "function") {
        console.warn("Oleg's QoL | Germantria damage sharing is disabled: ActorPF2e#calculateHealthDelta is unavailable.");
        return;
    }
    if (prototype.calculateHealthDelta.__olegsQolGermantriaWrapped) return;
    const original = prototype.calculateHealthDelta;
    const wrapped = function (change = {}) {
        const context = [...activeGermantriaDamageContexts].reverse().find((candidate) =>
            !candidate.healthDeltaInstrumented && candidate.bearerActorUuid === this.uuid
        );
        const delta = Number(change?.delta);
        if (!context || !Number.isFinite(delta) || delta <= 0) return original.call(this, change);
        const bearerDamage = Math.floor(delta / 2);
        context.transfer = delta - bearerDamage;
        context.healthDeltaInstrumented = true;
        return original.call(this, { ...change, delta: bearerDamage });
    };
    Object.defineProperties(wrapped, {
        __olegsQolGermantriaWrapped: { value: true },
        __olegsQolGermantriaOriginal: { value: original },
    });
    Object.defineProperty(prototype, "calculateHealthDelta", { configurable: true, writable: true, value: wrapped });
    console.info("Oleg's QoL | Germantria calculateHealthDelta instrumentation installed.");
}

async function validateGermantriaTransferAuthority({ runesmithActorUuid, bearerUuid, applicationId, placement, transfer, bearerTokenUuid, sourceTokenUuid, requestingUserId }) {
    if (!isRunesmithChangesEnabled() || !game.user?.isGM || game.users?.activeGM !== game.user ||
        ![runesmithActorUuid, bearerUuid, applicationId, bearerTokenUuid, sourceTokenUuid].every((value) => typeof value === "string" && value) ||
        !["etched", "traced"].includes(placement) || !Number.isInteger(transfer) || transfer <= 0) return null;
    const [sourceActor, bearerActor] = await Promise.all([
        fromUuid(runesmithActorUuid).catch(() => null), fromUuid(bearerUuid).catch(() => null),
    ]);
    const requester = game.users?.get(requestingUserId);
    if (sourceActor?.documentName !== "Actor" || bearerActor?.documentName !== "Actor" || !requester ||
        (!sourceActor.testUserPermission(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) &&
            !bearerActor.testUserPermission(requester, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER))) return null;
    const applicationContext = await getGermantriaApplicationContext({
        sourceActor, bearerActorUuid: bearerActor.uuid, applicationId, placement,
    });
    const range = applicationContext && await getGermantriaRangeContext({
        bearerActor, sourceActor, application: applicationContext.application, bearerTokenUuid, sourceTokenUuid,
    });
    return range ? { sourceActor, bearerActor, application: applicationContext.application, range } : null;
}

async function applyGermantriaTransferAuthority(payload) {
    const context = await validateGermantriaTransferAuthority(payload);
    if (!context) return { ok: false, code: "invalid-germantria-transfer" };
    const resolvedToken = await fromUuid(context.range.sourceTokenUuid).catch(() => null);
    // ActorPF2e#applyDamage renders a damage-taken message using token.name.
    // Re-resolve the active token when a scene document UUID is unavailable to
    // the authority client, rather than passing undefined into the PF2e flow.
    const sourceToken = resolvedToken?.documentName === "Token"
        ? resolvedToken
        : (context.sourceActor.getActiveTokens?.(false, true) ?? context.sourceActor.getActiveTokens?.() ?? [])
            .map((token) => token?.document ?? token)
            .find((token) => token?.documentName === "Token") ?? null;
    if (!sourceToken) return { ok: false, code: "germantria-source-token-unavailable" };
    await context.sourceActor.applyDamage({
        damage: payload.transfer,
        token: sourceToken,
        final: true,
        olegsQolGermantriaTransfer: true,
    });
    return { ok: true };
}

async function fadeGermantriaAuthority(payload) {
    const context = await validateGermantriaTransferAuthority({ ...payload, transfer: 1 });
    if (!context) return { ok: false, code: "invalid-germantria-fade" };
    if (Number(context.bearerActor.system?.attributes?.hp?.value) > 0 && Number(context.sourceActor.system?.attributes?.hp?.value) > 0) {
        return { ok: true, faded: false };
    }
    if (payload.placement === "etched") {
        const result = await removeEtchedRunesmithApplicationAndEffect({
            actor: context.sourceActor, applicationId: payload.applicationId, force: true,
        });
        return { ok: Boolean(result?.ok), faded: Boolean(result?.ok) };
    }
    const applications = context.sourceActor.flags?.[MODULE_ID]?.runesmith?.applications?.traced ?? [];
    const nextFlags = foundry.utils.deepClone(context.sourceActor.flags?.[MODULE_ID]?.runesmith ?? {});
    nextFlags.applications = { ...nextFlags.applications, traced: applications.filter((entry) => entry?.applicationId !== payload.applicationId) };
    await context.sourceActor.update({ [`flags.${MODULE_ID}.runesmith`]: nextFlags }, {
        olegsQolGermantriaFade: true, olegsQolOperationId: foundry.utils.randomID(),
    });
    const removed = await removeTracedRunePlaceholderAuthority({
        sourceActorUuid: context.sourceActor.uuid, targetActorUuid: context.bearerActor.uuid, applicationId: payload.applicationId,
    });
    return { ok: Boolean(removed?.ok), faded: Boolean(removed?.ok) };
}

async function processGermantriaDamage(context) {
    if (!context?.healthDeltaInstrumented || !Number.isInteger(context.transfer) || context.transfer <= 0) return;
    const payload = {
        runesmithActorUuid: context.sourceActorUuid,
        bearerUuid: context.bearerActorUuid,
        applicationId: context.applicationId,
        placement: context.placement,
        transfer: context.transfer,
        bearerTokenUuid: context.bearerTokenUuid,
        sourceTokenUuid: context.sourceTokenUuid,
    };
    const applied = game.user?.isGM && game.users?.activeGM === game.user
        ? await applyGermantriaTransferAuthority({ ...payload, requestingUserId: game.user.id })
        : await executeAuthorityAsGM("applyGermantriaTransfer", payload, { notify: false });
    if (!applied?.ok) return;
    if (game.user?.isGM && game.users?.activeGM === game.user) {
        await fadeGermantriaAuthority({ ...payload, requestingUserId: game.user.id });
    } else {
        await executeAuthorityAsGM("fadeGermantria", payload, { notify: false });
    }
}

/**
 * Оборачивает штатный ActorPF2e#applyDamage.
 * PF2e вызывает его на контекстной копии актёра, поэтому все проверки
 * и изменения эффекта выполняются на настоящем actor токена.
 */
function installApplyDamageWrapper() {
    const ActorClass = CONFIG.Actor.documentClass;
    const prototype = ActorClass?.prototype;

    if (!prototype || typeof prototype.applyDamage !== "function") {
        console.error(`${MODULE_TITLE} | Не найден ActorPF2e#applyDamage.`);
        ui.notifications.error(
            localizeModule("bloodspray.damageHandlerUnavailable")
        );
        return;
    }

    if (prototype.applyDamage.__olegsQolWrapped) {
        originalApplyDamage = prototype.applyDamage.__olegsQolOriginal ?? prototype.applyDamage;
        return;
    }

    originalApplyDamage = prototype.applyDamage;

    const wrappedApplyDamage = async function (params = {}) {
        const authoritativeActor = resolveAuthoritativeActor(this, params.token);
        const oljinexContext = await getOljinexShieldBlockContext(authoritativeActor, params);
        const damageActor = oljinexContext ? getOljinexDamageContextClone(this, oljinexContext) : this;
        const cruonignContext = await getCruonignStrikeContext(authoritativeActor, params);
        const germantriaContext = await getGermantriaDamageContext(authoritativeActor, params);
        const inspection = inspectTriggerContext(authoritativeActor, params);
        const triggerContext = inspection.context;

        if (!triggerContext) {
            if (inspection.effectFound) {
                log("Bloodspray Curse не прошёл предварительную проверку.", {
                    actor: authoritativeActor?.name ?? this.name,
                    reason: inspection.reason,
                    details: inspection.details,
                });
            }
            if (germantriaContext) activeGermantriaDamageContexts.push(germantriaContext);
            try {
                const result = await originalApplyDamage.call(damageActor, params);
                await processCruonignLeeching({ targetActor: authoritativeActor, params, context: cruonignContext });
                await processGermantriaDamage(germantriaContext);
                return result;
            } finally {
                const index = activeGermantriaDamageContexts.indexOf(germantriaContext);
                if (index >= 0) activeGermantriaDamageContexts.splice(index, 1);
            }
        }

        const application = {
            actorUuid: authoritativeActor.uuid,
            captured: false,
            damageTaken: null,
        };
        activeDamageApplications.push(application);
        if (germantriaContext) activeGermantriaDamageContexts.push(germantriaContext);

        let result;
        try {
            result = await originalApplyDamage.call(damageActor, params);
        } finally {
            const index = activeDamageApplications.indexOf(application);
            if (index >= 0) activeDamageApplications.splice(index, 1);
            const germantriaIndex = activeGermantriaDamageContexts.indexOf(germantriaContext);
            if (germantriaIndex >= 0) activeGermantriaDamageContexts.splice(germantriaIndex, 1);
        }

        try {
            await processBloodsprayTrigger({
                actor: authoritativeActor,
                params,
                context: triggerContext,
                appliedDamage: Number(application.damageTaken ?? 0),
            });
        } catch (error) {
            console.error(`${MODULE_TITLE} | Ошибка автоматизации Bloodspray Curse.`, error);
            ui.notifications.error(
                localizeModule(
                    "bloodspray.automationError",
                    {},
                    triggerContext.configuration?.language
                )
            );
        }

        await processCruonignLeeching({ targetActor: authoritativeActor, params, context: cruonignContext });
        await processGermantriaDamage(germantriaContext);

        return result;
    };

    Object.defineProperties(wrappedApplyDamage, {
        __olegsQolWrapped: { value: true },
        __olegsQolOriginal: { value: originalApplyDamage },
    });

    Object.defineProperty(prototype, "applyDamage", {
        configurable: true,
        writable: true,
        value: wrappedApplyDamage,
    });

    log("ActorPF2e#applyDamage успешно обёрнут.");
}

/**
 * Выполняет все предварительные проверки до штатного применения урона.
 */
function inspectTriggerContext(actor, params) {
    const reject = (reason, details = {}, effectFound = false) => ({
        context: null,
        reason,
        details,
        effectFound,
    });

    if (!actor || !params) return reject("actor-or-params-missing");
    if (hasRollOption(params.rollOptions, EXTRA_ROLL_OPTION)) {
        return reject("module-extra-damage");
    }

    const effect = findBloodsprayEffect(actor);
    if (!effect) return reject("effect-not-found");

    if (effect.isExpired) {
        return reject("effect-expired", { effect: effect.name }, true);
    }

    const configuration = effect.getFlag(MODULE_ID, "bloodsprayCurse");
    if (!configuration || configuration.feature !== FEATURE_ID) {
        return reject("effect-flags-invalid", { effect: effect.name }, true);
    }

    const damage = params.damage;
    if (!damage || typeof damage === "number") {
        return reject("not-a-damage-roll", { damageType: typeof damage }, true);
    }

    const instances = Array.from(damage.instances ?? []);
    if (instances.length === 0) {
        return reject("damage-instances-empty", {}, true);
    }

    if (!isStrikeDamage(params.item, params.rollOptions, damage)) {
        return reject(
            "source-is-not-recognized-as-strike",
            {
                itemName: params.item?.name ?? null,
                itemType: params.item?.type ?? null,
                identifier:
                    damage.options?.identifier ??
                    damage.options?.damage?.identifier ??
                    null,
                rollOptions: normalizeRollOptions(params.rollOptions),
            },
            true
        );
    }

    // В смешанном броске каждый DamageInstance хранит собственный тип.
    // Суммируем все непостоянные компоненты одного типа, а не проверяем
    // только общий итог броска и не предполагаем, что нужный тип первый.
    const typedTotals = {
        piercing: 0,
        slashing: 0,
    };

    const diagnosticInstances = [];

    for (const instance of instances) {
        const type = String(instance.type ?? "");
        const total = getDamageInstanceTotal(instance);
        const persistent = Boolean(instance.persistent);

        diagnosticInstances.push({
            type,
            total,
            persistent,
            formula: instance.formula ?? null,
        });

        if (
            !persistent &&
            (type === "piercing" || type === "slashing") &&
            Number.isFinite(total)
        ) {
            typedTotals[type] += total;
        }
    }

    const qualifyingTypes = Object.entries(typedTotals)
        .filter(([, total]) => total >= TRIGGER_THRESHOLD)
        .sort(([, left], [, right]) => right - left);

    const [qualifyingType, qualifyingTotal] = qualifyingTypes[0] ?? [];

    if (!qualifyingType) {
        return reject(
            "no-qualifying-damage-component",
            {
                typedTotals,
                rollTotal: Number(damage.total ?? 0),
                instances: diagnosticInstances,
            },
            true
        );
    }

    return {
        context: {
            effectId: effect.id,
            configuration: foundry.utils.deepClone(configuration),
            damageType: qualifyingType,
            qualifyingComponentTotal: Number(qualifyingTotal),
            typedTotals,
            DamageRollClass: damage.constructor,
        },
        reason: null,
        details: {},
        effectFound: true,
    };
}

/**
 * Безопасно получает итог отдельного компонента DamageRoll.
 * В PF2e 8.3.0 штатным источником является getter total; запасные пути
 * нужны только для диагностической устойчивости при иных представлениях.
 */
function getDamageInstanceTotal(instance) {
    const candidates = [
        instance?.total,
        instance?._total,
        instance?.head?.total,
    ];

    for (const candidate of candidates) {
        const total = Number(candidate);
        if (Number.isFinite(total)) return total;
    }

    return 0;
}

/**
 * Проверяет окончательный урон после IWR и запускает добавочные броски.
 */
async function processBloodsprayTrigger({ actor, params, context, appliedDamage }) {
    const triggerMode = game.settings.get(MODULE_ID, "bloodsprayTriggerMode");

    log("Проверка срабатывания Bloodspray Curse.", {
        actor: actor.name,
        damageType: context.damageType,
        qualifyingComponentTotal: context.qualifyingComponentTotal,
        typedTotals: context.typedTotals,
        appliedDamage,
        triggerMode,
    });

    if (appliedDamage < TRIGGER_THRESHOLD) {
        log("Срабатывание пропущено: итоговый урон меньше 10.", {
            actor: actor.name,
            appliedDamage,
        });
        return;
    }

    const effect = findBloodsprayEffect(actor);
    if (!effect || effect.id !== context.effectId || effect.isExpired) {
        log("Срабатывание пропущено: настоящий эффект больше не найден.", {
            actor: actor.name,
            expectedEffectId: context.effectId,
        });
        return;
    }

    const latestConfiguration =
        effect.getFlag(MODULE_ID, "bloodsprayCurse") ?? context.configuration;

    const useRoundLimit = triggerMode !== TRIGGER_MODES.ALWAYS;
    const marker = useRoundLimit ? getRoundMarker(actor) : null;
    const triggerKey = useRoundLimit
        ? `${actor.uuid}:${effect.id}:${marker}`
        : null;

    if (
        useRoundLimit &&
        (
            latestConfiguration.lastTrigger === marker ||
            pendingTriggers.has(triggerKey)
        )
    ) {
        log("Срабатывание пропущено: эффект уже действовал в этом раунде.", {
            actor: actor.name,
            marker,
        });
        return;
    }

    if (useRoundLimit) {
        pendingTriggers.add(triggerKey);
    }

    try {
        if (useRoundLimit) {
            const updatedConfiguration = foundry.utils.deepClone(latestConfiguration);
            updatedConfiguration.lastTrigger = marker;

            // Метка ставится до добавочного броска, чтобы двойное нажатие
            // на одну карточку не создало два срабатывания.
            await effect.setFlag(MODULE_ID, "bloodsprayCurse", updatedConfiguration);
        }

        const rank = normalizeRank(latestConfiguration.rank);
        const dice = diceForRank(rank);
        const outcome =
            latestConfiguration.outcome === "failure"
                ? "failure"
                : "success";
        const language = normalizeModuleLanguage(
            latestConfiguration.language
        );
        const token = resolveTokenDocument(actor, params.token);

        await rollAndApplyExtraDamage({
            actor,
            token,
            DamageRollClass: context.DamageRollClass,
            formula: `${dice}d6[${context.damageType}]`,
            flavor: await localizeChatForFoundryLanguage(
                "bloodspray.additionalDamage",
                {
                    damageType: ["slashing", "piercing"].includes(
                        context.damageType
                    )
                        ? await localizeChatForFoundryLanguage(
                              `bloodspray.damageType.${context.damageType}`,
                              {},
                              language
                          )
                        : context.damageType,
                    dice,
                },
                language
            ),
            rollOptions: params.rollOptions,
            kind: "additional",
            sourceDamageType: context.damageType,
            language,
        });

        if (outcome === "failure") {
            await rollAndApplyExtraDamage({
                actor,
                token,
                DamageRollClass: context.DamageRollClass,
                formula: `${dice}d6[persistent,bleed]`,
                flavor: await localizeChatForFoundryLanguage(
                    "bloodspray.persistentDamage",
                    { dice },
                    language
                ),
                rollOptions: params.rollOptions,
                kind: "persistent",
                sourceDamageType: "bleed",
                language,
            });
        }

        ui.notifications.info(
            localizeModule(
                "bloodspray.triggered",
                { actor: actor.name },
                language
            )
        );

        log("Bloodspray Curse успешно сработал.", {
            actor: actor.name,
            rank,
            dice,
            outcome,
            damageType: context.damageType,
            qualifyingComponentTotal: context.qualifyingComponentTotal,
            triggerMode,
            marker,
        });
    } finally {
        if (useRoundLimit) {
            pendingTriggers.delete(triggerKey);
        }
    }
}

async function rollAndApplyExtraDamage({
    actor,
    token,
    DamageRollClass,
    formula,
    flavor,
    rollOptions,
    kind,
    sourceDamageType,
    language,
}) {
    language = normalizeModuleLanguage(language);
    if (typeof DamageRollClass !== "function") {
        throw new Error("Не удалось определить класс PF2e DamageRoll.");
    }
    if (typeof originalApplyDamage !== "function") {
        throw new Error("Не сохранён штатный обработчик ActorPF2e#applyDamage.");
    }

    const roll = await new DamageRollClass(formula).evaluate();

    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({ actor, token }),
        flavor,
        flags: {
            pf2e: {
                suppressDamageButtons: true,
            },
            [MODULE_ID]: {
                language,
                bloodsprayExtra: {
                    feature: FEATURE_ID,
                    kind,
                    sourceDamageType,
                    targetActor: actor.uuid,
                },
            },
        },
    });

    const options = new Set(normalizeRollOptions(rollOptions));
    options.add(EXTRA_ROLL_OPTION);
    options.add("origin:action:slug:bloodspray-curse");
    options.add("item:trait:curse");

    // Вызываем сохранённый штатный метод на настоящем актёре.
    // Обёртка не вызывается повторно, поэтому рекурсия исключена.
    await originalApplyDamage.call(actor, {
        damage: roll,
        token,
        item: null,
        rollOptions: options,
        skipIWR: false,
        shieldBlockRequest: false,
        breakdown: ["Bloodspray Curse"],
        notes: [],
        outcome: null,
        final: false,
    });
}

/**
 * Настраивает уже добавленный на актёра эффект-шаблон.
 */
async function configureBloodsprayEffect(
    effect,
    {
        outcome = "success",
        rank = 4,
        language = getModuleLanguage(),
    } = {}
) {
    const actor = effect?.parent;

    if (!effect || effect.type !== "effect" || actor?.documentName !== "Actor") {
        throw new Error("Для настройки не передан встроенный эффект PF2e.");
    }

    outcome = outcome === "failure" ? "failure" : "success";
    rank = normalizeRank(rank);
    language = normalizeModuleLanguage(language);
    const dice = diceForRank(rank);

    // На одной жертве сохраняется только одна копия проклятия.
    const oldEffectIds = actor.items
        .filter(
            (item) =>
                item.id !== effect.id &&
                item.type === "effect" &&
                item.getFlag(MODULE_ID, "bloodsprayCurse")?.feature === FEATURE_ID
        )
        .map((item) => item.id);

    if (oldEffectIds.length > 0) {
        await actor.deleteEmbeddedDocuments("Item", oldEffectIds);
    }

    const configured = getConfiguredBloodsprayData({
        outcome,
        rank,
        language,
    });

    await effect.update({
        name: configured.name,
        img: configured.img,
        system: configured.system,
        [`flags.${MODULE_ID}.bloodsprayCurse`]:
            configured.flags[MODULE_ID].bloodsprayCurse,
    });

    await effect.unsetFlag(MODULE_ID, "bloodsprayTemplate");

    return effect;
}

/**
 * Оставлено как программный интерфейс модуля. Пользовательский способ
 * применения — перетаскивание эффекта из сборника, макрос не требуется.
 */
async function createBloodsprayEffect(
    actor,
    {
        outcome = "success",
        rank = 4,
        language = getModuleLanguage(),
    } = {}
) {
    if (!actor) throw new Error("Не передан актёр для создания эффекта.");

    await removeBloodsprayCurse(actor);

    const configured = getConfiguredBloodsprayData({
        outcome,
        rank,
        language,
    });
    const [created] = await actor.createEmbeddedDocuments("Item", [configured]);

    return created ?? null;
}

function getConfiguredBloodsprayData({
    outcome = "success",
    rank = 4,
    language = getModuleLanguage(),
} = {}) {
    outcome = outcome === "failure" ? "failure" : "success";
    rank = normalizeRank(rank);
    language = normalizeModuleLanguage(language);

    const dice = diceForRank(rank);
    const presentation = getBloodsprayEffectPresentation({
        outcome,
        rank,
        dice,
        language,
    });

    return {
        name: presentation.name,
        type: "effect",
        img: EFFECT_ICON,
        system: {
            description: {
                value: presentation.description,
                gm: "",
            },
            rules: [],
            slug: FEATURE_ID,
            level: { value: rank },
            traits: {
                value: ["curse"],
                otherTags: [],
            },
            duration: {
                value: 1,
                unit: "minutes",
                expiry: "turn-start",
                sustained: false,
            },
            tokenIcon: { show: true },
            unidentified: false,
            fromSpell: true,
            badge: null,
            context: null,
        },
        flags: {
            [MODULE_ID]: {
                bloodsprayCurse: {
                    feature: FEATURE_ID,
                    outcome,
                    rank,
                    dice,
                    language,
                    lastTrigger: null,
                },
            },
        },
    };
}

function getBloodsprayEffectPresentation({
    outcome,
    rank,
    dice,
    language,
}) {
    language = normalizeModuleLanguage(language);
    const outcomeLabel = localizeModule(
        outcome === "failure"
            ? "bloodspray.effect.outcomeFailure"
            : "bloodspray.effect.outcomeSuccess",
        {},
        language
    );
    const replacements = { outcome: outcomeLabel, rank, dice };
    const persistent =
        outcome === "failure"
            ? localizeModule(
                  "bloodspray.effect.persistentDescription",
                  replacements,
                  language
              )
            : "";

    return {
        name: localizeModule(
            "bloodspray.effect.name",
            replacements,
            language
        ),
        description:
            localizeModule(
                "bloodspray.effect.baseDescription",
                replacements,
                language
            ) +
            persistent +
            localizeModule(
                "bloodspray.effect.metadata",
                replacements,
                language
            ),
    };
}

async function removeBloodsprayCurse(actor) {
    const ids = actor.items
        .filter(
            (item) =>
                item.type === "effect" &&
                item.getFlag(MODULE_ID, "bloodsprayCurse")?.feature === FEATURE_ID
        )
        .map((item) => item.id);

    if (ids.length > 0) {
        await actor.deleteEmbeddedDocuments("Item", ids);
    }
}

async function diagnoseBloodsprayCurse() {
    const tokens = getSelectedTokens();
    const actor = tokens[0]?.actor ?? null;
    const effect = actor ? findBloodsprayEffect(actor) : null;

    const report = {
        moduleVersion: game.modules.get(MODULE_ID)?.version ?? "unknown",
        systemVersion: game.system.version,
        wrapperInstalled: !!CONFIG.Actor.documentClass?.prototype?.applyDamage?.__olegsQolWrapped,
        actor: actor?.name ?? null,
        actorUuid: actor?.uuid ?? null,
        effect: effect?.name ?? null,
        effectExpired: effect?.isExpired ?? null,
        configuration: effect?.getFlag(MODULE_ID, "bloodsprayCurse") ?? null,
    };

    console.log(`${MODULE_TITLE} | Диагностика Bloodspray Curse`, report);
    ui.notifications.info(
        localizeModule("bloodspray.diagnosticWritten")
    );
    return report;
}

function promptForBloodsprayConfiguration(actor = null) {
    const DialogClass = foundry.appv1?.api?.Dialog ?? globalThis.Dialog;
    if (!DialogClass) {
        ui.notifications.error(
            localizeModule("common.dialogUnavailable")
        );
        return Promise.resolve(null);
    }

    return new Promise((resolve) => {
        const language = getModuleLanguage();
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            resolve(value);
        };

        const content = `
            <form class="olegs-qol bloodspray-dialog">
                <p>
                    ${localizeModule(
                        "bloodspray.dialog.intro",
                        {
                            actor: escapeHtml(
                                actor?.name ??
                                localizeModule(
                                    "bloodspray.dialog.selectedTarget",
                                    {},
                                    language
                                )
                            ),
                        },
                        language
                    )}
                </p>
                <div class="form-group">
                    <label>${localizeModule("bloodspray.dialog.outcome", {}, language)}</label>
                    <div class="form-fields">
                        <select name="outcome">
                            <option value="success">${localizeModule("degree.success", {}, language)}</option>
                            <option value="failure">${localizeModule("degree.failure", {}, language)}</option>
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label>${localizeModule("bloodspray.dialog.rank", {}, language)}</label>
                    <div class="form-fields">
                        <select name="rank">
                            <option value="4">4 — 2d6</option>
                            <option value="6">6 — 3d6</option>
                            <option value="8">8 — 4d6</option>
                            <option value="10">10 — 5d6</option>
                        </select>
                    </div>
                </div>
            </form>
        `;

        new DialogClass({
            title: localizeModule(
                "bloodspray.dialog.title",
                {},
                language
            ),
            content,
            buttons: {
                apply: {
                    icon: '<i class="fa-solid fa-droplet"></i>',
                    label: localizeModule(
                        "bloodspray.dialog.apply",
                        {},
                        language
                    ),
                    callback: ($html) => {
                        const root = getApplicationElement($html);
                        const form = root?.querySelector?.("form");
                        const formData = form ? new FormData(form) : null;
                        finish({
                            outcome: String(formData?.get("outcome") ?? "success"),
                            rank: Number(formData?.get("rank") ?? 4),
                            language,
                        });
                    },
                },
                cancel: {
                    icon: '<i class="fa-solid fa-xmark"></i>',
                    label: localizeModule("common.cancel", {}, language),
                    callback: () => finish(null),
                },
            },
            default: "apply",
            close: () => finish(null),
        }).render(true);
    });
}


function findBloodsprayEffect(actor) {
    return (
        actor?.items?.find(
            (item) =>
                item.type === "effect" &&
                item.getFlag(MODULE_ID, "bloodsprayCurse")?.feature === FEATURE_ID
        ) ?? null
    );
}

function getSelectedTokens() {
    const targeted = Array.from(game.user.targets ?? []);
    if (targeted.length > 0) return targeted;

    return Array.from(canvas?.tokens?.controlled ?? []);
}

function isStrikeDamage(item, rollOptions, damage) {
    if (item?.isOfType?.("weapon", "melee")) return true;
    if (item && ["weapon", "melee"].includes(item.type)) return true;

    const options = normalizeRollOptions(rollOptions);
    if (
        options.some(
            (option) =>
                option === "item:type:weapon" ||
                option === "item:type:melee" ||
                option === "action:slug:strike" ||
                option === "origin:action:slug:strike"
        )
    ) {
        return true;
    }

    if (
        options.includes("item:trait:attack") &&
        !options.includes("item:type:spell")
    ) {
        return true;
    }

    const embeddedItem =
        damage?.options?.damage?.item ??
        damage?.options?.item ??
        null;

    if (
        embeddedItem?.type === "weapon" ||
        embeddedItem?.type === "melee"
    ) {
        return true;
    }

    const identifier =
        damage?.options?.identifier ??
        damage?.options?.damage?.identifier ??
        "";

    return typeof identifier === "string" && /\.(?:melee|ranged)$/.test(identifier);
}

function normalizeRollOptions(rollOptions) {
    if (rollOptions instanceof Set) return Array.from(rollOptions);
    if (Array.isArray(rollOptions)) return rollOptions;
    return [];
}

function hasRollOption(rollOptions, option) {
    return normalizeRollOptions(rollOptions).includes(option);
}

function resolveAuthoritativeActor(contextActor, suppliedToken) {
    const token = resolveTokenDocument(contextActor, suppliedToken);
    if (token?.actor) return token.actor;

    if (contextActor?.isToken && contextActor?.token?.actor) {
        return contextActor.token.actor;
    }

    return game.actors.get(contextActor?.id ?? "") ?? contextActor;
}

function getRoundMarker(actor) {
    const combat = game.combat;
    const combatant =
        actor.combatant ??
        combat?.combatants?.find?.((entry) => entry.actor?.uuid === actor.uuid) ??
        null;

    if (combat && combatant && Number.isFinite(Number(combat.round))) {
        return `combat:${combat.id}:round:${Number(combat.round)}`;
    }

    const worldTime = Number(game.time?.worldTime ?? 0);
    return `world-time:${Math.floor(worldTime / 6)}`;
}

function resolveTokenDocument(actor, suppliedToken) {
    if (suppliedToken?.documentName === "Token") return suppliedToken;
    if (suppliedToken?.document?.documentName === "Token") return suppliedToken.document;
    if (actor?.token?.documentName === "Token") return actor.token;

    const active = actor?.getActiveTokens?.(false, true)?.[0];
    return active?.document ?? null;
}

function normalizeRank(rank) {
    const numericRank = Number(rank);
    return SUPPORTED_RANKS.has(numericRank) ? numericRank : 4;
}

function diceForRank(rank) {
    return 2 + Math.floor((normalizeRank(rank) - 4) / 2);
}

function log(message, data) {
    if (!game.settings.get(MODULE_ID, "debug")) return;

    if (data === undefined) {
        console.log(`${MODULE_TITLE} | ${message}`);
    } else {
        console.log(`${MODULE_TITLE} | ${message}`, data);
    }
}
