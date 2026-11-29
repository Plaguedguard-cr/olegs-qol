const WORKBENCH_MODULE_ID = "xdy-pf2e-workbench";
const WORKBENCH_READY_HOOK = "xdy-pf2e-workbench.moduleReady";
const WORKBENCH_AUTO_DAMAGE_FLAG = "noAutoDamageRoll";

let initialized = false;
let preCreateHookId = null;

function isWorkbenchActive() {
    return game.modules?.get(WORKBENCH_MODULE_ID)?.active === true;
}

function hasWorkbenchCapability() {
    return isWorkbenchActive() && typeof game.PF2eWorkbench?.autoRollDamage === "function";
}

function isNativeStrikeAttackMessage(message) {
    const context = message?.flags?.pf2e?.context;
    return context?.type === "attack-roll" && context?.action === "strike";
}

function setWorkbenchAutoDamageSuppressed(message) {
    message?.updateSource?.({
        [`flags.${WORKBENCH_MODULE_ID}.${WORKBENCH_AUTO_DAMAGE_FLAG}`]: true,
    });
}

/**
 * Enables only Workbench's documented per-message auto-damage opt-out. The
 * caller owns every mechanical predicate, so this module never becomes a
 * second implementation of Hush or any Runesmith lifecycle.
 */
export function initializeWorkbenchCompatibility({ shouldSuppressAutoDamage } = {}) {
    if (initialized || !isWorkbenchActive() || typeof shouldSuppressAutoDamage !== "function") return;
    initialized = true;

    const activate = () => {
        if (preCreateHookId !== null || !hasWorkbenchCapability()) return;
        preCreateHookId = Hooks.on("preCreateChatMessage", (message, _data, _options, userId) => {
            if (!hasWorkbenchCapability() || !isNativeStrikeAttackMessage(message)) return;
            if (shouldSuppressAutoDamage(message, userId) !== true) return;
            setWorkbenchAutoDamageSuppressed(message);
        });
    };

    // Workbench calls this after publishing game.PF2eWorkbench. When Oleg's
    // ready hook runs later, the immediate path activates instead.
    activate();
    if (preCreateHookId === null) Hooks.once(WORKBENCH_READY_HOOK, activate);
}
