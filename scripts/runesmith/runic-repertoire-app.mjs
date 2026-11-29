import { RunicEntryController } from "./runic-entry-controller.mjs";

const MODULE_ID = "olegs-qol";
const TEMPLATE = `modules/${MODULE_ID}/templates/runesmith/runic-entry.hbs`;
const PART_FIELDS = {
    header: ["canManageEntry", "canManageRepertoire", "canCreateRunicTattoo", "hasRunicTattooFeat", "hideEmptyRunicLevels"],
    statistics: ["classDC", "knownRunesCurrent", "knownRunesMaximum", "etchedRunesCurrent", "etchedRunesMaximum",
        "hasExpandedGlossary", "expandedGlossaryCurrent", "expandedGlossaryMaximum"],
    known: ["knownRuneGroups", "hasKnownRunes", "knownRunesOverLimit", "knownRunesOverLimitText"],
};
const APPLICATION_PARTS = {
    tattoo: "tattooRunes",
    orbiting: "orbitingRunestones",
    traced: "tracedRunes",
    etched: "etchedRunes",
    attention: "attentionApplications",
};
const PARTS = ["header", "statistics", ...Object.keys(APPLICATION_PARTS), "known"];
const APPLICATION_FIELDS = ["applicationId", "contentId", "placement", "name", "img", "sendCardAria", "bearer", "target",
    "requiresConfiguration", "noLongerKnown", "isDormant", "lifecycleLabel", "canConfigure", "canAttachDiacritic",
    "isNeshReaction", "hpText", "descriptionId"];
const KEYED_ELEMENT = "[data-rune-application], [data-known-rune], [data-repertoire-control]";
const DESCRIPTION_BUTTON = "[data-olegs-qol-toggle-rune-description]";
const DESCRIPTION_CONTENT = "[data-olegs-qol-rune-description-content]";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

function getRowKey(row) {
    return row.dataset.runeApplication ?? row.dataset.knownRune ?? row.dataset.repertoireControl;
}

function partState(context, part) {
    const field = APPLICATION_PARTS[part];
    if (!field) return PART_FIELDS[part].map((key) => context[key]);
    return context[field]?.map((row) => [
        ...APPLICATION_FIELDS.map((key) => row[key]),
        Boolean(row.record), row.record?.uuid, row.status?.available,
        Boolean(row.diacritic), row.diacritic?.contentId, row.diacritic?.sendCardAria,
        row.diacritic?.record?.name, row.diacritic?.record?.uuid,
    ]);
}

function getScrollContainer(anchor) {
    const view = anchor.ownerDocument.defaultView;
    for (let parent = anchor.parentElement; parent; parent = parent.parentElement) {
        if (parent.matches(".window-app, .application")) break;
        if (["auto", "scroll"].includes(view.getComputedStyle(parent).overflowY)) return parent;
    }
    return null;
}

