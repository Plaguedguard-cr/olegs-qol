import { runeRegistry } from "./rune-registry.mjs";
import {
    getExpandedGlossaryRunesmithContentIds,
    getKnownRunesmithContentIds,
    getOrdinaryKnownRunesmithContentIds,
    getRunicRepertoireMaximum,
    getRunesmithCharacterLevel,
    hasExpandedGlossary,
} from "./repertoire-app.mjs";
import {
    buildNormalizedRunicApplications,
    canEtchRunesmithRune,
    getEtchedRunesMaximum,
    getEtchedRunesUsedSlots,
    getRunicApplicationConfigurationState,
} from "./etched-runes.mjs";
import {
    getRunesmithDiacriticCooldownUnavailableKey,
    isRunesmithDiacriticOnCooldown,
} from "./diacritic-cooldowns.mjs";

const MODULE_ID = "olegs-qol";
const RUNESMITH_LEVELS = Object.freeze([1, 5, 9, 13, 17]);
const EXPECTED_RUNE_COUNT = 44;
const ULGATUS_CONTENT_ID = "runesmith.rune.ulgatus";

function clone(value) {
    if (value === undefined) return undefined;
    if (globalThis.foundry?.utils?.deepClone) return foundry.utils.deepClone(value);
    return JSON.parse(JSON.stringify(value));
}

function readApplications(actor, placement) {
    const value = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.[placement];
    return Array.isArray(value) ? value : [];
}

function getUlgatusCooldownApplication(actor) {
    for (const placement of ["etched", "traced"]) {
        const application = readApplications(actor, placement).find((entry) =>
            entry?.contentId === ULGATUS_CONTENT_ID &&
            entry?.options?.ulgatusState === "cooldown" &&
            typeof entry.applicationId === "string" && entry.applicationId
        );
        if (application) return { applicationId: application.applicationId, placement };
    }
    return null;
}

function warning(code, details = {}) {
    return Object.freeze({ code, ...details });
}

function findRawApplication(actor, normalized) {
    const applications = readApplications(actor, normalized.placement);
    const byId = applications.find((application) =>
        application?.applicationId === normalized.applicationId
    );
    return byId ?? applications[normalized.sourceIndex] ?? null;
}

async function buildApplicationView(actor, normalized, knownContentIds, actionRegistry) {
    const application = findRawApplication(actor, normalized);
    const contentId = typeof application?.contentId === "string" ? application.contentId : null;
    const record = contentId ? runeRegistry.get(contentId) : null;
    const configuration = await getRunicApplicationConfigurationState(application);
    const warnings = [];

    if (!normalized.status?.available) {
        warnings.push(warning(normalized.status?.reason ?? "application-unavailable"));
    }
    if (!record) warnings.push(warning("rune-not-found", { contentId }));
    else if (!knownContentIds.has(contentId)) warnings.push(warning("rune-not-known", { contentId }));
    if (configuration.required && !configuration.complete) {
        warnings.push(warning("configuration-required", { contentId }));
    }
    // Feat-granted diacritics are virtual records and intentionally have no
    // compendium UUID. Their stable contentId is sufficient for the existing
    // attach/replace/remove application lifecycle.
    if (application?.diacritic && !normalized.diacritic?.contentId) {
        warnings.push(warning("diacritic-not-found", {
            contentId: application.diacritic.contentId ?? null,
        }));
    }

    const actionContext = {
        actor,
        contentId,
        placement: normalized.placement,
        applicationId: normalized.applicationId,
        record,
        application,
        normalized,
        configuration,
        hasDiacritic: Boolean(normalized.diacritic?.contentId),
    };

    return Object.freeze({
        applicationId: normalized.applicationId,
        contentId,
        placement: normalized.placement,
        sequence: Number.isInteger(application?.sequence) ? application.sequence : null,
        rune: Object.freeze({
            contentId,
            uuid: normalized.rune?.uuid ?? record?.uuid ?? null,
            name: normalized.rune?.name ?? record?.name ?? null,
            img: normalized.rune?.img ?? record?.img ?? null,
            level: record?.level ?? null,
            traits: Object.freeze([...(record?.traits ?? [])]),
        }),
        bearer: Object.freeze({
            actorUuid: application?.bearerActorUuid ?? normalized.target?.actorUuid ?? null,
            tokenUuid: application?.bearerTokenUuid ?? null,
        }),
        target: Object.freeze({ ...(normalized.target ?? {}) }),
        configuration: Object.freeze({
            required: configuration.required,
            complete: configuration.complete,
            value: clone(configuration.value),
        }),
        diacritic: normalized.diacritic?.contentId ? Object.freeze({
            applicationId: application?.diacritic?.applicationId ?? null,
            contentId: normalized.diacritic.contentId,
            uuid: normalized.diacritic.uuid,
            virtual: normalized.diacritic.virtual === true,
            name: normalized.diacritic.name ?? null,
            img: normalized.diacritic.img ?? null,
        }) : null,
        lifecycle: normalized.lifecycle ? Object.freeze({ ...normalized.lifecycle }) : null,
        status: Object.freeze({ ...(normalized.status ?? { available: false, reason: "invalid-application" }) }),
        warnings: Object.freeze(warnings),
        actions: actionRegistry?.getActions(actionContext) ?? Object.freeze([]),
        sourceIndex: normalized.sourceIndex,
    });
}

