const MODULE_ID = "olegs-qol";
const ROLES = ["summoner", "eidolon"];
const COSTS = [1, 2, 3];
const COMBINATIONS = [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3]];
const assistants = new Map();
let hooksRegistered = false;

function isSummoner(actor) {
    return actor?.isOwner && actor.isOfType("character") && actor.class?.slug === "summoner";
}

function getEidolons(summoner) {
    const actors = [...(canvas.scene?.tokens ?? [])].map((token) => token.actor);
    return [...new Map([...actors, ...game.actors]
        .filter((actor) => actor?.isOwner && actor.uuid !== summoner.uuid &&
            actor.isOfType("character", "npc") && !isSummoner(actor))
        .map((actor) => [actor.uuid, actor])).values()];
}

function readConditions(actor) {
    const stunned = actor?.getCondition("stunned");
    return {
        slowed: actor?.getCondition("slowed")?.value ?? 0,
        stunned: stunned ? (stunned.value ?? Infinity) : 0,
        stunId: stunned?.id,
        quickened: actor?.hasCondition("quickened") ?? false,
    };
}

function sharedCapacity(conditions) {
    return Math.max(0, 3 - Math.max(...conditions.flatMap(({ slowed, stunned }) => [slowed, stunned])));
}

function registerHooks() {
    if (hooksRegistered) return;
    hooksRegistered = true;
    const refresh = (app) => {
        app.syncTurn();
        if (app.rendered) void app.render();
    };
    const refreshAll = () => assistants.forEach(refresh);
    Hooks.on("combatTurnChange", refreshAll);
    Hooks.on("updateCombat", refreshAll);
    Hooks.on("deleteCombat", refreshAll);
    Hooks.on("canvasReady", refreshAll);
    const refreshForActor = (actor) => {
        for (const app of assistants.values()) {
            if ([app.summoner.uuid, app.eidolonUuid].includes(actor?.uuid)) refresh(app);
        }
    };
    Hooks.on("updateActor", refreshForActor);
    for (const hook of ["createItem", "updateItem", "deleteItem"]) {
        Hooks.on(hook, (item) => {
            if (item.isOfType("condition", "effect")) refreshForActor(item.actor);
        });
    }
}