/** The module owns this frame-free application; PF2e owns its containing sheet. */
export class RunicRepertoireApplication extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        id: "olegs-qol-runic-repertoire-{id}",
        tag: "section",
        classes: ["olegs-qol-runic-repertoire"],
        window: { frame: false, positioned: false },
        actions: {
            runicAction(event, target) { void this.#controller?.dispatchAction(event, target); },
        },
    };

    static PARTS = Object.fromEntries(PARTS.map((partId) => [partId, { template: TEMPLATE }]));

    #anchor;
    #scroller;
    #scroll = 0;
    #rememberScroll = () => { this.#scroll = this.#scroller.scrollTop; };
    #context;
    #prepare;
    #controllerOptions;
    #controller;
    #decorate;
    #rowMarkup = new WeakMap();
    #refreshTimer;
    #refreshing = false;
    #dirty = false;
    #closing = false;

    constructor(sheet, { prepare, decorate, ...controllerOptions }) {
        super();
        this.sheet = sheet;
        this.#prepare = prepare;
        this.#decorate = decorate;
        this.#controllerOptions = controllerOptions;
    }

    get actor() { return this.sheet.actor; }

    observes(actor) {
        if (!actor?.uuid) return false;
        if (this.actor?.uuid === actor.uuid) return true;
        const applications = this.actor?.flags?.[MODULE_ID]?.runesmith?.applications ?? {};
        return Object.values(applications).some((entries) => Array.isArray(entries) && entries.some((entry) =>
            entry?.bearerActorUuid === actor.uuid || (actor.token && entry?.bearerTokenUuid === actor.token.uuid)
        ));
    }

    mount(anchor) {
        if (this.#closing) return;
        if (this.#anchor !== anchor) {
            this.#anchor = anchor;
            this.#scroller?.removeEventListener("scroll", this.#rememberScroll);
            this.#scroller = getScrollContainer(anchor);
            this.#scroller?.addEventListener("scroll", this.#rememberScroll, { passive: true });
        }
        if (this.element && this.element.nextElementSibling !== anchor) {
            anchor.before(this.element);
            if (this.#scroller) this.#scroller.scrollTop = this.#scroll;
        }
        this.refresh();
    }

    refresh() {
        if (this.#closing) return;
        this.#dirty = true;
        if (this.#refreshing) return;
        clearTimeout(this.#refreshTimer);
        this.#refreshTimer = setTimeout(() => { void this.#applyRefresh(); }, 32);
    }

    async #applyRefresh() {
        if (!this.#dirty || this.#closing || !this.#anchor?.isConnected) return;
        this.#dirty = false;
        this.#refreshing = true;
        try {
            if (!this.rendered) {
                await this.render({ force: true });
                return;
            }
            const next = await this.#prepare(this.sheet);
            if (this.#closing || !this.#anchor?.isConnected) return;
            const previous = this.#context;
            const parts = PARTS.filter((id) =>
                next.entryEnabled !== previous.entryEnabled || !foundry.utils.equals(next.i18n, previous.i18n) ||
                !foundry.utils.equals(partState(previous, id), partState(next, id))
            );
            if (parts.length) await this.render({ parts, repertoireContext: next });
            else this.#useContext(next);
        } catch (error) {
            console.error("Oleg's QoL | Failed to refresh Runic Repertoire.", { actorUuid: this.actor?.uuid, error });
        } finally {
            this.#refreshing = false;
            if (this.#dirty) this.refresh();
        }
    }

    async _prepareContext(options) {
        options.repertoireContext ??= await this.#prepare(this.sheet);
        return options.repertoireContext;
    }

    async _preparePartContext(partId, context) {
        return { ...context, partId, repertoireId: this.id };
    }

    async _insertElement(element) {
        if (!this.#closing) this.#anchor?.before(element);
    }

    #useContext(context) {
        this.#context = context;
        this.#controller?.setContext(context.actions, context.loadDescription);
    }

    _replaceHTML(result, content, options) {
        const context = options.repertoireContext;
        const nextParts = Object.values(result);
        const previousRows = new Map([...content.querySelectorAll(KEYED_ELEMENT)].map((row) => [getRowKey(row), row]));
        const restore = [];
        const active = content.ownerDocument.activeElement;
        const scroll = this.#scroller?.isConnected ? this.#scroller.scrollTop : this.#scroll;
        const retained = new Set();
        for (const part of nextParts) {
            this.#decorate(part, context);
            if (part.matches("[data-olegs-qol-action]")) part.dataset.action = "runicAction";
            for (const action of part.querySelectorAll("[data-olegs-qol-action]")) action.dataset.action = "runicAction";
            for (const row of part.querySelectorAll(KEYED_ELEMENT)) {
                const key = getRowKey(row);
                const prior = previousRows.get(key);
                const markup = row.outerHTML;
                this.#rowMarkup.set(row, markup);
                retained.add(key);
                if (prior && this.#rowMarkup.get(prior) === markup) {
                    row.replaceWith(prior);
                    continue;
                }
                if (!prior) continue;
                this.#controller?.invalidateDescription(key);
                const oldButton = prior.querySelector(DESCRIPTION_BUTTON);
                const newButton = row.querySelector(DESCRIPTION_BUTTON);
                if (!newButton) continue;
                if (oldButton?.getAttribute("aria-expanded") === "true") {
                    const oldContent = prior.querySelector(DESCRIPTION_CONTENT);
                    const newContent = row.querySelector(DESCRIPTION_CONTENT);
                    if (oldContent && newContent) {
                        newContent.replaceChildren(...oldContent.childNodes);
                        newContent.closest("[data-olegs-qol-rune-description]").hidden = false;
                        for (const attribute of ["aria-expanded", "aria-label", "title"]) {
                            newButton.setAttribute(attribute, oldButton.getAttribute(attribute));
                        }
                    }
                    restore.push(newButton);
                } else if (oldButton?.hasAttribute("aria-busy")) {
                    restore.push(newButton);
                }
            }
        }
        const replaced = new Set(Object.keys(result));
        for (const [key, row] of previousRows) {
            if (!retained.has(key) && replaced.has(row.closest("[data-application-part]")?.dataset.applicationPart)) {
                this.#controller?.invalidateDescription(key);
            }
        }
        super._replaceHTML(result, content, options);
        if (context) this.#useContext(context);
        if (active?.isConnected && content.contains(active)) active.focus({ preventScroll: true });
        if (this.#scroller?.isConnected) this.#scroller.scrollTop = scroll;
        for (const button of restore) void this.#controller?.restoreDescription(button);
    }

    _onRender(context, options) {
        super._onRender(context, options);
        if (!this.#controller) {
            this.#controller = new RunicEntryController({ ...this.#controllerOptions, root: this.element, stableActions: true });
        }
        this.#useContext(context);
        this.element.classList.toggle("olegs-qol-runic-entry", context.entryEnabled);
        this.element.classList.toggle("olegs-qol-runic-entry--shell", context.entryEnabled);
        this.element.classList.toggle("olegs-qol-runic-entry--hide-empty-levels", context.hideEmptyRunicLevels);
        if (context.entryEnabled) this.element.setAttribute("aria-labelledby", `olegs-qol-runic-entry-title-${this.id}`);
        else this.element.removeAttribute("aria-labelledby");
    }

    async close(options) {
        this.#closing = true;
        clearTimeout(this.#refreshTimer);
        this.#scroller?.removeEventListener("scroll", this.#rememberScroll);
        this.#controller?.destroy();
        return super.close(options);
    }
}
