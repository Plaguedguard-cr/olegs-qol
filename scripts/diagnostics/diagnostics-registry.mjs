import { AFTERIMAGE_EFFECT_SLUG, getAfterimageData, isAfterimageToken } from "../afterimage.mjs";
import { getHushTransientDiagnostics } from "../hush.mjs";
import { getPartTheVeilConcealed } from "../veil-dancer-part-the-veil.mjs";

const MODULE_ID = "olegs-qol";
const OWNER = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OWNER ?? 3;
const OBSERVER = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OBSERVER ?? 2;

const localize = (key, data = {}) => game.i18n.format(`OLEGSQOL.diagnostics.${key}`, data);
const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isActor = (value) => value?.documentName === "Actor";
const owns = (actor, user = game.user) => Boolean(actor?.isOwner || actor?.testUserPermission?.(user, OWNER));
const observes = (actor, user = game.user) => Boolean(actor?.testUserPermission?.(user, OBSERVER) || owns(actor, user));
const visible = (token) => token?.hidden !== true && (!token?.object || token.object.visible !== false);
const issue = (id, feature, severity, message, details = []) => ({ id, feature, severity, message, details: details.filter(Boolean) });

async function resolveUuid(uuid) {
    if (typeof uuid !== "string" || !uuid) return null;
    try { return await fromUuid(uuid); } catch { return null; }
}
function scenes(context) { return context.isGM ? [...(game.scenes ?? [])] : (canvas?.scene ? [canvas.scene] : []); }
function tokens(context) {
    return scenes(context).flatMap((scene) => [...(scene?.tokens ?? [])].filter((token) =>
        context.isGM || (visible(token) && observes(token.actor, context.user))));
}
function actors(context) {
    const results = new Map();
    for (const actor of game.actors ?? []) if (context.isGM || owns(actor, context.user)) results.set(actor.uuid, actor);
    for (const token of tokens(context)) if (isActor(token.actor) && (context.isGM || owns(token.actor, context.user))) results.set(token.actor.uuid, token.actor);
    return [...results.values()];
}
function allTokens() { return [...(game.scenes ?? [])].flatMap((scene) => [...(scene?.tokens ?? [])]); }
function actorDetail(actor, context) { return context.isGM ? localize("detail.actorGm", { name: actor.name ?? actor.id, uuid: actor.uuid }) : localize("detail.actor", { name: actor.name ?? actor.id }); }
function tokenDetail(token, context) {
    const scene = token.parent;
    const sceneLabel = context.isGM ? localize("detail.sceneGm", { name: scene?.name ?? scene?.id ?? "?", uuid: scene?.uuid ?? "?" }) : localize("detail.scene", { name: scene?.name ?? "?" });
    return `${sceneLabel}; ${localize("detail.token", { name: token.name ?? token.id })}`;
}
function documentDetail(document, context) { return context.isGM ? localize("detail.document", { uuid: document?.uuid ?? document?.id ?? "?" }) : null; }
function applications(actor) {
    const values = actor?.flags?.[MODULE_ID]?.runesmith?.applications;
    return isObject(values) ? Object.entries(values).flatMap(([placement, entries]) => Array.isArray(entries) ? entries.map((application) => ({ placement, application })) : []) : [];
}
function applicationById(actor, applicationId) { return applications(actor).find(({ application }) => application?.applicationId === applicationId) ?? null; }

