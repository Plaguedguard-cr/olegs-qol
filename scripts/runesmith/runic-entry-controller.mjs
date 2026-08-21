import { normalizeRunicEntryActionIntent } from "./runic-entry-action-registry.mjs";

const controllers = new WeakMap();

function getActionElement(root, event) {
    const target = event.target;
    if (!(target instanceof Element)) return null;
    const action = target.closest("[data-olegs-qol-action]");
    return action && (action === root || root.contains(action)) ? action : null;
}

function getDescriptionContentElement(description) {
    return description?.querySelector?.(
        "[data-olegs-qol-rune-description-content]"
    ) ?? description;
}

export class RunicEntryController {
    #root;
    #registry;
    #context;
    #loadDescription;
    #descriptionLabel;
    #onDescriptionError;
    #onActionError;
    #acceptAction;
    #descriptionCache = new Map();
    #loadingDescriptions = new Set();
    #runningElements = new WeakSet();
    #clickListener;

    constructor({
        root,
        registry,
        context = {},
        loadDescription = null,
        descriptionLabel = null,
        onDescriptionError = null,
        onActionError = null,
        acceptAction = null,
    }) {
        if (!(root instanceof HTMLElement)) throw new TypeError("Runic Entry controller requires an HTML root.");
        if (!registry?.dispatch || !registry?.resolve) throw new TypeError("Runic Entry controller requires an action registry.");
        this.#root = root;
        this.#registry = registry;
        this.#context = context;
        this.#loadDescription = loadDescription;
        this.#descriptionLabel = descriptionLabel;
        this.#onDescriptionError = onDescriptionError;
        this.#onActionError = onActionError;
        this.#acceptAction = typeof acceptAction === "function" ? acceptAction : () => true;
        this.#clickListener = (event) => { void this.#onClick(event); };
    }

    mount() {
        this.#root.addEventListener("click", this.#clickListener);
        return this;
    }

    destroy() {
        this.#root.removeEventListener("click", this.#clickListener);
        controllers.delete(this.#root);
    }

    async toggleDescription({ intent, element }) {
        if (typeof this.#loadDescription !== "function" || !(element instanceof HTMLElement)) return null;
        const contentId = intent.contentId;
        const descriptionKey = intent.descriptionKey ?? contentId;
        const description = descriptionKey
            ? this.#root.querySelector(`[data-olegs-qol-rune-description="${CSS.escape(descriptionKey)}"]`)
            : null;
        const descriptionContent = getDescriptionContentElement(description);
        if (!contentId || !(description instanceof HTMLElement) || this.#loadingDescriptions.has(descriptionKey)) {
            return null;
        }
        if (element.getAttribute("aria-expanded") === "true") {
            this.#setDescriptionExpanded(element, description, false);
            return false;
        }

        const cached = this.#descriptionCache.get(descriptionKey);
        if (cached !== undefined) {
            descriptionContent.innerHTML = cached;
            this.#setDescriptionExpanded(element, description, true);
            return true;
        }

        this.#loadingDescriptions.add(descriptionKey);
        element.setAttribute("aria-busy", "true");
        try {
            const html = await this.#loadDescription({ intent, contentId, descriptionKey });
            if (typeof html !== "string") throw new Error("Runic Entry description loader returned invalid content.");
            this.#descriptionCache.set(descriptionKey, html);
            if (!this.#root.contains(description)) return null;
            descriptionContent.innerHTML = html;
            this.#setDescriptionExpanded(element, description, true);
            return true;
        } catch (error) {
            this.#onDescriptionError?.(error, { intent, contentId, descriptionKey });
            return null;
        } finally {
            this.#loadingDescriptions.delete(descriptionKey);
            element.removeAttribute("aria-busy");
        }
    }


    #setDescriptionExpanded(button, description, expanded) {
        const label = this.#descriptionLabel?.(expanded);
        button.setAttribute("aria-expanded", String(expanded));
        if (typeof label === "string" && label) {
            button.setAttribute("aria-label", label);
            button.setAttribute("title", label);
        }
        description.hidden = !expanded;
    }

    async #onClick(event) {
        const element = getActionElement(this.#root, event);
        if (!element || element.disabled) return;
        const intent = normalizeRunicEntryActionIntent({ dataset: element.dataset });
        if (!intent || !this.#acceptAction(intent, element)) return;
        const registration = this.#registry.resolve(intent);
        if (!registration || (registration.exclusive && this.#runningElements.has(element))) return;

        event.preventDefault();
        event.stopPropagation();
        if (registration.exclusive) {
            this.#runningElements.add(element);
            element.dataset.olegsQolBusy = "true";
        }
        const disabledBefore = element.disabled;
        if (registration.disableWhileRunning) element.disabled = true;
        try {
            await this.#registry.dispatch(intent, {
                ...this.#context,
                controller: this,
                root: this.#root,
                element,
                event,
            });
        } catch (error) {
            if (typeof this.#onActionError === "function") {
                this.#onActionError(error, { intent, element });
            } else {
                console.error("Runic Entry action failed.", { intent, error });
            }
        } finally {
            if (registration.exclusive) {
                this.#runningElements.delete(element);
                delete element.dataset.olegsQolBusy;
            }
            if (registration.disableWhileRunning && element.isConnected) {
                element.disabled = disabledBefore;
            }
        }
    }
}

export function mountRunicEntryController(options) {
    const existing = controllers.get(options?.root);
    if (existing) return existing;
    const controller = new RunicEntryController(options).mount();
    controllers.set(options.root, controller);
    return controller;
}
