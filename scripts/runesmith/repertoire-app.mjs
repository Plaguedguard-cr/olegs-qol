import { runeRegistry } from "./rune-registry.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.Runesmith";
const RUNESMITH_CLASS_SLUG = "runesmith";
const REPERTOIRE_SCHEMA_VERSION = 1;
const REPERTOIRE_TEMPLATE =
    `modules/${MODULE_ID}/templates/runesmith/repertoire.hbs`;
const applications = new Map();
const pendingOpenings = new Map();

function isRunesmithChangesEnabled() {
    try {
        return Boolean(game.settings.get(MODULE_ID, "runesmithChangesEnabled"));
    } catch {
        return false;
    }
}

function localize(key, replacements = {}) {
    return game.i18n.format(`${I18N_PREFIX}.${key}`, replacements);
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
    })[character]);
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

export function getRunesmithCharacterLevel(actor) {
    const level = actor?.level;
    return Number.isInteger(level) && level >= 1 ? level : null;
}

export function getRunicRepertoireMaximum(actor) {
    if (!getRunesmithPrimaryClass(actor)) return null;

    const level = getRunesmithCharacterLevel(actor);
    if (level === null || level > 20) return null;
    if (level <= 4) return 4;
    if (level <= 8) return 6;
    if (level <= 12) return 8;
    if (level <= 16) return 10;
    return 12;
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
    const actorLevel = getRunesmithCharacterLevel(actor);
    if (actorLevel === null) return { error: "actorLevelUnavailable" };
    const repertoireMaximum = getRunicRepertoireMaximum(actor);
    if (repertoireMaximum === null) return { error: "actorLevelUnavailable" };
    return { records, actorLevel, repertoireMaximum };
}

export function getKnownRunesmithContentIds(actor) {
    const known = actor?.flags?.[MODULE_ID]?.runesmith?.repertoire?.known;
    if (!Array.isArray(known)) return new Set();

    return new Set(
        known.filter((contentId) => typeof contentId === "string")
    );
}

function getKnownContentIds(actor) {
    return new Set(
        [...getKnownRunesmithContentIds(actor)].filter((contentId) =>
            runeRegistry.has(contentId)
        )
    );
}

export async function openRunesmithRuneSheet(record) {
    if (!record?.uuid) {
        console.error(
            "Oleg's QoL | Failed to open Runesmith rune sheet: record was not found.",
            { contentId: record?.contentId }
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
        console.error("Oleg's QoL | Failed to open Runesmith rune sheet.", error);
        ui.notifications.error(localize("error.openSheetFailed"));
    }
}

export async function sendRunesmithRuneCardToChat({ actor, record, event, actions = "" }) {
    if (!record?.uuid) {
        console.error(
            "Oleg's QoL | Failed to send Runesmith rune card: record was not found.",
            { contentId: record?.contentId }
        );
        ui.notifications.error(localize("error.sendCardFailed"));
        return;
    }

    try {
        const document = await fromUuid(record.uuid);
        if (document?.documentName !== "Item" || typeof document.toMessage !== "function") {
            throw new Error(`Compendium Item ${record.uuid} was not found.`);
        }
        const item = actor && document.actor?.uuid !== actor.uuid
            ? new document.constructor(document.toObject(), { parent: actor })
            : document;
        const message = await item.toMessage(event);
        if (typeof actions === "string" && actions && message?.update) {
            await message.update({
                content: `${message.content}<section class="olegs-qol-runesmith-rune-card__actions" aria-label="${escapeHtml(localize("runeSpecificActions"))}">${actions}</section>`,
            });
        }
    } catch (error) {
        console.error("Oleg's QoL | Failed to send Runesmith rune card to chat.", error);
        ui.notifications.error(localize("error.sendCardFailed"));
    }
}

async function getEnrichedRuneDescription(record, actor) {
    const document = await fromUuid(record.uuid);
    const rawDescription = document?.system?.description?.value;
    if (document?.documentName !== "Item" || typeof rawDescription !== "string") {
        throw new Error(`Compendium Item ${record.uuid} was not found.`);
    }
    return {
        document,
        description: await TextEditor.enrichHTML(rawDescription, {
            relativeTo: document,
            rollData: actor?.getRollData?.() ?? document.getRollData?.() ?? {},
        }),
    };
}

export async function sendRunesmithCompositeRuneCardToChat({ actor, baseRune, diacritic, compositeName }) {
    if (!baseRune?.uuid || !diacritic?.uuid || !compositeName) {
        console.error("Oleg's QoL | Failed to send composite Runesmith rune card: incomplete rune data.", { baseRune, diacritic, compositeName });
        ui.notifications.error(localize("error.compositeCardFailed"));
        return;
    }
    try {
        const [base, attached] = await Promise.all([
            getEnrichedRuneDescription(baseRune, actor),
            getEnrichedRuneDescription(diacritic, actor),
        ]);
        const content = `<article class="olegs-qol-runesmith-composite-card"><header><img src="${escapeHtml(baseRune.img)}" alt=""><h2>${escapeHtml(compositeName)}</h2></header><section><h3>${escapeHtml(base.document.name)}</h3>${base.description}</section><section class="olegs-qol-runesmith-composite-card__diacritic"><header><img src="${escapeHtml(diacritic.img)}" alt=""><div><strong>${escapeHtml(localize("diacriticLabel"))}: ${escapeHtml(attached.document.name)}</strong><span>${escapeHtml(localize("diacriticType"))}</span></div></header>${attached.description}</section></article>`;
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content,
        });
    } catch (error) {
        console.error("Oleg's QoL | Failed to send composite Runesmith rune card to chat.", { baseRune, diacritic, error });
        ui.notifications.error(localize("error.compositeCardFailed"));
    }
}

