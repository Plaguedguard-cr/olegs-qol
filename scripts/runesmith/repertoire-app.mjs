import { runeRegistry } from "./rune-registry.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.Runesmith";
const RUNESMITH_CLASS_SLUG = "runesmith";
const REPERTOIRE_SCHEMA_VERSION = 1;
const REPERTOIRE_TEMPLATE =
    `modules/${MODULE_ID}/templates/runesmith/repertoire.hbs`;
const applications = new Map();
const pendingOpenings = new Map();

function localize(key, replacements = {}) {
    return game.i18n.format(`${I18N_PREFIX}.${key}`, replacements);
}

function getApplicationElement(application) {
    if (application.element instanceof HTMLElement) return application.element;
    if (application.element?.[0] instanceof HTMLElement) {
        return application.element[0];
    }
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

function canUpdateActor(actor, user = game.user) {
    if (user?.isGM) return true;
    return Boolean(actor?.isOwner);
}

function getCharacterLevel(actor) {
    const level = actor?.level;
    return Number.isInteger(level) && level >= 1 ? level : null;
}

function isRecordAvailable(record, actorLevel) {
    return Number.isInteger(actorLevel) && actorLevel >= record.level;
}

async function getReadyRegistryRecords() {
    const summary = await runeRegistry.initialize();
    const records = runeRegistry.getAll();
    return summary?.total === 44 && records.length === 44 ? records : null;
}

async function validateActor(actor, { requireUpdate = true } = {}) {
    if (actor?.type !== "character") return { error: "characterOnly" };
    if (!getRunesmithPrimaryClass(actor)) return { error: "runesmithRequired" };
    if (requireUpdate && !canUpdateActor(actor)) return { error: "noPermission" };

    const records = await getReadyRegistryRecords();
    if (!records) return { error: "registryUnavailable" };
    const actorLevel = getCharacterLevel(actor);
    if (actorLevel === null) return { error: "actorLevelUnavailable" };
    return { records, actorLevel };
}

function getKnownContentIds(actor) {
    const known = actor?.flags?.[MODULE_ID]?.runesmith?.repertoire?.known;
    if (!Array.isArray(known)) return new Set();

    return new Set(
        known.filter(
            (contentId) =>
                typeof contentId === "string" && runeRegistry.has(contentId)
        )
    );
}

function groupRecords(records, selectedContentIds, actorLevel) {
    const groups = new Map();
    for (const level of [1, 5, 9, 13, 17]) {
        groups.set(level, {
            level,
            label: localize(`level${level}`),
            records: [],
        });
    }

    for (const record of records) {
        const selected = selectedContentIds.has(record.contentId);
        const available = isRecordAvailable(record, actorLevel);
        groups.get(record.level)?.records.push({
            ...record,
            selected,
            available,
            selectedUnavailable: selected && !available,
            traitsText: record.traits.join(", "),
            availableAtLevel: localize("availableAtLevel", {
                level: record.level,
            }),
            lockedRuneAria: localize("lockedRuneAria", {
                level: record.level,
            }),
            selectedUnavailableAria: localize("selectedUnavailableAria", {
                level: record.level,
            }),
            openSheetAria: localize("openRuneSheetAria", {
                name: record.name,
            }),
        });
    }

    return [...groups.values()];
}

function validateContentIds(contentIds, records, actorLevel) {
    if (!Array.isArray(contentIds)) return null;

    const known = new Set();
    for (const contentId of contentIds) {
        if (
            typeof contentId !== "string" ||
            known.has(contentId) ||
            !runeRegistry.has(contentId)
        ) {
            return null;
        }
        known.add(contentId);
    }

    const selectedRecords = records.filter((record) =>
        known.has(record.contentId)
    );
    if (selectedRecords.length !== known.size) return null;
    return {
        known: selectedRecords.map((record) => record.contentId),
        unavailable: selectedRecords.filter(
            (record) => !isRecordAvailable(record, actorLevel)
        ),
    };
}

class RunesmithRepertoireApplication extends
    foundry.applications.api.HandlebarsApplicationMixin(
        foundry.applications.api.ApplicationV2
    ) {
    static DEFAULT_OPTIONS = {
        classes: ["olegs-qol-runesmith-repertoire"],
        position: { width: 680, height: 720 },
        window: { resizable: true },
    };

    static PARTS = {
        form: { template: REPERTOIRE_TEMPLATE },
    };

    constructor(actor, records) {
        super({
            id: `${MODULE_ID}-runesmith-repertoire-${actor.id}`,
            window: {
                title: localize("manageRepertoire"),
                resizable: true,
            },
        });
        this.actor = actor;
        this.records = records;
        this.selectedContentIds = getKnownContentIds(actor);
    }

    async _prepareContext(_options) {
        const actorLevel = getCharacterLevel(this.actor) ?? 0;
        return {
            groups: groupRecords(
                this.records,
                this.selectedContentIds,
                actorLevel
            ),
            i18n: {
                title: localize("manageRepertoire"),
                search: localize("repertoireSearch"),
                searchAria: localize("repertoireSearchAria"),
                levelFilter: localize("repertoireLevelFilter"),
                kindFilter: localize("repertoireKindFilter"),
                allLevels: localize("allLevels"),
                allKinds: localize("allKinds"),
                runes: localize("runes"),
                diacritics: localize("diacritics"),
                save: localize("saveRepertoire"),
                cancel: localize("cancelRepertoire"),
                level: localize("repertoireLevel"),
                traits: localize("repertoireTraits"),
                select: localize("repertoireSelect"),
                knownOnly: localize("knownOnly"),
                knownOnlyAria: localize("knownOnlyAria"),
                openRuneSheet: localize("openRuneSheet"),
            },
        };
    }

    _onRender(context, options) {
        super._onRender(context, options);
        const root = getApplicationElement(this);
        if (!root) return;

        root.querySelector("[data-olegs-qol-repertoire-search]")?.addEventListener(
            "input",
            () => this.#applyFilters()
        );
        root.querySelector("[data-olegs-qol-repertoire-level]")?.addEventListener(
            "change",
            () => this.#applyFilters()
        );
        root.querySelector("[data-olegs-qol-repertoire-kind]")?.addEventListener(
            "change",
            () => this.#applyFilters()
        );
        root.querySelector("[data-olegs-qol-repertoire-known-only]")?.addEventListener(
            "change",
            () => this.#applyFilters()
        );
        root.querySelectorAll(
            'input[type="checkbox"][data-olegs-qol-content-id]'
        ).forEach((input) => {
            input.addEventListener("change", () =>
                this.#changeSelection(input)
            );
        });
        root.querySelectorAll("[data-olegs-qol-open-rune-sheet]").forEach(
            (button) => {
                button.addEventListener("click", () => {
                    void this.#openRuneSheet(button.dataset.olegsQolContentId);
                });
            }
        );
        root.querySelector("form")?.addEventListener("submit", (event) => {
            event.preventDefault();
            void this.#save();
        });
        root.querySelector("[data-olegs-qol-repertoire-cancel]")?.addEventListener(
            "click",
            () => this.close()
        );
        this.#applyFilters();
    }

    async close(options = {}) {
        applications.delete(this.actor.id);
        return super.close(options);
    }

    #applyFilters() {
        const root = getApplicationElement(this);
        if (!root) return;

        const search = root.querySelector("[data-olegs-qol-repertoire-search]");
        const level = root.querySelector("[data-olegs-qol-repertoire-level]");
        const kind = root.querySelector("[data-olegs-qol-repertoire-kind]");
        const knownOnly = root.querySelector(
            "[data-olegs-qol-repertoire-known-only]"
        );
        const searchValue = String(search?.value ?? "").trim().toLocaleLowerCase("en");
        const levelValue = String(level?.value ?? "all");
        const kindValue = String(kind?.value ?? "all");

        root.querySelectorAll("[data-olegs-qol-repertoire-record]").forEach((row) => {
            const matches =
                (levelValue === "all" || row.dataset.level === levelValue) &&
                (kindValue === "all" || row.dataset.kind === kindValue) &&
                (!knownOnly?.checked ||
                    this.selectedContentIds.has(
                        row.dataset.olegsQolContentId
                    )) &&
                String(row.dataset.name ?? "").toLocaleLowerCase("en").includes(searchValue);
            row.hidden = !matches;
        });
        root.querySelectorAll("[data-olegs-qol-repertoire-group]").forEach((group) => {
            group.hidden = ![...group.querySelectorAll("[data-olegs-qol-repertoire-record]")]
                .some((row) => !row.hidden);
        });
    }

    #changeSelection(input) {
        const { olegsQolContentId: contentId } = input.dataset;
        const record = this.records.find(
            (candidate) => candidate.contentId === contentId
        );
        if (!contentId || !record) return;

        const wasSelected = this.selectedContentIds.has(contentId);
        if (!isRecordAvailable(record, getCharacterLevel(this.actor))) {
            if (!wasSelected || input.checked) {
                input.checked = wasSelected;
                return;
            }

            this.selectedContentIds.delete(contentId);
            this.#replaceSelectionWithLock(input, record);
            this.#applyFilters();
            return;
        }

        if (input.checked) this.selectedContentIds.add(contentId);
        else this.selectedContentIds.delete(contentId);
        this.#applyFilters();
    }

    #replaceSelectionWithLock(input, record) {
        const selection = input.closest(
            ".olegs-qol-runesmith-repertoire__select"
        );
        if (!selection) return;

        const lock = document.createElement("span");
        lock.className = "olegs-qol-runesmith-repertoire__selection-lock";
        lock.setAttribute("role", "img");
        lock.title = localize("availableAtLevel", { level: record.level });
        lock.setAttribute(
            "aria-label",
            localize("lockedRuneAria", { level: record.level })
        );
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-lock";
        icon.setAttribute("aria-hidden", "true");
        lock.append(icon);

        selection.className =
            "olegs-qol-runesmith-repertoire__select olegs-qol-runesmith-repertoire__select--locked";
        selection.replaceChildren(lock);
    }

    #markUnavailableSelections(unavailableRecords) {
        const unavailableIds = new Set(
            unavailableRecords.map((record) => record.contentId)
        );
        const root = getApplicationElement(this);
        if (!root) return;

        root.querySelectorAll("[data-olegs-qol-repertoire-record]").forEach((row) => {
            const contentId = row.dataset.olegsQolContentId;
            if (!unavailableIds.has(contentId)) return;
            row.classList.add(
                "olegs-qol-runesmith-repertoire__record--selected-unavailable"
            );
            const selection = row.querySelector(
                ".olegs-qol-runesmith-repertoire__select"
            );
            if (!selection) return;
            if (!selection.querySelector(
                ".olegs-qol-runesmith-repertoire__selection-warning"
            )) {
                const warning = document.createElement("span");
                warning.className =
                    "olegs-qol-runesmith-repertoire__selection-warning";
                warning.setAttribute("role", "img");
                warning.title = localize("availableAtLevel", {
                    level: Number(row.dataset.level),
                });
                warning.setAttribute(
                    "aria-label",
                    localize("selectedUnavailableAria", {
                        level: Number(row.dataset.level),
                    })
                );
                const icon = document.createElement("i");
                icon.className = "fa-solid fa-lock";
                icon.setAttribute("aria-hidden", "true");
                warning.append(icon);
                selection.append(warning);
            }
        });
    }

    async #openRuneSheet(contentId) {
        const record = this.records.find(
            (candidate) => candidate.contentId === contentId
        );
        if (!record) {
            console.error(
                "Oleg's QoL | Failed to open Runesmith rune sheet: record was not found.",
                { contentId }
            );
            ui.notifications.error(localize("error.openSheetFailed"));
            return;
        }

        try {
            const document = await fromUuid(record.uuid);
            if (!document?.sheet) {
                throw new Error(`Compendium Item ${record.uuid} was not found.`);
            }
            await document.sheet.render(true);
        } catch (error) {
            console.error(
                "Oleg's QoL | Failed to open Runesmith rune sheet.",
                error
            );
            ui.notifications.error(localize("error.openSheetFailed"));
        }
    }

    async #save() {
        const validation = await validateActor(this.actor);
        if (validation.error) {
            ui.notifications.error(localize(`error.${validation.error}`));
            return;
        }

        const selection = validateContentIds(
            [...this.selectedContentIds],
            validation.records,
            validation.actorLevel
        );
        if (!selection) {
            ui.notifications.error(localize("error.invalidSelection"));
            return;
        }
        if (selection.unavailable.length > 0) {
            console.error(
                "Oleg's QoL | Runesmith repertoire contains runes unavailable at the actor's current level.",
                {
                    actorUuid: this.actor.uuid,
                    actorLevel: validation.actorLevel,
                    contentIds: selection.unavailable.map(
                        (record) => record.contentId
                    ),
                }
            );
            this.#markUnavailableSelections(selection.unavailable);
            ui.notifications.error(localize("error.unavailableSelection"));
            return;
        }

        const existingRunesmithFlags =
            this.actor.flags?.[MODULE_ID]?.runesmith;
        const runesmithFlags = foundry.utils.deepClone(
            existingRunesmithFlags &&
                typeof existingRunesmithFlags === "object" &&
                !Array.isArray(existingRunesmithFlags)
                ? existingRunesmithFlags
                : {}
        );
        runesmithFlags.schemaVersion = REPERTOIRE_SCHEMA_VERSION;
        runesmithFlags.repertoire = {
            ...(runesmithFlags.repertoire &&
            typeof runesmithFlags.repertoire === "object" &&
            !Array.isArray(runesmithFlags.repertoire)
                ? runesmithFlags.repertoire
                : {}),
            known: selection.known,
        };

        try {
            await this.actor.update({
                [`flags.${MODULE_ID}.runesmith`]: runesmithFlags,
            });
        } catch (error) {
            console.error("Oleg's QoL | Failed to save Runesmith repertoire.", error);
            ui.notifications.error(localize("error.saveFailed"));
            return;
        }

        ui.notifications.info(localize("repertoireSaved"));
        await this.close();
    }
}

