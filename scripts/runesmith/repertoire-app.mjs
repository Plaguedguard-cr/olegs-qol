import { runeRegistry } from "./rune-registry.mjs";
import {
    escapeHtml,
    getApplicationElement,
} from "../ui/presentation-utils.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.Runesmith";
const RUNESMITH_CLASS_SLUG = "runesmith";
const EXPANDED_GLOSSARY_FEAT_SLUG = "expanded-glossary";
const LIVING_LEXICON_FEAT_SLUG = "living-lexicon";
const EXPANDED_GLOSSARY_MAXIMUM = 2;
const EXPANDED_GLOSSARY_RUNE_LEVEL_MAXIMUM = 9;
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
    const baseMaximum = level <= 4
        ? 4
        : level <= 8
            ? 6
            : level <= 12
                ? 8
                : level <= 16
                    ? 10
                    : 12;
    const livingLexiconBonus = actor.itemTypes?.feat?.some((feat) =>
        feat?.type === "feat" && feat.slug === LIVING_LEXICON_FEAT_SLUG
    ) ? 1 : 0;
    return baseMaximum + livingLexiconBonus;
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

export function getOrdinaryKnownRunesmithContentIds(actor) {
    const known = actor?.flags?.[MODULE_ID]?.runesmith?.repertoire?.known;
    if (!Array.isArray(known)) return new Set();

    return new Set(
        known.filter((contentId) => typeof contentId === "string")
    );
}

export function hasExpandedGlossary(actor) {
    return Boolean(actor?.itemTypes?.feat?.some((feat) =>
        feat?.type === "feat" && feat.slug === EXPANDED_GLOSSARY_FEAT_SLUG
    ));
}

export function getExpandedGlossaryRunesmithContentIds(actor) {
    const expanded = actor?.flags?.[MODULE_ID]?.runesmith?.repertoire?.expandedGlossary;
    if (!Array.isArray(expanded)) return new Set();

    return new Set(expanded.filter((contentId) => typeof contentId === "string"));
}

export function getKnownRunesmithContentIds(actor) {
    const ordinary = getOrdinaryKnownRunesmithContentIds(actor);
    if (!hasExpandedGlossary(actor)) return ordinary;

    const actorLevel = getRunesmithCharacterLevel(actor);
    const expanded = [...getExpandedGlossaryRunesmithContentIds(actor)].filter((contentId) => {
        const record = runeRegistry.get(contentId);
        return Boolean(record && record.level <= EXPANDED_GLOSSARY_RUNE_LEVEL_MAXIMUM &&
            isRecordAvailable(record, actorLevel));
    });
    return new Set([...ordinary, ...expanded]);
}

function getKnownContentIds(actor) {
    return new Set(
        [...getOrdinaryKnownRunesmithContentIds(actor)].filter((contentId) =>
            runeRegistry.has(contentId)
        )
    );
}

function getExpandedGlossaryContentIds(actor) {
    return new Set(
        [...getExpandedGlossaryRunesmithContentIds(actor)].filter((contentId) =>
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
    if (record?.virtual === true && typeof record.description === "string") {
        return {
            document: null,
            name: record.name,
            description: await TextEditor.enrichHTML(record.description, {
                rollData: actor?.getRollData?.() ?? {},
            }),
        };
    }
    const document = await fromUuid(record.uuid);
    const rawDescription = document?.system?.description?.value;
    if (document?.documentName !== "Item" || typeof rawDescription !== "string") {
        throw new Error(`Compendium Item ${record.uuid} was not found.`);
    }
    return {
        document,
        name: document.name,
        description: await TextEditor.enrichHTML(rawDescription, {
            relativeTo: document,
            rollData: actor?.getRollData?.() ?? document.getRollData?.() ?? {},
        }),
    };
}

export async function sendRunesmithCompositeRuneCardToChat({ actor, baseRune, diacritic, compositeName }) {
    if (!baseRune?.uuid || (!diacritic?.uuid && diacritic?.virtual !== true) || !compositeName) {
        console.error("Oleg's QoL | Failed to send composite Runesmith rune card: incomplete rune data.", { baseRune, diacritic, compositeName });
        ui.notifications.error(localize("error.compositeCardFailed"));
        return;
    }
    try {
        const [base, attached] = await Promise.all([
            getEnrichedRuneDescription(baseRune, actor),
            getEnrichedRuneDescription(diacritic, actor),
        ]);
        const content = `<article class="olegs-qol-runesmith-composite-card"><header><img src="${escapeHtml(baseRune.img)}" alt=""><h2>${escapeHtml(compositeName)}</h2></header><section><h3>${escapeHtml(base.name)}</h3>${base.description}</section><section class="olegs-qol-runesmith-composite-card__diacritic"><header><img src="${escapeHtml(diacritic.img)}" alt=""><div><strong>${escapeHtml(localize("diacriticLabel"))}: ${escapeHtml(attached.name)}</strong><span>${escapeHtml(localize("diacriticType"))}</span></div></header>${attached.description}</section></article>`;
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content,
        });
    } catch (error) {
        console.error("Oleg's QoL | Failed to send composite Runesmith rune card to chat.", { baseRune, diacritic, error });
        ui.notifications.error(localize("error.compositeCardFailed"));
    }
}

