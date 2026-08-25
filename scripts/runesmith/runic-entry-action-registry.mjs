import {
    RUNIC_INTERACTION_TYPES,
    RunicInteractionHost,
} from "./runic-interaction-host.mjs";

export const RUNIC_ENTRY_ACTIONS = Object.freeze({
    ENTRY_ADD: "entry.add",
    ENTRY_REMOVE: "entry.remove",
    MANAGE_REPERTOIRE: "repertoire.manage",
    TATTOO_CREATE: "tattoo.create",
    TATTOO_REPLACE: "tattoo.replace",
    TOGGLE_EMPTY_LEVELS: "levels.toggle-empty",
    TOGGLE_DESCRIPTION: "description.toggle",
    CHAT: "rune.chat",
    ETCH: "rune.etch",
    TRACE: "rune.trace",
    INVOKE: "rune.invoke",
    CLEAR_COOLDOWN: "cooldown.clear",
    CONFIGURE: "application.configure",
    ATTACH_DIACRITIC: "diacritic.attach",
    REPLACE_DIACRITIC: "diacritic.replace",
    REMOVE_DIACRITIC: "diacritic.remove",
    REMOVE_APPLICATION: "application.remove",
    RUNE_SAVE: "rune.save",
    RUNE_DAMAGE: "rune.damage",
    RUNE_DIACRITIC_DAMAGE: "rune.diacritic-damage",
    RUNE_TEMPLATE: "rune.template",
    RUNE_DIACRITIC_TEMPLATE: "rune.diacritic-template",
    RUNE_EFFECT: "rune.effect",
});

const ACTION_TYPES = new Set(Object.values(RUNIC_ENTRY_ACTIONS));
const PLACEMENTS = new Set(["repertoire", "etched", "traced", "tattoo", "orbitingRunestone"]);
const INTERACTION_TYPES = new Set(Object.values(RUNIC_INTERACTION_TYPES));

function stringOrNull(value) {
    return typeof value === "string" && value ? value : null;
}

function normalizePlacements(value) {
    if (value === undefined || value === null) return null;
    const placements = Array.isArray(value) ? value : [value];
    if (!placements.length || placements.some((placement) => !PLACEMENTS.has(placement))) {
        throw new Error("Runic action registrations contain an invalid placement.");
    }
    return Object.freeze([...new Set(placements)]);
}

function registrationSignature(registration) {
    return [
        registration.type,
        registration.contentId ?? "*",
        registration.placements?.slice().sort().join(",") ?? "*",
    ].join("|");
}

function matchesRegistration(registration, context) {
    if (registration.type !== context.type) return false;
    if (registration.contentId && registration.contentId !== context.contentId) return false;
    return !registration.placements || registration.placements.includes(context.placement);
}

function specificity(registration, context) {
    return (registration.contentId === context.contentId ? 2 : 0) +
        (registration.placements?.includes(context.placement) ? 1 : 0);
}

export function normalizeRunicEntryActionIntent(value = {}) {
    const dataset = value.dataset && typeof value.dataset === "object"
        ? Object.freeze({ ...value.dataset })
        : Object.freeze({});
    const type = stringOrNull(value.type ?? dataset.olegsQolAction);
    if (!type || !ACTION_TYPES.has(type)) return null;

    const placement = stringOrNull(
        value.placement ??
        dataset.olegsQolPlacement ??
        dataset.olegsQolInvokePlacement
    );
    if (placement && !PLACEMENTS.has(placement)) return null;

    return Object.freeze({
        type,
        contentId: stringOrNull(value.contentId ?? dataset.olegsQolContentId),
        placement,
        applicationId: stringOrNull(value.applicationId ?? dataset.olegsQolApplicationId),
        runeUuid: stringOrNull(value.runeUuid ?? dataset.olegsQolRuneUuid),
        descriptionKey: stringOrNull(
            value.descriptionKey ??
            dataset.olegsQolDescriptionKey ??
            dataset.olegsQolContentId
        ),
        dataset,
    });
}

/**
 * Registry of UI intents. It stores routing metadata only; handlers continue
 * to call the existing Runesmith services and authority paths.
 */
export class RunicEntryActionRegistry {
    #host;
    #registrations = [];
    #signatures = new Set();

    constructor({ interactionHost = new RunicInteractionHost() } = {}) {
        this.#host = interactionHost;
    }

    registerInteraction(type, runner, options = {}) {
        this.#host.register(type, runner, options);
        return this;
    }

    hasInteraction(type) {
        return this.#host.has(type);
    }

    register(definition, execute) {
        const type = stringOrNull(definition?.type);
        if (!type || !ACTION_TYPES.has(type)) {
            throw new Error(`Unsupported Runic Entry action type: ${String(type)}`);
        }
        if (typeof execute !== "function") {
            throw new TypeError(`Runic Entry action ${type} requires a handler.`);
        }
        const interaction = definition.interaction ?? RUNIC_INTERACTION_TYPES.DIRECT;
        if (!INTERACTION_TYPES.has(interaction)) {
            throw new Error(`Unsupported Runic Entry interaction type: ${String(interaction)}`);
        }

        const registration = Object.freeze({
            type,
            contentId: stringOrNull(definition.contentId),
            placements: normalizePlacements(definition.placements),
            interaction,
            expose: definition.expose !== false,
            surface: stringOrNull(definition.surface) ?? "row",
            exclusive: definition.exclusive === true,
            disableWhileRunning: definition.disableWhileRunning === true,
            visible: typeof definition.visible === "function" ? definition.visible : () => true,
            enabled: typeof definition.enabled === "function" ? definition.enabled : () => true,
            execute,
        });
        const signature = registrationSignature(registration);
        if (this.#signatures.has(signature)) {
            throw new Error(`Duplicate Runic Entry action registration: ${signature}`);
        }
        this.#signatures.add(signature);
        this.#registrations.push(registration);
        return this;
    }

    resolve(intent) {
        const normalized = normalizeRunicEntryActionIntent(intent);
        if (!normalized) return null;
        return this.#registrations
            .filter((registration) => matchesRegistration(registration, normalized))
            .sort((left, right) => specificity(right, normalized) - specificity(left, normalized))[0] ?? null;
    }

    getActions(context) {
        const placement = stringOrNull(context?.placement);
        const contentId = stringOrNull(context?.contentId);
        if (!placement || !PLACEMENTS.has(placement)) return Object.freeze([]);

        const selected = new Map();
        for (const registration of this.#registrations) {
            if (!registration.expose || (registration.contentId && registration.contentId !== contentId) ||
                (registration.placements && !registration.placements.includes(placement)) ||
                !registration.visible(context)) continue;
            const current = selected.get(registration.type);
            if (!current || specificity(registration, { contentId, placement }) >
                specificity(current, { contentId, placement })) {
                selected.set(registration.type, registration);
            }
        }

        return Object.freeze([...selected.values()].map((registration) => Object.freeze({
            type: registration.type,
            contentId,
            placement,
            applicationId: stringOrNull(context.applicationId),
            surface: registration.surface,
            enabled: Boolean(registration.enabled(context)),
        })));
    }

    async dispatch(intent, context = {}) {
        const normalized = normalizeRunicEntryActionIntent(intent);
        const registration = normalized ? this.resolve(normalized) : null;
        if (!normalized || !registration) {
            return { handled: false, result: null };
        }
        const result = await this.#host.run({
            type: registration.interaction,
            execute: registration.execute,
            intent: normalized,
            context,
        });
        return { handled: true, result };
    }
}
