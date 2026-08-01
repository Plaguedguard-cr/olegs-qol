const MODULE_ID = "olegs-qol";
const PACK_ID = `${MODULE_ID}.content`;
const SUPPORTED_SCHEMA_VERSION = 1;
const LEVELS = Object.freeze([1, 5, 9, 13, 17]);
const LEVEL_COUNTS = new Map([
    [1, 16],
    [5, 8],
    [9, 12],
    [13, 4],
    [17, 4],
]);
const KIND_COUNTS = new Map([
    ["rune", 32],
    ["diacritic", 12],
]);
const NAME_COMPARATOR = new Intl.Collator("en", {
    sensitivity: "base",
    numeric: true,
});
const INDEX_FIELDS = Object.freeze([
    "_id",
    "name",
    "img",
    "type",
    "folder",
    "system.level",
    "system.traits",
    "flags.olegs-qol",
]);

function fail(message) {
    throw new Error(message);
}

function normalizeTraits(rawTraits, name) {
    const traits = Array.isArray(rawTraits)
        ? rawTraits
        : rawTraits?.value;

    if (!Array.isArray(traits)) {
        fail(`${name}: system.traits must be an array or contain a value array.`);
    }

    return traits.map((trait) => String(trait));
}

function freezeRecord(record) {
    return Object.freeze({
        ...record,
        usage: Object.freeze([...record.usage]),
        traits: Object.freeze([...record.traits]),
    });
}

function getRunesmithFlags(entry) {
    return entry?.flags?.[MODULE_ID];
}

function compareRecords(left, right) {
    return (
        left.level - right.level ||
        NAME_COMPARATOR.compare(left.name, right.name) ||
        NAME_COMPARATOR.compare(left.documentId, right.documentId)
    );
}

/**
 * Read-only index of Runesmith compendium entries. The compendium remains the
 * source of truth; this class retains only normalized index data.
 */
export class RuneRegistry {
    #recordsByContentId = new Map();
    #records = Object.freeze([]);
    #initialized = false;
    #loadPromise = null;

