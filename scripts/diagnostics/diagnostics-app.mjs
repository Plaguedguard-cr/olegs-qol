import { getApplicationElement } from "../ui/presentation-utils.mjs";
import { buildDiagnosticReport, scanDiagnostics } from "./diagnostics-registry.mjs";

const MODULE_ID = "olegs-qol";
const TEMPLATE = `modules/${MODULE_ID}/templates/diagnostics.hbs`;
let application = null;
const localize = (key, data = {}) => game.i18n.format(`OLEGSQOL.diagnostics.${key}`, data);

async function copyText(text) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.cssText = "position:fixed;opacity:0";
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    if (!copied) throw new Error("clipboard-unavailable");
}

class DiagnosticsApplication extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2) {
    static DEFAULT_OPTIONS = { classes: ["olegs-qol-diagnostics"], position: { width: 660, height: "auto" }, window: { resizable: true } };
    static PARTS = { main: { template: TEMPLATE } };

    constructor() {
        super({ id: `${MODULE_ID}-diagnostics`, window: { title: localize("title"), resizable: true } });
        this.result = null;
        this.scanning = false;
    }

    async _prepareContext() {
        if (!this.result && !this.scanning) await this.#scan();
        const issues = this.result?.issues ?? [];
        const groups = new Map();
        for (const entry of issues) groups.set(entry.feature, [...(groups.get(entry.feature) ?? []), entry]);
        return {
            scanning: this.scanning, environment: this.result?.environment ?? {},
            groups: [...groups.entries()].map(([feature, entries]) => ({ feature, entries })), hasIssues: issues.length > 0,
            i18n: { module: localize("environment.module"), foundry: localize("environment.foundry"), pf2e: localize("environment.pf2e"), socketLib: localize("environment.socketLib"), sequencer: localize("environment.sequencer"), activeGm: localize("environment.activeGm"), ok: localize("ok"), warning: localize("warning"), active: localize("active"), missing: localize("missing"), yes: localize("yes"), no: localize("no"), scanAgain: localize("scanAgain"), copyReport: localize("copyReport"), noIssues: localize("noIssues"), scanning: localize("scanning") },
        };
    }

    _onRender(context, options) {
        super._onRender(context, options);
        const root = getApplicationElement(this);
        root?.querySelector("[data-diagnostics-scan]")?.addEventListener("click", () => void this.#scanAndRender());
        root?.querySelector("[data-diagnostics-copy]")?.addEventListener("click", () => void this.#copy());
    }

    async #scan() { this.scanning = true; try { this.result = await scanDiagnostics(); } finally { this.scanning = false; } }
    async #scanAndRender() { if (this.scanning) return; await this.#scan(); this.render(false); }
    async #copy() {
        if (!this.result) return;
        try { await copyText(buildDiagnosticReport(this.result)); ui.notifications.info(localize("reportCopied")); }
        catch { ui.notifications.warn(localize("copyFailed")); }
    }
    async close(options = {}) { application = null; return super.close(options); }
}

export function openDiagnostics() {
    if (!application) application = new DiagnosticsApplication();
    application.render(true);
    return application;
}