class ActTogetherApplication extends foundry.applications.api.HandlebarsApplicationMixin(
    foundry.applications.api.ApplicationV2
) {
    static DEFAULT_OPTIONS = {
        classes: ["olegs-qol-act-together"],
        position: { width: 420, height: "auto" },
        actions: {
            spend: function (_event, target) {
                this.spend("normal", Number(target.dataset.summoner), Number(target.dataset.eidolon));
            },
            tandem: function (_event, target) {
                const combination = COMBINATIONS[Number(target.dataset.index)];
                if (combination) this.spend("tandem", ...combination);
            },
            quickened: function (_event, target) {
                this.spend("quickened", Number(target.dataset.summoner), Number(target.dataset.eidolon));
            },
            reset: function () {
                if (!this.syncTurn().combat && this.summoner.isOwner) this.history = [];
                return this.render();
            },
            undo: function () {
                if (this.syncTurn().canSpend) this.history.pop();
                return this.render();
            },
        },
    };

    static PARTS = {
        assistant: { template: `modules/${MODULE_ID}/templates/act-together.hbs` },
    };

    history = [];
    turn = null;
    eidolonUuid = null;

    constructor(summoner, localize) {
        super({
            id: `${MODULE_ID}-act-together-${summoner.uuid.replaceAll(".", "-")}`,
            window: { title: localize("actTogether.title") },
        });
        this.summoner = summoner;
        this.localize = (key, values) => localize(`actTogether.${key}`, values);
        const tagged = getEidolons(summoner).filter((actor) => actor.traits?.has("eidolon"));
        if (tagged.length === 1) this.eidolonUuid = tagged[0].uuid;
    }

    get eidolon() {
        const actor = this.eidolonUuid && fromUuidSync(this.eidolonUuid);
        return actor?.isOwner ? actor : null;
    }

    syncTurn() {
        const encounter = game.combat;
        const combat = encounter?.started && encounter.combatants.some(
            (combatant) => combatant.actor?.uuid === this.summoner.uuid
        ) ? encounter : null;
        const combatant = combat?.combatant;
        const ownTurn = combatant?.actor?.uuid === this.summoner.uuid;
        const canSpend = this.summoner.isOwner && (!combat || ownTurn);
        const conditions = [readConditions(this.summoner), readConditions(this.eidolon)];
        if (ownTurn) {
            const key = `${combat.id}:${combat.round}:${combatant.id}`;
            if (this.turn?.key !== key) {
                const round = `${combat.id}:${combat.round}`;
                const usedTandem = this.turn?.round === round &&
                    (this.turn.usedTandem || this.history.some(({ kind }) => kind === "tandem"));
                this.turn = { key, round, usedTandem, conditions };
                this.history = [];
            }
        } else if (!combat) {
            this.turn = null;
        }
        return { combat, canSpend, conditions };
    }

    getState() {
        const { combat, canSpend, conditions } = this.syncTurn();
        const gained = this.turn?.conditions ?? conditions;
        const capacity = sharedCapacity(gained);
        const remaining = Math.max(0, capacity - this.history.reduce((total, entry) => total + entry.cost, 0));
        const canAct = conditions.map(({ stunned, stunId }, index) => {
            if (!stunned) return true;
            // A valued stun present when actions were gained is already charged
            // against this turn's pool. A new stun still prevents that actor acting.
            return Number.isFinite(stunned) && stunned <= 3 &&
                stunId === gained[index].stunId && stunned <= gained[index].stunned;
        });
        return {
            capacity, remaining, canSpend, combat,
            actorsAvailable: [true, !!this.eidolon],
            canAct,
            quickened: gained.map((condition) => condition.quickened),
            quickenedUsed: this.history.some(({ kind }) => kind === "quickened"),
            tandemUsed: this.turn?.usedTandem || this.history.some(({ kind }) => kind === "tandem"),
        };
    }

    canRecord(state, kind, amounts) {
        if (!state.canSpend || !amounts.every((count, index) =>
            !count || (state.actorsAvailable[index] && state.canAct[index]))) return false;
        if (kind === "quickened") {
            return !state.quickenedUsed && state.quickened[amounts[0] ? 0 : 1];
        }
        if (kind === "tandem" && state.tandemUsed) return false;
        return Math.max(...amounts) <= state.remaining;
    }

    spend(kind, summoner, eidolon) {
        const amounts = [summoner, eidolon];
        const ordinary = ROLES.some((_, index) =>
            COSTS.includes(amounts[index]) && amounts[1 - index] === 0);
        if (kind !== "tandem" && (!ordinary || (kind === "quickened" && Math.max(...amounts) !== 1))) return;
        if (!this.canRecord(this.getState(), kind, amounts)) return;
        this.history.push({ kind, amounts, cost: kind === "quickened" ? 0 : Math.max(...amounts) });
        return this.render();
    }

    async _prepareContext() {
        const state = this.getState();
        const choiceLocked = !this.summoner.isOwner || this.history.length > 0;
        const rows = ROLES.map((role, index) => {
            const amounts = (cost) => index === 0 ? [cost, 0] : [0, cost];
            const label = this.localize(role);
            const count = this.history.reduce((total, entry) => total + entry.amounts[index], 0);
            return {
                label,
                isEidolon: index === 1,
                spent: this.localize("spent", { count }),
                options: COSTS.map((cost) => ({
                    summoner: amounts(cost)[0], eidolon: amounts(cost)[1], glyph: cost,
                    label: this.localize("spend", { actor: label, count: cost }),
                    disabled: !this.canRecord(state, "normal", amounts(cost)),
                })),
                quickened: state.quickened[index] && {
                    summoner: amounts(1)[0], eidolon: amounts(1)[1],
                    disabled: !this.canRecord(state, "quickened", amounts(1)),
                },
            };
        });
        const tandem = COMBINATIONS.map(([summoner, eidolon], index) => ({
            index, left: summoner, right: eidolon,
            label: this.localize("combination", { summoner, eidolon }),
            disabled: !this.canRecord(state, "tandem", [summoner, eidolon]),
        }));
        return {
            rows, tandem, choiceLocked,
            roleOrder: rows.map(({ label }) => label).join(" + "),
            summonerName: this.summoner.name,
            eidolons: getEidolons(this.summoner).map(({ uuid, name }) => ({
                uuid, name, selected: uuid === this.eidolonUuid,
            })),
            pool: COSTS.map((slot) => ({
                status: slot > state.capacity ? "lost" : slot > state.remaining ? "spent" : "ready",
            })),
            poolLabel: this.localize("pool", { count: state.remaining, capacity: state.capacity }),
            tandemReady: tandem.some(({ disabled }) => !disabled),
            tandemStatus: this.localize(state.tandemUsed ? "used" :
                tandem.some(({ disabled }) => !disabled) ? "available" : "unavailable"),
            resetDisabled: !!state.combat || !this.summoner.isOwner,
            undoDisabled: !state.canSpend || this.history.length === 0,
            i18n: Object.fromEntries(["tandem", "reset", "undo", "pickEidolon", "eidolon",
                "quickened", "quickenedHint"].map((key) => [key, this.localize(key)])),
        };
    }

    _onRender(context, options) {
        super._onRender(context, options);
        this.element.querySelector("[name=eidolon]")?.addEventListener("change", (event) => {
            if (!this.summoner.isOwner || this.history.length > 0) return;
            const uuid = event.currentTarget.value;
            const actor = getEidolons(this.summoner).find((candidate) => candidate.uuid === uuid);
            this.eidolonUuid = actor?.uuid ?? null;
            if (this.turn) this.turn.conditions[1] = readConditions(actor);
            void this.render();
        });
    }
}

export async function openActTogether({ actor, token } = {}, localize) {
    const selected = canvas.tokens?.controlled ?? [];
    const summoner = [token?.actor, ...selected.map((entry) => entry.actor), actor, game.user.character]
        .find(isSummoner);
    if (!summoner) {
        ui.notifications.warn(localize("actTogether.selectSummoner"));
        return;
    }
    registerHooks();
    let app = assistants.get(summoner.uuid);
    if (!app) {
        app = new ActTogetherApplication(summoner, localize);
        assistants.set(summoner.uuid, app);
    }
    await app.render({ force: true });
    app.bringToFront();
}