export function canManageRunesmithRepertoire(actor) {
    return actor?.type === "character" &&
        Boolean(getRunesmithPrimaryClass(actor)) &&
        canUpdateActor(actor);
}

export async function openRunesmithRepertoire(actor) {
    const existing = applications.get(actor?.id);
    if (existing) {
        existing.render({ force: false });
        existing.bringToTop?.();
        return existing;
    }

    const pending = pendingOpenings.get(actor?.id);
    if (pending) return pending;

    const opening = (async () => {
        const validation = await validateActor(actor);
        if (validation.error) {
            ui.notifications.error(localize(`error.${validation.error}`));
            return null;
        }

        const alreadyOpen = applications.get(actor.id);
        if (alreadyOpen) {
            alreadyOpen.render({ force: false });
            alreadyOpen.bringToTop?.();
            return alreadyOpen;
        }

        const application = new RunesmithRepertoireApplication(
            actor,
            validation.records
        );
        applications.set(actor.id, application);
        application.render(true);
        return application;
    })().finally(() => pendingOpenings.delete(actor?.id));

    pendingOpenings.set(actor?.id, opening);
    return opening;
}

export function closeRunesmithRepertoireForActor(actor) {
    const application = applications.get(actor?.id);
    if (application) void application.close();
}

export function closeAllRunesmithRepertoireApplications() {
    for (const application of applications.values()) {
        void application.close();
    }
}
