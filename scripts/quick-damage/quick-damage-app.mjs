import { getApplicationElement } from "../ui/presentation-utils.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.QuickDamage";
const TEMPLATE = `modules/${MODULE_ID}/templates/quick-damage.hbs`;
const DICE = Object.freeze([4, 6, 8, 10, 12, 20]);
const PHYSICAL_DAMAGE_TYPES = Object.freeze(["bludgeoning", "piercing", "slashing"]);
const ELEMENTAL_DAMAGE_TYPES = Object.freeze(["acid", "cold", "electricity", "fire"]);
const DICE_ICON_CLASSES = Object.freeze({
    4: "fa-dice-d4",
    6: "fa-dice-d6",
    8: "fa-dice-d8",
    10: "fa-dice-d10",
    12: "fa-dice-d12",
    20: "fa-dice-d20",
});
const DAMAGE_TYPE_ICON_CLASSES = Object.freeze({
    acid: "fa-flask",
    bleed: "fa-droplet",
    bludgeoning: "fa-hammer",
    cold: "fa-snowflake",
    electricity: "fa-bolt",
    fire: "fa-fire",
    force: "fa-bullseye",
    mental: "fa-brain",
    piercing: "fa-crosshairs",
    poison: "fa-skull-crossbones",
    slashing: "fa-sword",
    sonic: "fa-volume-high",
    spirit: "fa-ghost",
    vitality: "fa-heart-pulse",
    void: "fa-circle",
});

let application = null;

function localize(key, replacements = {}) {
    return game.i18n.format(`${I18N_PREFIX}.${key}`, replacements);
}

function createComponent() {
    return { die: null, dice: 0, bonus: 0, damageType: null, persistent: false };
}

function getDamageTypeLabel(value) {
    if (typeof value !== "string") return "";
    return value.startsWith("@") ? game.i18n.localize(value.slice(1)) : game.i18n.localize(value);
}

/**
 * PF2e owns the damage type list. The two small sets below only determine
 * presentation groups; they never introduce a type absent from PF2e's config.
 */
function getDamageTypes() {
    const configured = CONFIG.PF2E?.damageTypes ?? game.pf2e?.config?.damageTypes ?? {};
    const entries = Array.isArray(configured)
        ? configured.map((value) => [value, value])
        : Object.entries(configured);
    const types = entries
        .map(([slug, label]) => ({
            slug: String(slug),
            label: getDamageTypeLabel(typeof label === "string" ? label : label?.label ?? slug),
            icon: DAMAGE_TYPE_ICON_CLASSES[String(slug)] ?? "fa-circle",
        }))
        .filter(({ slug }) => /^[a-z-]+$/.test(slug));
    return types.sort((left, right) => left.label.localeCompare(right.label, game.i18n.lang));
}

function getDamageRollClass() {
    return game.pf2e?.DamageRoll ??
        CONFIG.Dice?.rolls?.find?.((RollClass) => RollClass.name === "DamageRoll") ??
        null;
}

function componentFormula(component) {
    const dice = component.dice > 0 && component.die ? `${component.dice}d${component.die}` : "";
    const bonus = Number(component.bonus) || 0;
    const value = dice
        ? `${dice}${bonus > 0 ? `+${bonus}` : bonus < 0 ? bonus : ""}`
        : String(bonus);
    const annotations = [component.persistent ? "persistent" : null, component.damageType]
        .filter(Boolean)
        .join(",");
    // DamageRoll applies annotations to a parenthesized component. Without
    // parentheses PF2e 8.4 parses the arithmetic as untyped damage.
    return `(${value})[${annotations}]`;
}

