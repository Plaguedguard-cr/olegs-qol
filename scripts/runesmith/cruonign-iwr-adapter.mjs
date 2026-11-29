/** PF2e compatibility adapter for a complete void DamageInstance. */
export const CRUONIGN_IWR_PF2E_VERSIONS = new Set(["8.4.0", "8.4.1", "8.7.2"]);

function amount(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(Math.trunc(number), 0) : 0;
}

function supported() {
    return game.system?.id === "pf2e" && CRUONIGN_IWR_PF2E_VERSIONS.has(game.system?.version);
}

function test(entry, options) {
    return Boolean(entry?.test?.(options));
}

function highest(entries, predicate, value = (entry) => entry.value) {
    return (entries ?? []).filter(predicate).reduce((best, entry) =>
        !best || Number(value(entry)) > Number(value(best)) ? entry : best, null);
}

function componentTotal(instance, component) {
    return amount(instance?.componentTotal?.(component));
}

function isCriticalSuccess(value) {
    return value === 3 || value === "criticalSuccess";
}

function damageDefinition(type) {
    return [`damage:type:${type}`];
}

function isImmunityRedirected(immunity, immunities, redirects) {
    return (redirects ?? []).some((redirect) => {
        if (redirect?.from !== immunity?.type || redirect?.to === immunity?.type) return false;
        return !immunities.some((candidate) => test(candidate, damageDefinition(redirect.to)));
    });
}

function hasResistanceException(resistance, immunities) {
    return immunities.some((immunity) => immunity?.type === resistance?.type &&
        (immunity.exceptions ?? []).every((exception) => (resistance.exceptions ?? []).includes(exception)));
}

function ignoredResistance(resistance, options, ignored) {
    return (ignored ?? []).some((entry) => entry?.type === resistance?.type ||
        (typeof entry?.type === "string" && options.has(`damage:type:${entry.type}`)));
}

function redirectedResistance({ immunities, resistances, highestEntry, redirects }) {
    if (!highestEntry) return null;
    return (redirects ?? []).reduce((best, redirect) => {
        if (redirect?.from !== highestEntry.resistance?.type || redirect?.to === redirect?.from ||
            immunities.some((immunity) => test(immunity, damageDefinition(redirect.to)))) return best;
        const candidate = resistances.find((entry) => !entry.ignored && test(entry.resistance, damageDefinition(redirect.to))) ?? null;
        if (!candidate || candidate.value >= Math.min(highestEntry.value, best?.value ?? Infinity)) return best;
        return { ...candidate, redirect };
    }, null);
}

/**
 * Mirrors the typed non-persistent section of PF2e applyIWR for the
 * real, already-merged void instance of one qualifying Strike. Shield Block,
 * actor Hardness, HP updates, persistent damage, and healing are intentionally
 * outside this compatibility seam.
 */
export function getCruonignPostIwrVoidDamage({ actor, instance, rollOptions = [], bypass = null, degreeOfSuccess = null } = {}) {
    if (!supported() || actor?.documentName !== "Actor" || instance?.type !== "void" || instance?.persistent) return null;
    if (actor.isAffectedBy?.("void") !== true) return 0;
    const options = new Set([...(instance.formalDescription ?? []), ...(rollOptions ?? [])]);
    const attributes = actor.attributes ?? {};
    const immunities = attributes.immunities ?? [];
    const weaknesses = attributes.weaknesses ?? [];
    const resistances = attributes.resistances ?? [];
    const critical = isCriticalSuccess(degreeOfSuccess);
    let total = amount(instance.total ?? instance._total ?? instance.head?.total);
    const matchingImmunities = immunities.filter((entry) => entry?.type !== "critical-hits" && test(entry, options));
    const immunity = matchingImmunities.find((entry) => !isImmunityRedirected(entry, immunities, bypass?.immunity?.redirect));
    if (immunity) return 0;
    const criticalImmunity = critical ? immunities.find((entry) => entry?.type === "critical-hits" && test(entry, options)) : null;
    const critImmuneTotal = amount(instance.critImmuneTotal);
    const critAdjusted = Boolean(criticalImmunity && critImmuneTotal < total);
    if (critAdjusted) total = critImmuneTotal;
    const precision = critAdjusted ? Math.floor(componentTotal(instance, "precision") / 2) : componentTotal(instance, "precision");
    const precisionImmunity = immunities.find((entry) => entry?.type === "precision" &&
        precision > 0 && test(entry, new Set([...options, "damage:component:precision"])));
    if (precisionImmunity) total = Math.max(total - Math.min(precision, total), 0);
    if (total === 0) return 0;
    // PF2e applies these weaknesses once to the whole damage roll.
    const weakness = highest(weaknesses, (entry) => !entry.applyOnce && test(entry, options));
    if (weakness) total += amount(weakness.value);
    const ignored = bypass?.resistance?.ignore ?? [];
    const working = resistances.map((entry) => ({
        resistance: entry,
        applicable: test(entry, options) && !hasResistanceException(entry, matchingImmunities),
        value: amount(entry.getDoubledValue?.(options) ?? entry.value),
        ignored: ignoredResistance(entry, options, ignored),
    })).filter((entry) => entry.applicable);
    const criticalResistance = resistances.find((entry) => entry?.type === "critical-hits");
    if (critical && criticalResistance) {
        const value = Math.min(amount(criticalResistance.getDoubledValue?.(options) ?? criticalResistance.value),
            Math.max(amount(instance.total) - critImmuneTotal, 0));
        if (value) working.push({ resistance: criticalResistance, value, ignored: ignoredResistance(criticalResistance, options, ignored) });
    }
    if (precision > 0 && !precisionImmunity) {
        const precisionResistance = resistances.find((entry) => entry?.type === "precision" &&
            test(entry, new Set([...options, "damage:component:precision"])));
        if (precisionResistance) working.push({
            resistance: precisionResistance,
            value: Math.min(amount(precisionResistance.getDoubledValue?.(options) ?? precisionResistance.value), precision),
            ignored: ignoredResistance(precisionResistance, options, ignored),
        });
    }
    const resistance = highest(working, (entry) => !entry.ignored, (entry) => entry.value);
    const redirected = redirectedResistance({ immunities, resistances: working, highestEntry: resistance, redirects: bypass?.resistance?.redirect });
    const applied = redirected ?? resistance;
    if (applied) total -= Math.min(total, applied.value);
    return Math.max(total, 0);
}

export function isCruonignIwrAdapterSupported() {
    return supported();
}