async function scanAfterimage(context) {
    const results = [], knownTokens = context.isGM ? allTokens() : tokens(context);
    for (const token of tokens(context).filter(isAfterimageToken)) {
        const state = getAfterimageData(token), owner = await resolveUuid(state?.ownerActorUuid);
        if (!isActor(owner)) {
            if (context.isGM) results.push(issue("AFTERIMAGE_MISSING_OWNER", "Afterimage", "Broken", localize("issues.afterimageMissingOwner"), [tokenDetail(token, context), documentDetail(token, context)]));
            continue;
        }
        if (!context.isGM && !owns(owner, context.user)) continue;
        const lifecycle = [...(token.actor?.itemTypes?.effect ?? [])].some((effect) => {
            const data = effect?.flags?.[MODULE_ID]?.afterimage;
            return effect?.system?.slug === AFTERIMAGE_EFFECT_SLUG && data?.lifecycle === true && data?.afterimageId === state.id && data?.ownerActorUuid === state.ownerActorUuid;
        });
        if (!lifecycle) results.push(issue("AFTERIMAGE_MISSING_LIFECYCLE", "Afterimage", "Broken", localize("issues.afterimageMissingLifecycle"), [actorDetail(owner, context), tokenDetail(token, context), documentDetail(token, context)]));
    }
    const scanActors = context.isGM ? [...(game.actors ?? []), ...knownTokens.map((token) => token.actor).filter(isActor)] : actors(context);
    const seen = new Set();
    for (const actor of scanActors) for (const effect of actor?.itemTypes?.effect ?? []) {
        if (seen.has(effect.uuid)) continue;
        seen.add(effect.uuid);
        const data = effect?.flags?.[MODULE_ID]?.afterimage;
        if (effect?.system?.slug !== AFTERIMAGE_EFFECT_SLUG || data?.lifecycle !== true || typeof data.afterimageId !== "string" || typeof data.ownerActorUuid !== "string") continue;
        const token = knownTokens.find((entry) => isAfterimageToken(entry) && getAfterimageData(entry)?.id === data.afterimageId && getAfterimageData(entry)?.ownerActorUuid === data.ownerActorUuid);
        if (!token) results.push(issue("AFTERIMAGE_MISSING_TOKEN", "Afterimage", "Broken", localize("issues.afterimageMissingToken"), [actorDetail(actor, context), documentDetail(effect, context)]));
    }
    return results;
}
function scanPartTheVeil(context) {
    const results = [];
    for (const actor of actors(context)) for (const effect of actor?.itemTypes?.effect ?? []) {
        const data = effect?.flags?.[MODULE_ID]?.partTheVeil;
        if (effect?.system?.slug !== "olegs-qol-part-the-veil" || !isObject(data)) continue;
        const details = [actorDetail(actor, context), documentDetail(effect, context)];
        if (data.actorUuid !== actor.uuid) results.push(issue("PART_THE_VEIL_INVALID_OWNER", "Part the Veil", "Broken", localize("issues.partTheVeilInvalidOwner"), details));
        else if (!getPartTheVeilConcealed(effect)) results.push(issue("PART_THE_VEIL_MISSING_CONCEALED", "Part the Veil", "Broken", localize("issues.partTheVeilMissingConcealed"), details));
    }
    return results;
}
async function scanHush(context) {
    const results = [], scopedActors = actors(context);
    for (const actor of scopedActors) for (const effect of actor?.itemTypes?.effect ?? []) {
        const data = effect?.flags?.[MODULE_ID]?.hushImmunity;
        if (data?.marker !== "olegs-qol-hush-immunity" || typeof data.sourceActorUuid !== "string") continue;
        if (!isActor(await resolveUuid(data.sourceActorUuid))) results.push(issue("HUSH_IMMUNITY_MISSING_SOURCE", "Hush", "Broken", localize("issues.hushImmunityMissingSource"), [actorDetail(actor, context), documentDetail(effect, context)]));
    }
    for (const tracker of getHushTransientDiagnostics()) {
        if (!context.isGM && !scopedActors.some((actor) => actor.uuid === tracker.sourceActorUuid)) continue;
        results.push(issue("HUSH_STALE_TRACKER", "Hush", "Warning", localize("issues.hushStaleTracker")));
    }
    return results;
}
async function scanRunesmithApplications(context) {
    const results = [];
    for (const actor of actors(context)) for (const { placement, application } of applications(actor)) {
        if (!isObject(application) || typeof application.applicationId !== "string" || !application.applicationId) continue;
        const details = [actorDetail(actor, context), context.isGM ? localize("detail.application", { id: application.applicationId, placement }) : null];
        if (application.targetKind !== "custom" && typeof application.bearerActorUuid === "string" && !isActor(await resolveUuid(application.bearerActorUuid))) { results.push(issue("RUNESMITH_MISSING_BEARER", "Runesmith", "Broken", localize("issues.runesmithMissingBearer"), details)); continue; }
        if (typeof application.bearerTokenUuid === "string" && application.bearerTokenUuid && (await resolveUuid(application.bearerTokenUuid))?.documentName !== "Token") results.push(issue("RUNESMITH_MISSING_BEARER_TOKEN", "Runesmith", "Broken", localize("issues.runesmithMissingBearerToken"), details));
        if (typeof application.targetUuid === "string" && application.targetUuid && !await resolveUuid(application.targetUuid)) results.push(issue("RUNESMITH_MISSING_TARGET", "Runesmith", "Broken", localize("issues.runesmithMissingTarget"), details));
        const regionUuid = application?.options?.xinsala?.regionUuid;
        if (typeof regionUuid === "string" && regionUuid && !await resolveUuid(regionUuid)) results.push(issue("RUNESMITH_MISSING_REGION", "Runesmith", "Broken", localize("issues.runesmithMissingRegion"), details));
    }
    return results;
}
async function scanRunesmithEffects(context) {
    const results = [], scanActors = context.isGM ? [...(game.actors ?? []), ...allTokens().map((token) => token.actor).filter(isActor)] : actors(context), seen = new Set();
    for (const actor of scanActors) for (const effect of actor?.itemTypes?.effect ?? []) {
        if (seen.has(effect.uuid)) continue;
        seen.add(effect.uuid);
        const flags = effect?.flags?.[MODULE_ID], data = flags?.passiveRuneEffect ?? flags?.tracedRunePlaceholder;
        if (!isObject(data) || typeof data.applicationId !== "string" || typeof data.sourceActorUuid !== "string") continue;
        const source = await resolveUuid(data.sourceActorUuid), application = isActor(source) ? applicationById(source, data.applicationId) : null;
        if (!application) results.push(issue("RUNESMITH_ORPHAN_EFFECT", "Runesmith", "Broken", localize("issues.runesmithOrphanEffect"), [actorDetail(actor, context), documentDetail(effect, context), context.isGM ? localize("detail.application", { id: data.applicationId, placement: application?.placement ?? "?" }) : null]));
    }
    return results;
}