class QuickDamageApplication extends foundry.applications.api.HandlebarsApplicationMixin(
    foundry.applications.api.ApplicationV2
) {
    static DEFAULT_OPTIONS = {
        classes: ["olegs-qol-quick-damage"],
        position: { width: 520, height: "auto" },
        window: { resizable: true },
    };

    static PARTS = { form: { template: TEMPLATE } };

    constructor() {
        super({
            id: `${MODULE_ID}-quick-damage`,
            window: { title: localize("title"), resizable: true },
        });
        this.activeIndex = 0;
        this.components = [createComponent(), createComponent(), createComponent()];
    }

    async _prepareContext() {
        const damageTypes = getDamageTypes();
        const groups = {
            physical: damageTypes.filter(({ slug }) => PHYSICAL_DAMAGE_TYPES.includes(slug)),
            elemental: damageTypes.filter(({ slug }) => ELEMENTAL_DAMAGE_TYPES.includes(slug)),
            other: damageTypes.filter(({ slug }) => !PHYSICAL_DAMAGE_TYPES.includes(slug) && !ELEMENTAL_DAMAGE_TYPES.includes(slug)),
        };
        const component = this.components[this.activeIndex];
        return {
            component,
            componentIndex: this.activeIndex,
            components: this.components.map((entry, index) => ({
                index,
                label: localize("component", { number: index + 1 }),
                active: index === this.activeIndex,
            })),
            dice: DICE.map((die) => ({
                die,
                icon: DICE_ICON_CLASSES[die],
                count: component.die === die ? component.dice : 0,
                selected: component.die === die && component.dice > 0,
            })),
            groups: Object.entries(groups).map(([key, types]) => ({
                label: localize(`category.${key}`),
                types: types.map((type) => ({ ...type, selected: component.damageType === type.slug })),
            })),
            i18n: {
                bonus: localize("bonus"),
                persistent: localize("persistent"),
                roll: localize("roll"),
                dice: localize("dice"),
            },
        };
    }

    _onRender(context, options) {
        super._onRender(context, options);
        const root = getApplicationElement(this);
        if (!root) return;

        root.querySelectorAll("[data-quick-damage-component]").forEach((button) => {
            button.addEventListener("click", () => {
                this.activeIndex = Number(button.dataset.quickDamageComponent);
                this.render(false);
            });
        });
        root.querySelectorAll("[data-quick-damage-die]").forEach((button) => {
            button.addEventListener("click", () => this.#changeDie(Number(button.dataset.quickDamageDie), 1));
            button.addEventListener("contextmenu", (event) => {
                event.preventDefault();
                this.#changeDie(Number(button.dataset.quickDamageDie), -1);
            });
        });
        root.querySelector("[data-quick-damage-bonus]")?.addEventListener("change", (event) => {
            const value = Number.parseInt(event.currentTarget.value, 10);
            this.#activeComponent().bonus = Number.isFinite(value) ? value : 0;
            this.render(false);
        });
        root.querySelector("[data-quick-damage-persistent]")?.addEventListener("change", (event) => {
            this.#activeComponent().persistent = Boolean(event.currentTarget.checked);
            this.render(false);
        });
        root.querySelectorAll("[data-quick-damage-type]").forEach((button) => {
            button.addEventListener("click", () => {
                this.#activeComponent().damageType = button.dataset.quickDamageType ?? null;
                this.render(false);
            });
        });
        root.querySelector("form")?.addEventListener("submit", (event) => {
            event.preventDefault();
            void this.#rollDamage();
        });
    }

    async close(options = {}) {
        if (application === this) application = null;
        return super.close(options);
    }

    #activeComponent() {
        return this.components[this.activeIndex];
    }

    #changeDie(die, delta) {
        const component = this.#activeComponent();
        if (delta > 0 && component.die !== die) {
            component.die = die;
            component.dice = 1;
        } else if (component.die === die) {
            component.dice = Math.max(0, component.dice + delta);
            if (component.dice === 0) component.die = null;
        }
        this.render(false);
    }

    async #rollDamage() {
        const active = this.components.filter((component) => component.dice > 0 || Number(component.bonus) !== 0);
        if (active.length === 0) {
            ui.notifications.warn(localize("error.empty"));
            return;
        }
        const missingType = active.findIndex((component) => !component.damageType);
        if (missingType >= 0) {
            ui.notifications.warn(localize("error.damageTypeRequired", { number: this.components.indexOf(active[missingType]) + 1 }));
            return;
        }
        const DamageRoll = getDamageRollClass();
        if (typeof DamageRoll !== "function") {
            ui.notifications.error(localize("error.damageRollUnavailable"));
            return;
        }
        try {
            // Commas delimit independent PF2e damage instances. A plus would
            // merge them into one untyped arithmetic expression.
            const formula = active.map(componentFormula).join(",");
            const roll = await new DamageRoll(formula).evaluate();
            await roll.toMessage({
                speaker: ChatMessage.getSpeaker(),
                flavor: localize("title"),
            });
        } catch (error) {
            console.error("Oleg's QoL | Quick Damage roll failed.", error);
            ui.notifications.error(localize("error.rollFailed"));
        }
    }
}

export function openQuickDamage() {
    if (application) {
        application.render(false);
        application.bringToTop?.();
        return application;
    }
    application = new QuickDamageApplication();
    application.render(true);
    return application;
}
