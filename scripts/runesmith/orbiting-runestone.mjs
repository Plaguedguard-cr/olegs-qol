import { runeRegistry } from "./rune-registry.mjs";
import { escapeHtml, getApplicationElement } from "../ui/presentation-utils.mjs";
import { executeAuthorityAsGM } from "../authority/socketlib-authority.mjs";
import { getKnownRunesmithContentIds, getRunesmithCharacterLevel } from "./repertoire-app.mjs";
import { getCompositeRuneName, getRunesmithApplicationIcon, validAttachedDiacritic } from "./diacritic-compatibility.mjs";
import { getRunesmithDiacriticRecord } from "./by-your-name.mjs";

const MODULE_ID = "olegs-qol";
const I18N_PREFIX = "OLEGSQOL.Runesmith";
const RUNESMITH_CLASS_SLUG = "runesmith";

export const ORBITING_RUNESTONE_FEAT_SLUG = "orbiting-runestone";
export const ORBITING_RUNESTONE_APPLICATION_STATE = "orbitingRunestone";
export const ORBITING_RUNESTONE_MAXIMUM_HP = 10;
export const ORBITING_RUNESTONE_CONTENT_IDS = new Set([
    "runesmith.rune.atryl", "runesmith.rune.camonica", "runesmith.rune.esvadir",
    "runesmith.rune.lyskel", "runesmith.rune.ranshu", "runesmith.rune.thullax",
    "runesmith.rune.cruonign", "runesmith.rune.oraloq", "runesmith.rune.ochygholl",
]);

function localize(key, replacements = {}) {
    return game.i18n.format(`${I18N_PREFIX}.${key}`, replacements);
}

function isRunesmith(actor) {
    const primary = actor?.type === "character" ? actor.class : null;
    return primary?.type === "class" && primary.actor === actor && primary.slug === RUNESMITH_CLASS_SLUG;
}

function readApplications(actor) {
    const applications = actor?.flags?.[MODULE_ID]?.runesmith?.applications?.[ORBITING_RUNESTONE_APPLICATION_STATE];
    return Array.isArray(applications) ? applications : [];
}

export function hasOrbitingRunestone(actor) {
    return Boolean(actor?.itemTypes?.feat?.some((feat) => feat?.type === "feat" &&
        (feat.slug ?? feat.system?.slug) === ORBITING_RUNESTONE_FEAT_SLUG));
}

export function isOrbitingRunestoneApplication(application) {
    return Boolean(application && typeof application === "object" &&
        typeof application.applicationId === "string" && application.applicationId &&
        typeof application.contentId === "string" && ORBITING_RUNESTONE_CONTENT_IDS.has(application.contentId) &&
        typeof application.sourceActorUuid === "string" && application.sourceActorUuid &&
        Number.isInteger(application.sequence) && Number.isInteger(application.hitPoints) &&
        application.hitPoints >= 0 && application.hitPoints <= ORBITING_RUNESTONE_MAXIMUM_HP &&
        application.state === "active");
}

export function getOrbitingRunestoneApplications(actor) {
    return readApplications(actor).filter(isOrbitingRunestoneApplication);
}

export function getOrbitingRunestoneApplication(actor, applicationId = null) {
    return getOrbitingRunestoneApplications(actor).find((application) =>
        applicationId === null || application.applicationId === applicationId
    ) ?? null;
}

function getDiacriticRecord(contentId) {
    return runeRegistry.get(contentId) ?? getRunesmithDiacriticRecord(contentId);
}

function getDialog() {
    return globalThis.Dialog ?? foundry?.applications?.api?.DialogV2 ?? null;
}

