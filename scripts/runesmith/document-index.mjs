const MODULE_ID = "olegs-qol";
const REMINDER_RUNES = new Set(["ranshu", "camonica", "lyskel", "zohk"].map((slug) => `runesmith.rune.${slug}`));
const LORE_RUNES = new Set(["runesmith.rune.sertum", "runesmith.rune.tilus"]);

/** Index only the documents used by event-driven reconciliation. */
class RuneDocumentIndex {
    #documents = new Map();
    #buckets = new Map();

    set(document, keys) {
        const uuid = document?.uuid;
        if (!uuid) return;
        this.delete(uuid);
        if (!keys.size) return;
        this.#documents.set(uuid, keys);
        for (const key of keys) {
            if (!this.#buckets.has(key)) this.#buckets.set(key, new Map());
            this.#buckets.get(key).set(uuid, document);
        }
    }

    delete(uuid) {
        for (const key of this.#documents.get(uuid) ?? []) {
            const bucket = this.#buckets.get(key);
            bucket.delete(uuid);
            if (!bucket.size) this.#buckets.delete(key);
        }
        this.#documents.delete(uuid);
    }

    get(key) { return [...(this.#buckets.get(key)?.values() ?? [])]; }
    has(uuid, key) { return key ? this.#documents.get(uuid)?.has(key) ?? false : this.#documents.has(uuid); }
    clear() { this.#documents.clear(); this.#buckets.clear(); }
}

const sources = new RuneDocumentIndex();
const effects = new RuneDocumentIndex();
const regions = new RuneDocumentIndex();
const tokens = new RuneDocumentIndex();
const messages = new RuneDocumentIndex();
const syntheticActorUuids = new Map();
let sourcesInitialized = false;
let effectsInitialized = false;
let regionsInitialized = false;
let syntheticInitialized = false;
let messageCount = -1;

function indexSource(actor) {
    if (actor?.isToken ? !syntheticInitialized : !sourcesInitialized) return;
    const applications = actor?.flags?.[MODULE_ID]?.runesmith?.applications;
    if (!applications) {
        sources.delete(actor?.uuid);
        return;
    }
    const keys = new Set();
    for (const placement of ["etched", "traced", "tattoo"]) {
        const list = applications?.[placement];
        if (!Array.isArray(list)) continue;
        for (const application of list) {
            if (!application) continue;
            if (actor.isToken && (placement !== "traced" || application.sourceActorUuid !== actor.uuid)) continue;
            const { contentId, targetKind, targetUuid, bearerActorUuid, lifecycle } = application;
            if (placement !== "traced") {
                if (targetKind === "item" && targetUuid) keys.add(`item:${targetUuid}`);
                if (LORE_RUNES.has(contentId) && bearerActorUuid) keys.add(`lore:${bearerActorUuid}`);
            }
            if (placement === "tattoo") continue;
            if (REMINDER_RUNES.has(contentId) && bearerActorUuid) keys.add(`reminder:${bearerActorUuid}`);
            if (contentId === "runesmith.rune.ochygholl") keys.add("ochygholl");
            if (contentId === "runesmith.rune.xinsala") keys.add("xinsala");
            if (placement === "traced" && lifecycle?.mode === "combat" && lifecycle.combatId) {
                keys.add("traced");
                keys.add(`traced:${lifecycle.combatId}`);
            }
        }
    }
    sources.set(actor, keys);
}

function indexEffect(item) {
    if (!effectsInitialized || item?.type !== "effect" || !item.actor?.uuid) return;
    const flags = item.flags?.[MODULE_ID];
    if (!flags) { effects.delete(item.uuid); return false; }
    const keys = new Set();
    const jurroz = flags?.jurrozInvocationEffect;
    if (jurroz?.state === "applied" && jurroz.lifecycle?.combatId) keys.add(`jurroz:${jurroz.lifecycle.combatId}`);
    if (typeof flags?.nextStrikeEffect?.invocationId === "string") {
        keys.add("nextStrikeEffect");
        keys.add(`nextStrikeEffect:${flags.nextStrikeEffect.lifecycle?.combatId ?? ""}`);
    }
    if (flags?.rovanEntombed) keys.add("rovanEntombed");
    if (flags?.tracedRunePlaceholder) keys.add("tracedRunePlaceholder");
    const inherited = keys.size > 0;
    if (inherited && !item.actor.isToken) keys.add("inheritedEffect");
    const xinsala = flags?.xinsalaPassive;
    if (!item.actor.isToken && xinsala?.contentId === "runesmith.rune.xinsala") {
        keys.add("xinsalaPassive");
        keys.add(`xinsalaSource:${xinsala.sourceActorUuid}`);
        keys.add(`xinsalaPassive:${xinsala.sourceActorUuid}:${xinsala.applicationId}`);
    }
    const passive = flags.passiveRuneEffect;
    if (!item.actor.isToken && typeof passive?.applicationId === "string") {
        keys.add("passive");
        if (passive.sourceActorUuid) {
            keys.add(`passive:${passive.sourceActorUuid}`);
            keys.add(`passive:${passive.sourceActorUuid}:${passive.applicationId}`);
        } else keys.add("legacyPassive");
    }
    if (keys.size) keys.add(`actor:${item.actor.uuid}`);
    effects.set(item, keys);
    return inherited;
}

function indexActor(actor) {
    if (!actor?.uuid) return;
    for (const item of effects.get(`actor:${actor.uuid}`)) effects.delete(item.uuid);
    indexSource(actor);
    if (effectsInitialized) for (const item of actor.itemTypes?.effect ?? []) indexEffect(item);
}

function forgetActor(uuid) {
    sources.delete(uuid);
    for (const item of effects.get(`actor:${uuid}`)) effects.delete(item.uuid);
}

function indexToken(token) {
    if (!syntheticInitialized) return;
    forgetToken(token);
    if (token.actorLink || !token.actorId) return;
    tokens.set(token, new Set([token.actorId, `scene:${token.parent?.id}`]));
    const actor = token.actor;
    if (!actor?.uuid) return;
    syntheticActorUuids.set(token.uuid, actor.uuid);
    indexActor(actor);
}

function forgetToken(token) {
    tokens.delete(token.uuid);
    const uuid = syntheticActorUuids.get(token.uuid);
    if (uuid) forgetActor(uuid);
    syntheticActorUuids.delete(token.uuid);
}

function indexRegion(region) {
    if (!regionsInitialized) return;
    const flags = region.flags?.[MODULE_ID];
    const xinsala = flags?.xinsalaRegion;
    const keys = new Set();
    if (xinsala?.contentId === "runesmith.rune.xinsala") {
        keys.add("xinsala");
        keys.add(`xinsala:${region.parent?.uuid}`);
        keys.add(`xinsala:${xinsala.sourceActorUuid}:${xinsala.applicationId}:${xinsala.placement}`);
    }
    if (flags?.lyskelSnowRegion) keys.add("lyskelSnowRegion");
    if (keys.size) keys.add(`scene:${region.parent?.id}`);
    regions.set(region, keys);
}

function indexSceneTokens(scene) {
    for (const token of tokens.get(`scene:${scene.id}`)) forgetToken(token);
    for (const token of scene.tokens ?? []) indexToken(token);
}

function indexSceneRegions(scene) {
    for (const region of regions.get(`scene:${scene.id}`)) regions.delete(region.uuid);
    for (const region of scene.regions ?? []) indexRegion(region);
}

function seedRuneSources() {
    if (sourcesInitialized) return;
    sourcesInitialized = true;
    for (const actor of game.actors ?? []) indexSource(actor);
}

function seedRuneEffects() {
    if (effectsInitialized) return;
    effectsInitialized = true;
    for (const actor of game.actors ?? []) {
        for (const item of actor.itemTypes?.effect ?? []) indexEffect(item);
    }
}

function seedRuneRegions() {
    if (regionsInitialized) return;
    regionsInitialized = true;
    for (const scene of game.scenes ?? []) indexSceneRegions(scene);
}

function seedSyntheticDocuments() {
    if (syntheticInitialized) return;
    seedRuneEffects();
    syntheticInitialized = true;
    for (const scene of game.scenes ?? []) indexSceneTokens(scene);
}

export function getIndexedRuneSources(key) {
    seedRuneSources();
    if (key === "traced" || key.startsWith("traced:")) seedSyntheticDocuments();
    return sources.get(key);
}

export function getIndexedRuneEffects(key) {
    seedRuneEffects();
    if (key === "rovanEntombed" || key === "tracedRunePlaceholder" ||
        key.startsWith("jurroz:") || key.startsWith("nextStrikeEffect")) seedSyntheticDocuments();
    return effects.get(key);
}

export function getIndexedRuneRegions(key) {
    seedRuneRegions();
    return regions.get(key);
}

function indexMessage(message) {
    const flags = message.flags?.[MODULE_ID];
    const context = message.flags?.pf2e?.context;
    const check = typeof context?.identifier === "string" && context.identifier.startsWith(`${MODULE_ID}.`);
    const damage = context?.type === "damage-roll";
    if (!flags && !check && !damage) {
        messages.delete(message.uuid);
        return;
    }
    const keys = new Set();
    for (const [flag, data] of Object.entries(flags ?? {})) {
        if (typeof data?.invocationId === "string") keys.add(`invocation:${flag}:${data.invocationId}`);
        if (typeof data?.reminderKey === "string") keys.add(`reminder:${flag}:${data.reminderKey}`);
    }
    const invocation = flags?.runesmithInvoke;
    if (invocation?.sourceActorUuid && invocation.contentId) {
        keys.add(`invoke:${invocation.sourceActorUuid}:${invocation.contentId}:${invocation.applicationId}`);
    }
    if (check) keys.add(`check:${context.identifier}`);
    if (damage) {
        const prefix = "olegs-qol:orbiting-runestone:";
        const option = context.options?.find?.((option) => typeof option === "string" && option.startsWith(prefix));
        if (option) keys.add(`orbitingDamage:${option.slice(prefix.length)}`);
    }
    if (flags?.orbitingRunestone?.operationId) keys.add(`orbitingStrike:${flags.orbitingRunestone.operationId}`);
    if ([flags?.rehgogDamageReservation, flags?.marssylDamageReservation].some((data) => data?.state === "processing" && typeof data.temporaryEffectId === "string")) {
        keys.add("processingDamage");
    }
    messages.set(message, keys);
}

export function getIndexedRuneMessages(key) {
    // Foundry can load older chat batches without emitting create hooks.
    if (messageCount !== game.messages?.size) {
        messages.clear();
        for (const message of game.messages ?? []) indexMessage(message);
        messageCount = game.messages?.size ?? 0;
    }
    return messages.get(key).filter((message) => game.messages?.get(message.id) === message)
        .sort((a, b) => a.timestamp - b.timestamp);
}

function refreshEffect(item) {
    if (!effectsInitialized || item?.type !== "effect") return;
    const actor = item.actor;
    // Linked world Effects may be inherited by already loaded unlinked actors.
    const related = effects.has(item.uuid, "inheritedEffect");
    const indexed = indexEffect(item);
    if (!actor?.isToken && (related || indexed)) {
        for (const token of tokens.get(actor?.id)) indexToken(token);
    }
}

export function registerRuneDocumentIndexHooks() {
    Hooks.on("createChatMessage", (message) => {
        indexMessage(message);
        if (messageCount >= 0) messageCount++;
    });
    Hooks.on("updateChatMessage", (message, changes) => {
        const flags = changes.flags;
        if (flags && (messages.has(message.uuid) || [MODULE_ID, `-=${MODULE_ID}`, "-=pf2e"].some((key) => Object.hasOwn(flags, key)) ||
            (flags.pf2e && (Object.hasOwn(flags.pf2e, "context") || Object.hasOwn(flags.pf2e, "-=context"))))) indexMessage(message);
    });
    Hooks.on("deleteChatMessage", (message) => {
        messages.delete(message.uuid);
        if (messageCount >= 0) messageCount--;
    });
    Hooks.on("createActor", indexActor);
    Hooks.on("updateActor", (actor, changes) => {
        if (Object.hasOwn(changes, "items")) indexActor(actor);
        else if (changes.flags && (sources.has(actor.uuid) ||
            Object.hasOwn(changes.flags, MODULE_ID) || Object.hasOwn(changes.flags, `-=${MODULE_ID}`))) indexSource(actor);
    });
    Hooks.on("deleteActor", (actor) => {
        forgetActor(actor.uuid);
        for (const token of tokens.get(actor.id)) forgetToken(token);
    });
    Hooks.on("createItem", refreshEffect);
    Hooks.on("updateItem", (item, changes) => {
        if (Object.hasOwn(changes, "flags")) refreshEffect(item);
    });
    Hooks.on("deleteItem", (item) => {
        const actor = item.actor;
        const related = effects.has(item.uuid, "inheritedEffect");
        effects.delete(item.uuid);
        if (related && !actor?.isToken) for (const token of tokens.get(actor?.id)) indexToken(token);
    });
    Hooks.on("createToken", indexToken);
    Hooks.on("updateToken", (token, changes) => {
        if (["actorId", "actorLink", "delta"].some((key) => Object.hasOwn(changes, key))) indexToken(token);
    });
    Hooks.on("deleteToken", forgetToken);
    Hooks.on("createRegion", indexRegion);
    Hooks.on("updateRegion", (region, changes) => {
        if (Object.hasOwn(changes, "flags")) indexRegion(region);
    });
    Hooks.on("deleteRegion", (region) => regions.delete(region.uuid));
    Hooks.on("createScene", (scene) => {
        if (syntheticInitialized) indexSceneTokens(scene);
        if (regionsInitialized) indexSceneRegions(scene);
    });
    Hooks.on("updateScene", (scene, changes) => {
        if (syntheticInitialized && Object.hasOwn(changes, "tokens")) indexSceneTokens(scene);
        if (regionsInitialized && Object.hasOwn(changes, "regions")) indexSceneRegions(scene);
    });
    Hooks.on("deleteScene", (scene) => {
        for (const token of scene.tokens ?? []) forgetToken(token);
        for (const region of scene.regions ?? []) regions.delete(region.uuid);
    });
}