/**
 * Presentation-neutral snapshot consumed by the current Handlebars adapter and
 * by future Runic Entry renderers. It contains no HTML, DOM nodes, or listeners.
 */
export async function buildRunicEntryViewModel(actor, { actionRegistry = null, resolve } = {}) {
    const summary = await runeRegistry.initialize();
    const registered = summary?.total === EXPECTED_RUNE_COUNT ? runeRegistry.getAll() : [];
    const registryAvailable = registered.length === EXPECTED_RUNE_COUNT;
    const records = registryAvailable ? registered : [];
    const knownContentIds = getKnownRunesmithContentIds(actor);
    const ordinaryKnownContentIds = getOrdinaryKnownRunesmithContentIds(actor);
    const expandedGlossaryContentIds = getExpandedGlossaryRunesmithContentIds(actor);
    const expandedGlossaryEnabled = hasExpandedGlossary(actor);
    const actorLevel = getRunesmithCharacterLevel(actor) ?? 0;
    const maximum = getRunicRepertoireMaximum(actor) ?? 0;
    const warnings = [];
    const knownRecords = [];

    if (!registryAvailable) warnings.push(warning("registry-unavailable"));
    for (const contentId of knownContentIds) {
        if (!runeRegistry.has(contentId)) {
            warnings.push(warning("known-rune-not-found", { contentId }));
        }
    }

    for (const record of records) {
        if (!knownContentIds.has(record.contentId)) continue;
        const cooldown = isRunesmithDiacriticOnCooldown(actor, record.contentId);
        const cooldownUnavailableKey = cooldown
            ? getRunesmithDiacriticCooldownUnavailableKey(record.contentId)
            : null;
        const ulgatusCooldown = record.contentId === ULGATUS_CONTENT_ID
            ? getUlgatusCooldownApplication(actor)
            : null;
        const unavailable = record.level > actorLevel || cooldown;
        const canEtch = canEtchRunesmithRune(actor, record);
        const canTrace = record.kind === "rune" && !unavailable &&
            Boolean(game.user?.isGM || actor?.isOwner);
        const actionContext = {
            actor,
            contentId: record.contentId,
            placement: "repertoire",
            applicationId: ulgatusCooldown?.applicationId ?? null,
            record,
            unavailable,
            canEtch,
            canTrace,
            cooldown: cooldown || ulgatusCooldown
                ? { active: true, applicationId: ulgatusCooldown?.applicationId ?? null }
                : null,
        };
        knownRecords.push(Object.freeze({
            documentId: record.documentId,
            uuid: record.uuid,
            contentId: record.contentId,
            name: record.name,
            img: record.img,
            level: record.level,
            kind: record.kind,
            usage: Object.freeze([...record.usage]),
            traits: Object.freeze([...record.traits]),
            placement: "repertoire",
            applicationId: null,
            status: Object.freeze({
                available: !unavailable,
                reason: cooldown ? "diacritic-cooldown" : unavailable ? "level-unavailable" : null,
                cooldownUnavailableKey,
            }),
            warnings: Object.freeze(unavailable ? [warning(cooldown ? "diacritic-cooldown" : "level-unavailable", {
                level: record.level,
                cooldownUnavailableKey,
            })] : []),
            actions: actionRegistry?.getActions(actionContext) ?? Object.freeze([]),
        }));
    }

    const groups = RUNESMITH_LEVELS.map((level) => {
        const runes = knownRecords.filter((record) => record.level === level);
        return Object.freeze({ level, runes: Object.freeze(runes), count: runes.length, empty: runes.length === 0 });
    });
    const normalizedApplications = await buildNormalizedRunicApplications(actor, { resolve });
    const applications = [];
    for (const normalized of normalizedApplications) {
        applications.push(await buildApplicationView(
            actor,
            normalized,
            knownContentIds,
            actionRegistry
        ));
    }
    const etched = applications.filter((application) => application.placement === "etched");
    const traced = applications.filter((application) => application.placement === "traced");
    const tattoo = applications.filter((application) => application.placement === "tattoo");
    const ordinaryCurrent = [...ordinaryKnownContentIds].filter((contentId) =>
        runeRegistry.has(contentId)
    ).length;

    return Object.freeze({
        actorUuid: actor?.uuid ?? null,
        actorLevel,
        registryAvailable,
        warnings: Object.freeze(warnings),
        repertoire: Object.freeze({
            knownContentIds: Object.freeze([...knownContentIds]),
            current: knownRecords.length,
            maximum,
            overLimit: ordinaryCurrent > maximum,
            ordinaryCurrent,
            expandedGlossary: Object.freeze({
                enabled: expandedGlossaryEnabled,
                current: expandedGlossaryEnabled
                    ? [...expandedGlossaryContentIds].filter((contentId) => {
                        const record = runeRegistry.get(contentId);
                        return Boolean(record && record.level <= 9 && record.level <= actorLevel);
                    }).length
                    : 0,
                maximum: 2,
            }),
            groups: Object.freeze(groups),
        }),
        etched: Object.freeze({
            current: etched.length,
            usedSlots: getEtchedRunesUsedSlots(readApplications(actor, "etched")),
            maximum: getEtchedRunesMaximum(actor) ?? 0,
            applications: Object.freeze(etched),
        }),
        traced: Object.freeze({
            current: traced.length,
            applications: Object.freeze(traced),
        }),
        tattoo: Object.freeze({
            current: tattoo.length,
            applications: Object.freeze(tattoo),
        }),
        applications: Object.freeze(applications),
    });
}