function choose(title, content, confirmLabel, read) {
    const Dialog = getDialog();
    if (!Dialog || Dialog === foundry?.applications?.api?.DialogV2) return Promise.resolve(null);
    return new Promise((resolve) => {
        let completed = false;
        const finish = (value) => { if (!completed) { completed = true; resolve(value); } };
        new Dialog({
            title,
            content,
            buttons: {
                confirm: { label: confirmLabel, callback: (html) => finish(read(getApplicationElement(html))) },
                cancel: { label: game.i18n.localize("OLEGSQOL.common.cancel"), callback: () => finish(null) },
            },
            default: "confirm",
            close: () => finish(null),
        }).render(true);
    });
}

/** The feat picker deliberately resolves its candidates from the ordinary known
 * repertoire and a closed invocation whitelist. It never writes repertoire state. */
export async function openOrbitingRunestoneSelector({ actor, onChanged } = {}) {
    if (!isRunesmith(actor) || !(game.user?.isGM || actor?.isOwner) || !hasOrbitingRunestone(actor)) return false;
    await runeRegistry.initialize();
    const level = getRunesmithCharacterLevel(actor) ?? 0;
    const known = getKnownRunesmithContentIds(actor);
    const candidates = runeRegistry.getAll().filter((record) => record.kind === "rune" &&
        ORBITING_RUNESTONE_CONTENT_IDS.has(record.contentId) && known.has(record.contentId) && record.level <= level);
    if (!candidates.length) {
        ui.notifications.warn(localize("orbitingRunestone.noCandidates"));
        return false;
    }
    const rows = candidates.map((record) => `<label class="olegs-qol-etch__choice"><input type="radio" name="orbiting-runestone" value="${escapeHtml(record.contentId)}"><img src="${escapeHtml(record.img)}" alt=""><span><strong>${escapeHtml(record.name.split(",", 1)[0])}</strong></span></label>`).join("");
    const contentId = await choose(localize("orbitingRunestone.title"), `<div class="olegs-qol-etch"><h3>${escapeHtml(localize("orbitingRunestone.chooseRune"))}</h3><div class="olegs-qol-etch__choices">${rows}</div></div>`, localize("orbitingRunestone.create"), (root) => root.querySelector('input[name="orbiting-runestone"]:checked')?.value ?? null);
    if (!contentId) return false;
    const result = await executeAuthorityAsGM("createOrbitingRunestone", {
        sourceActorUuid: actor.uuid,
        contentId,
    }, { notify: false });
    if (!result?.ok) {
        ui.notifications.error(localize("orbitingRunestone.createFailed"));
        return false;
    }
    await onChanged?.(actor);
    return true;
}

export async function getOrbitingRunestoneEntries(actor) {
    await runeRegistry.initialize();
    return getOrbitingRunestoneApplications(actor).slice().sort((left, right) => left.sequence - right.sequence).map((application) => {
        const record = runeRegistry.get(application.contentId) ?? null;
        const attached = validAttachedDiacritic(application.diacritic)
            ? getDiacriticRecord(application.diacritic.contentId)
            : null;
        const name = attached ? getCompositeRuneName(record, attached) : record?.name;
        return {
            ...application,
            record,
            baseRune: record,
            baseApplicationId: application.applicationId,
            diacritic: attached ? {
                ...application.diacritic,
                record: attached,
                sendCardAria: localize("sendRuneToChatName", { name: attached.name }),
            } : null,
            img: getRunesmithApplicationIcon(record, application.diacritic),
            name: name ?? localize("missingRuneData"),
            compositeName: name ?? localize("missingRuneData"),
            hpText: `${application.hitPoints} / ${ORBITING_RUNESTONE_MAXIMUM_HP}`,
            target: localize("orbitingRunestone.title"),
            bearer: localize("orbitingRunestone.title"),
            canAttachDiacritic: Boolean(record && !validAttachedDiacritic(application.diacritic)),
            canReplaceDiacritic: Boolean(attached),
            sendCardAria: attached
                ? localize("sendCompositeRuneToChat", { name: name ?? localize("missingRuneData") })
                : localize("sendRuneToChatName", { name: record?.name ?? localize("missingRuneData") }),
            descriptionId: `olegs-qol-orbiting-runestone-description-${application.applicationId}`,
        };
    });
}