function groupRecords(records, selectedContentIds, actorLevel, repertoireMaximum) {
    const current = selectedContentIds.size;
    const limitReached = current >= repertoireMaximum;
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
            limitBlocked: available && !selected && limitReached,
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
            sendCardAria: localize("sendRuneToChatName", {
                name: record.name,
            }),
            repertoireLimitReached: localize("repertoireLimitReached", {
                current,
                maximum: repertoireMaximum,
            }),
        });
    }

    return [...groups.values()];
}

function validateContentIds(contentIds, records, actorLevel, repertoireMaximum) {
    if (!Array.isArray(contentIds)) return null;
    if (!Number.isInteger(repertoireMaximum) || repertoireMaximum < 1) {
        return null;
    }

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
        overLimit: selectedRecords.length > repertoireMaximum,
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
        const actorLevel = getRunesmithCharacterLevel(this.actor) ?? 0;
        const repertoireMaximum = getRunicRepertoireMaximum(this.actor) ?? 0;
        const repertoireCurrent = this.selectedContentIds.size;
        return {
            groups: groupRecords(
                this.records,
                this.selectedContentIds,
                actorLevel,
                repertoireMaximum
            ),
            repertoireCurrent,
            repertoireMaximum,
            repertoireOverLimit: repertoireCurrent > repertoireMaximum,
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
                sendRuneToChat: localize("sendRuneToChat"),
                knownRunesCount: localize("knownRunesCount", {
                    current: repertoireCurrent,
                    maximum: repertoireMaximum,
                }),
                repertoireExceedsMaximum: localize(
                    "repertoireExceedsMaximum"
                ),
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
                button.addEventListener("click", (event) => {
                    event.stopPropagation();
                    void this.#openRuneSheet(button.dataset.olegsQolContentId);
                });
            }
        );
        root.querySelectorAll("[data-olegs-qol-send-rune-card]").forEach(
            (button) => {
                button.addEventListener("click", (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    void this.#sendRuneCard(
                        button.dataset.olegsQolContentId,
                        event
                    );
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
        this.#refreshSelectionLimit();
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
        const repertoireMaximum = getRunicRepertoireMaximum(this.actor);
        if (
            !wasSelected &&
            input.checked &&
            (repertoireMaximum === null ||
                this.selectedContentIds.size >= repertoireMaximum)
        ) {
            input.checked = false;
            this.#refreshSelectionLimit();
            return;
        }
        if (!isRecordAvailable(record, getRunesmithCharacterLevel(this.actor))) {
            if (!wasSelected || input.checked) {
                input.checked = wasSelected;
                return;
            }

            this.selectedContentIds.delete(contentId);
            this.#replaceSelectionWithLock(input, record);
            this.#refreshSelectionLimit();
            this.#applyFilters();
            return;
        }

        if (input.checked) this.selectedContentIds.add(contentId);
        else this.selectedContentIds.delete(contentId);
        this.#refreshSelectionLimit();
        this.#applyFilters();
    }

    #refreshSelectionLimit() {
        const root = getApplicationElement(this);
        const repertoireMaximum = getRunicRepertoireMaximum(this.actor);
        if (!root || repertoireMaximum === null) return;

        const current = this.selectedContentIds.size;
        const limitReached = current >= repertoireMaximum;
        const overLimit = current > repertoireMaximum;
        const counter = root.querySelector("[data-olegs-qol-repertoire-count]");
        if (counter) {
            counter.textContent = localize("knownRunesCount", {
                current,
                maximum: repertoireMaximum,
            });
            counter.classList.toggle(
                "olegs-qol-runesmith-repertoire__count--over-limit",
                overLimit
            );
        }
        root.classList.toggle(
            "olegs-qol-runesmith-repertoire--over-limit",
            overLimit
        );
        const overLimitWarning = root.querySelector(
            "[data-olegs-qol-repertoire-over-limit]"
        );
        if (overLimitWarning) overLimitWarning.hidden = !overLimit;

        root.querySelectorAll(
            'input[type="checkbox"][data-olegs-qol-content-id]'
        ).forEach((input) => {
            const contentId = input.dataset.olegsQolContentId;
            const record = this.records.find(
                (candidate) => candidate.contentId === contentId
            );
            const selected = this.selectedContentIds.has(contentId);
            if (!record || !isRecordAvailable(record, getRunesmithCharacterLevel(this.actor))) {
                return;
            }

            const limitBlocked = !selected && limitReached;
            input.disabled = limitBlocked;
            input.title = limitBlocked
                ? localize("repertoireLimitReached", {
                    current,
                    maximum: repertoireMaximum,
                })
                : "";
            input.setAttribute(
                "aria-label",
                limitBlocked
                    ? localize("repertoireLimitReached", {
                        current,
                        maximum: repertoireMaximum,
                    })
                    : localize("repertoireSelect", { name: record.name })
            );
            input.closest("[data-olegs-qol-repertoire-record]")?.classList.toggle(
                "olegs-qol-runesmith-repertoire__record--limit-blocked",
                limitBlocked
            );
        });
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
        await openRunesmithRuneSheet(record ?? { contentId });
    }

    async #sendRuneCard(contentId, event) {
        const record = this.records.find(
            (candidate) => candidate.contentId === contentId
        );
        await sendRunesmithRuneCardToChat({
            actor: this.actor,
            record: record ?? { contentId },
            event,
        });
    }

    async #save() {
        if (!isRunesmithChangesEnabled()) return;
        const validation = await validateActor(this.actor);
        if (validation.error) {
            ui.notifications.error(localize(`error.${validation.error}`));
            return;
        }

        const selection = validateContentIds(
            [...this.selectedContentIds],
            validation.records,
            validation.actorLevel,
            validation.repertoireMaximum
        );
        if (!selection) {
            console.error("Oleg's QoL | Runesmith repertoire selection is invalid.", {
                actorUuid: this.actor.uuid,
            });
            ui.notifications.error(localize("error.invalidSelection"));
            return;
        }
        if (selection.overLimit) {
            console.error(
                "Oleg's QoL | Runesmith repertoire exceeds its maximum size.",
                {
                    actorUuid: this.actor.uuid,
                    current: selection.known.length,
                    maximum: validation.repertoireMaximum,
                }
            );
            this.#refreshSelectionLimit();
            ui.notifications.error(localize("error.repertoireExceedsMaximum"));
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
        try {
            if (this.actor.sheet?.rendered) {
                await this.actor.sheet.render({ force: true });
            }
        } catch (error) {
            console.error(
                "Oleg's QoL | Failed to refresh the Runesmith actor sheet.",
                error
            );
        }
        await this.close();
    }
}

export function canManageRunesmithRepertoire(actor) {
    return isRunesmithChangesEnabled() && actor?.type === "character" &&
        Boolean(getRunesmithPrimaryClass(actor)) &&
        canUpdateActor(actor);
}

export async function openRunesmithRepertoire(actor) {
    if (!isRunesmithChangesEnabled()) return null;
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