function groupRecords(records, selectedContentIds, expandedGlossaryContentIds, actorLevel, repertoireMaximum, expandedGlossaryEnabled) {
    const current = selectedContentIds.size;
    const expandedCurrent = expandedGlossaryContentIds.size;
    const limitReached = current >= repertoireMaximum;
    const expandedLimitReached = expandedCurrent >= EXPANDED_GLOSSARY_MAXIMUM;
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
        const expandedSelected = expandedGlossaryContentIds.has(record.contentId);
        const available = isRecordAvailable(record, actorLevel);
        const expandedAvailable = available && record.level <= EXPANDED_GLOSSARY_RUNE_LEVEL_MAXIMUM;
        groups.get(record.level)?.records.push({
            ...record,
            selected,
            expandedSelected,
            available,
            expandedAvailable,
            expandedGlossaryEnabled,
            limitBlocked: available && !selected && limitReached,
            expandedLimitBlocked: expandedAvailable && !expandedSelected && expandedLimitReached,
            selectedUnavailable: selected && !available,
            expandedSelectedUnavailable: expandedSelected && !expandedAvailable,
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
            expandedGlossaryLimitReached: localize("expandedGlossaryLimitReached", {
                current: expandedCurrent,
                maximum: EXPANDED_GLOSSARY_MAXIMUM,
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

function validateExpandedGlossaryContentIds(contentIds, ordinaryContentIds, records, actorLevel) {
    if (!Array.isArray(contentIds)) return null;

    const expanded = new Set();
    for (const contentId of contentIds) {
        if (
            typeof contentId !== "string" ||
            expanded.has(contentId) ||
            ordinaryContentIds.has(contentId) ||
            !runeRegistry.has(contentId)
        ) {
            return null;
        }
        expanded.add(contentId);
    }
    if (expanded.size > EXPANDED_GLOSSARY_MAXIMUM) return null;

    const selectedRecords = records.filter((record) => expanded.has(record.contentId));
    if (selectedRecords.length !== expanded.size) return null;
    if (selectedRecords.some((record) =>
        record.level > EXPANDED_GLOSSARY_RUNE_LEVEL_MAXIMUM ||
        !isRecordAvailable(record, actorLevel)
    )) return null;

    return selectedRecords.map((record) => record.contentId);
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
        this.expandedGlossaryEnabled = hasExpandedGlossary(actor);
        this.expandedGlossaryContentIds = this.expandedGlossaryEnabled
            ? getExpandedGlossaryContentIds(actor)
            : new Set();
    }

    async _prepareContext(_options) {
        const actorLevel = getRunesmithCharacterLevel(this.actor) ?? 0;
        const repertoireMaximum = getRunicRepertoireMaximum(this.actor) ?? 0;
        const repertoireCurrent = this.selectedContentIds.size;
        const expandedGlossaryCurrent = this.expandedGlossaryContentIds.size;
        return {
            groups: groupRecords(
                this.records,
                this.selectedContentIds,
                this.expandedGlossaryContentIds,
                actorLevel,
                repertoireMaximum,
                this.expandedGlossaryEnabled
            ),
            repertoireCurrent,
            repertoireMaximum,
            repertoireOverLimit: repertoireCurrent > repertoireMaximum,
            expandedGlossaryEnabled: this.expandedGlossaryEnabled,
            expandedGlossaryCurrent,
            expandedGlossaryMaximum: EXPANDED_GLOSSARY_MAXIMUM,
            expandedGlossaryOverLimit: expandedGlossaryCurrent > EXPANDED_GLOSSARY_MAXIMUM,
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
                known: localize("known"),
                expandedGlossaryCount: localize("expandedGlossaryCount", {
                    current: expandedGlossaryCurrent,
                    maximum: EXPANDED_GLOSSARY_MAXIMUM,
                }),
                expandedGlossary: localize("expandedGlossary"),
                expandedGlossaryShort: localize("expandedGlossaryShort"),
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
                    this.selectedContentIds.has(row.dataset.olegsQolContentId) ||
                    this.expandedGlossaryContentIds.has(row.dataset.olegsQolContentId)) &&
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

        const source = input.dataset.olegsQolRepertoireSource;
        const selectingExpandedGlossary = source === "expanded-glossary";
        const selectedContentIds = selectingExpandedGlossary
            ? this.expandedGlossaryContentIds
            : this.selectedContentIds;
        const otherContentIds = selectingExpandedGlossary
            ? this.selectedContentIds
            : this.expandedGlossaryContentIds;
        const wasSelected = selectedContentIds.has(contentId);
        const repertoireMaximum = getRunicRepertoireMaximum(this.actor);
        const selectionMaximum = selectingExpandedGlossary
            ? EXPANDED_GLOSSARY_MAXIMUM
            : repertoireMaximum;
        const available = isRecordAvailable(record, getRunesmithCharacterLevel(this.actor)) &&
            (!selectingExpandedGlossary || record.level <= EXPANDED_GLOSSARY_RUNE_LEVEL_MAXIMUM);
        if (
            !wasSelected &&
            input.checked &&
            (selectionMaximum === null || selectedContentIds.size >= selectionMaximum)
        ) {
            input.checked = false;
            ui.notifications.warn(localize(selectingExpandedGlossary
                ? "expandedGlossaryLimitReached"
                : "repertoireLimitReached", {
                current: selectedContentIds.size,
                maximum: selectionMaximum ?? 0,
            }));
            this.#refreshSelectionLimit();
            return;
        }
        if (!available) {
            if (!wasSelected || input.checked) {
                input.checked = wasSelected;
                return;
            }

            selectedContentIds.delete(contentId);
            this.#replaceSelectionWithLock(input, record);
            this.#refreshSelectionLimit();
            this.#applyFilters();
            return;
        }

        if (input.checked) {
            selectedContentIds.add(contentId);
            otherContentIds.delete(contentId);
        } else selectedContentIds.delete(contentId);
        this.#syncSelectionInputs(contentId);
        this.#refreshSelectionLimit();
        this.#applyFilters();
    }

    #refreshSelectionLimit() {
        const root = getApplicationElement(this);
        const repertoireMaximum = getRunicRepertoireMaximum(this.actor);
        if (!root || repertoireMaximum === null) return;

        const current = this.selectedContentIds.size;
        const expandedCurrent = this.expandedGlossaryContentIds.size;
        const expandedOverLimit = expandedCurrent > EXPANDED_GLOSSARY_MAXIMUM;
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
        const expandedCounter = root.querySelector(
            "[data-olegs-qol-expanded-glossary-count]"
        );
        if (expandedCounter) {
            expandedCounter.textContent = localize("expandedGlossaryCount", {
                current: expandedCurrent,
                maximum: EXPANDED_GLOSSARY_MAXIMUM,
            });
            expandedCounter.classList.toggle(
                "olegs-qol-runesmith-repertoire__count--over-limit",
                expandedOverLimit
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
            ".olegs-qol-runesmith-repertoire__select--known, .olegs-qol-runesmith-repertoire__select--expanded"
        ).forEach((selection) => {
            const row = selection.closest("[data-olegs-qol-repertoire-record]");
            const contentId = row?.dataset.olegsQolContentId;
            const expandedGlossary = selection.classList.contains(
                "olegs-qol-runesmith-repertoire__select--expanded"
            );
            const record = this.records.find(
                (candidate) => candidate.contentId === contentId
            );
            const selected = expandedGlossary
                ? this.expandedGlossaryContentIds.has(contentId)
                : this.selectedContentIds.has(contentId);
            const available = record && isRecordAvailable(
                record,
                getRunesmithCharacterLevel(this.actor)
            ) && (!expandedGlossary || record.level <= EXPANDED_GLOSSARY_RUNE_LEVEL_MAXIMUM);
            if (!available) {
                return;
            }

            const limitBlocked = !selected && (expandedGlossary
                ? expandedCurrent >= EXPANDED_GLOSSARY_MAXIMUM
                : limitReached);
            const input = selection.querySelector("input");
            if (limitBlocked && input) {
                this.#replaceSelectionWithLimitLock(selection, {
                    current: expandedGlossary ? expandedCurrent : current,
                    maximum: expandedGlossary
                        ? EXPANDED_GLOSSARY_MAXIMUM
                        : repertoireMaximum,
                    expandedGlossary,
                });
            } else if (!limitBlocked && !selected && !input) {
                this.#restoreSelectionCheckbox(selection, record, {
                    expandedGlossary,
                });
            }
            selection.classList.toggle(
                "olegs-qol-runesmith-repertoire__select--limit-blocked",
                limitBlocked
            );
        });
    }

    #replaceSelectionWithLimitLock(selection, { current, maximum, expandedGlossary }) {
        const message = localize(expandedGlossary
            ? "expandedGlossaryLimitReached"
            : "repertoireLimitReached", { current, maximum });
        const lock = document.createElement("span");
        lock.className = "olegs-qol-runesmith-repertoire__selection-lock";
        lock.setAttribute("role", "img");
        lock.title = message;
        lock.setAttribute("aria-label", message);
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-lock";
        icon.setAttribute("aria-hidden", "true");
        lock.append(icon);
        selection.replaceChildren(lock);
    }

    #restoreSelectionCheckbox(selection, record, { expandedGlossary }) {
        const source = expandedGlossary ? "expanded-glossary" : "known";
        const label = document.createElement("label");
        label.className = "olegs-qol-runesmith-repertoire__select-label";
        const labelText = document.createElement("span");
        labelText.className = "olegs-qol-runesmith-repertoire__select-label-text";
        labelText.textContent = `${expandedGlossary
            ? localize("expandedGlossaryShort")
            : localize("select")} ${record.name}`;
        const input = document.createElement("input");
        input.type = "checkbox";
        input.dataset.olegsQolContentId = record.contentId;
        input.dataset.olegsQolRepertoireSource = source;
        input.setAttribute("aria-label", localize("repertoireSelect", {
            name: record.name,
        }));
        input.addEventListener("change", () => this.#changeSelection(input));
        label.append(labelText, input);
        selection.replaceChildren(label);
    }

    #syncSelectionInputs(contentId) {
        const root = getApplicationElement(this);
        if (!root) return;
        root.querySelectorAll(`[data-olegs-qol-content-id="${CSS.escape(contentId)}"]`).forEach((input) => {
            input.checked = input.dataset.olegsQolRepertoireSource === "expanded-glossary"
                ? this.expandedGlossaryContentIds.has(contentId)
                : this.selectedContentIds.has(contentId);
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

        const sourceClass = input.dataset.olegsQolRepertoireSource === "expanded-glossary"
            ? "olegs-qol-runesmith-repertoire__select--expanded"
            : "olegs-qol-runesmith-repertoire__select--known";
        selection.className =
            `olegs-qol-runesmith-repertoire__select ${sourceClass} olegs-qol-runesmith-repertoire__select--locked`;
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
        if (this.expandedGlossaryEnabled && !hasExpandedGlossary(this.actor)) {
            ui.notifications.error(localize("error.invalidExpandedGlossarySelection"));
            return;
        }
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
        const expandedGlossarySelection = this.expandedGlossaryEnabled
            ? validateExpandedGlossaryContentIds(
                [...this.expandedGlossaryContentIds],
                new Set(selection.known),
                validation.records,
                validation.actorLevel
            )
            : null;
        if (this.expandedGlossaryEnabled && !expandedGlossarySelection) {
            console.error("Oleg's QoL | Expanded Glossary selection is invalid.", {
                actorUuid: this.actor.uuid,
            });
            ui.notifications.error(localize("error.invalidExpandedGlossarySelection"));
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
            ...(this.expandedGlossaryEnabled
                ? { expandedGlossary: expandedGlossarySelection }
                : {}),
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