    async initialize() {
        if (this.#initialized) return this.getSummary();
        if (this.#loadPromise) return this.#loadPromise;

        this.#loadPromise = this.#load();
        try {
            return await this.#loadPromise;
        } finally {
            this.#loadPromise = null;
        }
    }

    async reload() {
        if (this.#loadPromise) return this.#loadPromise;

        this.#loadPromise = this.#load();
        try {
            return await this.#loadPromise;
        } finally {
            this.#loadPromise = null;
        }
    }

    get(contentId) {
        return this.#recordsByContentId.get(contentId) ?? null;
    }

    has(contentId) {
        return this.#recordsByContentId.has(contentId);
    }

    getAll() {
        return Object.freeze([...this.#records]);
    }

    getByLevel(level) {
        return Object.freeze(
            this.#records.filter((record) => record.level === level)
        );
    }

    getByKind(kind) {
        return Object.freeze(
            this.#records.filter((record) => record.kind === kind)
        );
    }

    getSummary() {
        const byLevel = Object.fromEntries(
            LEVELS.map((level) => [
                level,
                this.#records.filter((record) => record.level === level).length,
            ])
        );
        const byKind = Object.fromEntries(
            [...KIND_COUNTS.keys()].map((kind) => [
                kind,
                this.#records.filter((record) => record.kind === kind).length,
            ])
        );

        return Object.freeze({
            total: this.#records.length,
            byLevel: Object.freeze(byLevel),
            byKind: Object.freeze(byKind),
        });
    }

    async #load() {
        try {
            const nextState = await this.#readAndValidate();
            this.#recordsByContentId = nextState.recordsByContentId;
            this.#records = nextState.records;
            this.#initialized = true;
            return this.getSummary();
        } catch (error) {
            console.error(
                "Oleg's QoL | Failed to load the Runesmith rune registry.",
                error
            );
            return null;
        }
    }

    async #readAndValidate() {
        const pack = game.packs.get(PACK_ID);
        if (!pack) fail(`Compendium pack ${PACK_ID} was not found.`);
        if (pack.documentName !== "Item") {
            fail(`Compendium pack ${PACK_ID} must contain Item documents.`);
        }

        const index = await pack.getIndex({ fields: INDEX_FIELDS });
        const entries = Array.from(index?.values?.() ?? []);
        const runesmithEntries = entries.filter(
            (entry) => getRunesmithFlags(entry)?.runesmith !== undefined
        );
        if (runesmithEntries.length !== 44) {
            fail(
                `Expected 44 Runesmith documents, found ${runesmithEntries.length}.`
            );
        }

        const recordsByContentId = new Map();
        const documentIds = new Set();
        const countsByLevel = new Map();
        const countsByKind = new Map();

        for (const entry of runesmithEntries) {
            const flags = getRunesmithFlags(entry);
            const metadata = flags?.runesmith;
            const documentId = entry?._id;
            const name = entry?.name;
            const img = entry?.img;
            const level = metadata?.level;
            const kind = metadata?.kind;
            const usage = metadata?.usage;
            const contentId = flags?.contentId;

            if (typeof documentId !== "string" || documentIds.has(documentId)) {
                fail(`${name ?? "Unknown rune"}: documentId must be unique.`);
            }
            if (typeof contentId !== "string" || recordsByContentId.has(contentId)) {
                fail(`${name ?? "Unknown rune"}: contentId must be unique.`);
            }
            if (typeof name !== "string" || !name.trim()) {
                fail(`${documentId}: name is required.`);
            }
            if (typeof img !== "string" || !img.trim()) {
                fail(`${name}: img is required.`);
            }
            if (entry?.type !== "feat") {
                fail(`${name}: expected PF2e feat item type.`);
            }
            if (flags?.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
                fail(`${name}: unsupported Runesmith content schema version.`);
            }
            if (!LEVELS.includes(level)) {
                fail(`${name}: unsupported rune level ${level}.`);
            }
            if (!KIND_COUNTS.has(kind)) {
                fail(`${name}: unsupported rune kind ${kind}.`);
            }
            if (!Array.isArray(usage)) {
                fail(`${name}: runesmith usage must be an array.`);
            }
            if (entry?.system?.level?.value !== level) {
                fail(`${name}: system level does not match Runesmith metadata.`);
            }

            const expectedPrefix = `runesmith.${kind}.`;
            if (!contentId.startsWith(expectedPrefix)) {
                fail(`${name}: contentId does not match rune kind.`);
            }

            const uuid = entry?.uuid ?? pack.getUuid?.(documentId);
            if (typeof uuid !== "string" || !uuid) {
                fail(`${name}: compendium document UUID is unavailable.`);
            }

            const record = freezeRecord({
                documentId,
                uuid,
                contentId,
                name,
                img,
                level,
                kind,
                usage,
                traits: normalizeTraits(entry?.system?.traits, name),
                folderId: entry?.folder ?? null,
            });
            recordsByContentId.set(contentId, record);
            documentIds.add(documentId);
            countsByLevel.set(level, (countsByLevel.get(level) ?? 0) + 1);
            countsByKind.set(kind, (countsByKind.get(kind) ?? 0) + 1);
        }

        for (const [level, expectedCount] of LEVEL_COUNTS) {
            if (countsByLevel.get(level) !== expectedCount) {
                fail(
                    `Expected ${expectedCount} Runesmith documents at level ${level}.`
                );
            }
        }
        for (const [kind, expectedCount] of KIND_COUNTS) {
            if (countsByKind.get(kind) !== expectedCount) {
                fail(`Expected ${expectedCount} Runesmith ${kind} documents.`);
            }
        }

        return {
            recordsByContentId,
            records: Object.freeze([...recordsByContentId.values()].sort(compareRecords)),
        };
    }
}

export const runeRegistry = new RuneRegistry();
