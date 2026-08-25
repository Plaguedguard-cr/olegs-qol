const MODULE_ID = "olegs-qol";

export const OWNED_CHECK_RESULTS_FLAG = "ownedCheckResults";
export const OWNED_CHECK_RESULTS_SCHEMA_VERSION = 1;

const registryLocks = new Map();

function isNonEmptyString(value, maximum = 256) {
    return typeof value === "string" && value.length > 0 && value.length <= maximum;
}

function clone(value) {
    return foundry.utils.deepClone(value);
}

function normalizeLedger(ledger) {
    const source = ledger && typeof ledger === "object" && !Array.isArray(ledger) ? ledger : {};
    const documents = Array.isArray(source.documents) ? source.documents : [];
    return {
        documents: documents.filter((entry) => entry && typeof entry === "object" && isNonEmptyString(entry.uuid)),
    };
}

function normalizeRecord(record) {
    if (!record || typeof record !== "object" || Array.isArray(record) ||
        !isNonEmptyString(record.checkId, 64) || !isNonEmptyString(record.feature, 96) ||
        !isNonEmptyString(record.sourceActorUuid) || !isNonEmptyString(record.rollerUserId, 64) ||
        !isNonEmptyString(record.targetActorUuid) || !isNonEmptyString(record.originalMessageId, 64) ||
        !isNonEmptyString(record.currentMessageId, 64) || !isNonEmptyString(record.identifier) ||
        !isNonEmptyString(record.statisticSlug, 96) || !Number.isFinite(Number(record.dc)) ||
        !isNonEmptyString(record.originalOutcome, 32) || !isNonEmptyString(record.outcome, 32) ||
        !Number.isInteger(record.revision) || record.revision < 0) {
        return null;
    }
    return {
        checkId: record.checkId,
        feature: record.feature,
        schemaVersion: Number.isInteger(record.schemaVersion) ? record.schemaVersion : 1,
        sourceActorUuid: record.sourceActorUuid,
        rollerUserId: record.rollerUserId,
        targetActorUuid: record.targetActorUuid,
        originalMessageId: record.originalMessageId,
        currentMessageId: record.currentMessageId,
        identifier: record.identifier,
        statisticSlug: record.statisticSlug,
        dc: Number(record.dc),
        initialContext: record.initialContext && typeof record.initialContext === "object" && !Array.isArray(record.initialContext)
            ? clone(record.initialContext)
            : {},
        currentContext: record.currentContext && typeof record.currentContext === "object" && !Array.isArray(record.currentContext)
            ? clone(record.currentContext)
            : {},
        originalOutcome: record.originalOutcome,
        outcome: record.outcome,
        revision: record.revision,
        ledger: normalizeLedger(record.ledger),
    };
}

export function createOwnedCheckId() {
    return foundry.utils.randomID();
}

export function createOwnedCheckIdentifier(feature, checkId) {
    if (!isNonEmptyString(feature, 96) || !/^[a-z0-9-]+$/.test(feature) || !isNonEmptyString(checkId, 64)) return null;
    return `${MODULE_ID}.${feature}.${checkId}`;
}

export function parseOwnedCheckIdentifier(identifier) {
    if (!isNonEmptyString(identifier)) return null;
    const match = new RegExp(`^${MODULE_ID.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.([a-z0-9-]+)\\.([A-Za-z0-9]{1,64})$`).exec(identifier);
    return match ? { feature: match[1], checkId: match[2] } : null;
}

export function getOwnedCheckResultRecord(actor, checkId) {
    if (!isNonEmptyString(checkId, 64)) return null;
    const registry = actor?.flags?.[MODULE_ID]?.[OWNED_CHECK_RESULTS_FLAG];
    const records = Array.isArray(registry?.records) ? registry.records : [];
    const record = records.find((entry) => entry?.checkId === checkId) ?? null;
    return normalizeRecord(record);
}

export async function withOwnedCheckResultRegistryLock(actorUuid, operation) {
    if (!isNonEmptyString(actorUuid) || typeof operation !== "function") return null;
    const previous = registryLocks.get(actorUuid) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(operation);
    registryLocks.set(actorUuid, next);
    try {
        return await next;
    } finally {
        if (registryLocks.get(actorUuid) === next) registryLocks.delete(actorUuid);
    }
}

export async function writeOwnedCheckResultRecord(actor, record) {
    const normalized = normalizeRecord(record);
    if (actor?.documentName !== "Actor" || !normalized || normalized.sourceActorUuid !== actor.uuid) return null;
    const registry = actor.flags?.[MODULE_ID]?.[OWNED_CHECK_RESULTS_FLAG];
    const records = Array.isArray(registry?.records)
        ? registry.records.map((entry) => normalizeRecord(entry)).filter(Boolean)
        : [];
    const index = records.findIndex((entry) => entry.checkId === normalized.checkId);
    if (index === -1) records.push(normalized);
    else records.splice(index, 1, normalized);
    await actor.update({
        [`flags.${MODULE_ID}.${OWNED_CHECK_RESULTS_FLAG}`]: {
            schemaVersion: OWNED_CHECK_RESULTS_SCHEMA_VERSION,
            records,
        },
    });
    return normalized;
}
