const MODULE_ID = "olegs-qol";
const ENABLE_VFX_SETTING = "enableVfx";

function isVfxEnabled() {
    try {
        return game.settings.get(MODULE_ID, ENABLE_VFX_SETTING) !== false;
    } catch {
        return true;
    }
}

/** Finds an actor's rendered token on the scene currently viewed by this client. */
export function getRunesmithVfxToken(targetActor) {
    const scene = canvas?.scene ?? null;
    if (!targetActor?.uuid || !scene) return null;
    return (canvas?.tokens?.placeables ?? []).find((token) =>
        token?.document?.parent === scene && token?.actor?.uuid === targetActor.uuid
    ) ?? null;
}

/** Starts a one-shot Sequencer effect without affecting the completed game action. */
export function playRunesmithTokenVfx(targetActor, assetPath, targetToken = null, scale = 1) {
    if (!isVfxEnabled()) return;
    const token = targetToken === null
        ? getRunesmithVfxToken(targetActor)
        : targetToken?.document?.parent === canvas?.scene &&
          targetToken?.actor?.uuid === targetActor?.uuid
            ? targetToken
            : null;
    if (!token || typeof globalThis.Sequence !== "function") return;

    try {
        const effect = new globalThis.Sequence()
            .effect()
            .file(`modules/${MODULE_ID}/${assetPath}`)
            .atLocation(token)
            .scaleToObject(1);
        if (scale !== 1) effect.scale(scale);
        const playback = effect.play();
        void Promise.resolve(playback).catch((error) => {
            console.warn("Oleg's QoL | Failed to play Runesmith VFX.", error);
        });
    } catch (error) {
        console.warn("Oleg's QoL | Failed to start Runesmith VFX.", error);
    }
}
