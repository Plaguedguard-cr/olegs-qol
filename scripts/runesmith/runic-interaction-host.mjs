export const RUNIC_INTERACTION_TYPES = Object.freeze({
    DIRECT: "direct",
    DIALOG: "dialog",
    APPLICATION: "application",
    CANVAS: "canvas",
    FLOW: "flow",
});

const INTERACTION_TYPES = new Set(Object.values(RUNIC_INTERACTION_TYPES));

/**
 * Small execution boundary between a Runic Entry action and the UI flow it
 * launches. Existing actions use the direct runner; future dialogs,
 * ApplicationV2 windows, canvas pickers, and multi-step flows can register a
 * runner without changing the action registry or the Runic Entry controller.
 */
export class RunicInteractionHost {
    #runners = new Map();

    constructor() {
        this.register(RUNIC_INTERACTION_TYPES.DIRECT, async ({ execute, intent, context }) =>
            execute({ intent, context })
        );
    }

    register(type, runner, { replace = false } = {}) {
        if (!INTERACTION_TYPES.has(type)) {
            throw new Error(`Unsupported Runic interaction type: ${String(type)}`);
        }
        if (typeof runner !== "function") {
            throw new TypeError("Runic interaction runners must be functions.");
        }
        if (!replace && this.#runners.has(type)) {
            throw new Error(`Runic interaction runner already registered: ${type}`);
        }
        this.#runners.set(type, runner);
        return this;
    }

    has(type) {
        return this.#runners.has(type);
    }

    async run({ type = RUNIC_INTERACTION_TYPES.DIRECT, execute, intent, context }) {
        if (typeof execute !== "function") {
            throw new TypeError("Runic interaction execution requires an action handler.");
        }
        const runner = this.#runners.get(type);
        if (!runner) {
            throw new Error(`No Runic interaction runner is registered for: ${type}`);
        }
        return runner({ execute, intent, context });
    }
}