/** Stable extension contract: id, feature, and a read-only scan(context). */
export const DIAGNOSTIC_REGISTRY = Object.freeze([
    Object.freeze({ id: "afterimage", feature: "Afterimage", scan: scanAfterimage }),
    Object.freeze({ id: "part-the-veil", feature: "Part the Veil", scan: scanPartTheVeil }),
    Object.freeze({ id: "hush", feature: "Hush", scan: scanHush }),
    Object.freeze({ id: "runesmith-applications", feature: "Runesmith", scan: scanRunesmithApplications }),
    Object.freeze({ id: "runesmith-effects", feature: "Runesmith", scan: scanRunesmithEffects }),
]);
function environment() {
    const module = game.modules?.get(MODULE_ID);
    return { moduleVersion: module?.version ?? localize("unknown"), foundryVersion: game.version ?? game.release?.version ?? localize("unknown"), pf2eVersion: game.system?.version ?? localize("unknown"), socketLib: game.modules?.get("socketlib")?.active === true && Boolean(globalThis.socketlib), sequencer: game.modules?.get("sequencer")?.active === true && Boolean(globalThis.Sequencer), activeGM: Boolean(game.users?.activeGM) };
}
export async function scanDiagnostics() {
    const context = { user: game.user, isGM: Boolean(game.user?.isGM) }, issues = [];
    for (const entry of DIAGNOSTIC_REGISTRY) try { issues.push(...await entry.scan(context)); }
    catch (error) { console.warn("Oleg's QoL | Diagnostics check failed.", { id: entry.id, error }); issues.push(issue("DIAGNOSTIC_CHECK_UNAVAILABLE", entry.feature, "Warning", localize("issues.checkUnavailable", { feature: entry.feature }))); }
    const status = environment();
    if (!status.activeGM) issues.push(issue("ACTIVE_GM_MISSING", "Environment", "Warning", localize("issues.activeGmMissing")));
    return { environment: status, issues, scannedAt: new Date().toISOString(), isGM: context.isGM };
}
export function buildDiagnosticReport(result) {
    const status = result?.environment ?? environment(), lines = ["Oleg's QoL Diagnostic Report", "", `Oleg's QoL: ${status.moduleVersion}`, `Foundry: ${status.foundryVersion}`, `PF2e: ${status.pf2eVersion}`, "", `SocketLib: ${status.socketLib ? "active" : "missing"}`, `Sequencer: ${status.sequencer ? "active" : "missing"}`, `Active GM: ${status.activeGM ? "yes" : "no"}`, "", "Issues:"];
    if (!result?.issues?.length) lines.push("None");
    for (const entry of result?.issues ?? []) lines.push(`[${entry.id}]`, `Feature: ${entry.feature}`, `Severity: ${entry.severity}`, `Message: ${entry.message}`, ...(entry.details ?? []), "");
    return lines.join("\n").trimEnd();
}
