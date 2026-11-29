import { executeAuthorityAsGM } from "./authority/socketlib-authority.mjs";

const MODULE_ID = "olegs-qol";
const ENABLE_VFX_SETTING = "enableVfx";
const BLINK_CHARGE_VFX_PATH = `modules/${MODULE_ID}/assets/vfx/blink-charge/blink-charge.webm`;
const BLINK_CHARGE_END_VFX_PATH = `modules/${MODULE_ID}/assets/vfx/blink-charge/bc-end.webm`;
const BLINK_CHARGE_APPEARANCE_TIME_MS = 1500;
const BLINK_CHARGE_AUTHORITY_LEAD_TIME_MS = 1000;

export const BLINK_CHARGE_SLUG = "blink-charge";
export const BLINK_CHARGE_EFFECT_UUID = "Compendium.pf2e.spell-effects.Item.lUL4nvIVYqFOwxAZ";

let activeSelection = null;
let blinkChargeVfxDurationPromise = null;
let blinkChargeEndVfxDurationPromise = null;

export function isBlinkChargeSpell(item) {
    return item?.type === "spell" && item?.slug === BLINK_CHARGE_SLUG;
}

export function getBlinkChargeCastRank(message, spell = message?.item) {
    const rank = Number(
        message?.flags?.pf2e?.origin?.castRank ??
        message?.flags?.pf2e?.casting?.rank ??
        message?.flags?.pf2e?.casting?.heightenedLevel ??
        spell?.rank ??
        spell?.system?.location?.heightenedLevel ??
        spell?.system?.level?.value
    );
    return Number.isInteger(rank) && rank >= 5 && rank <= 10 ? rank : null;
}

export function getBlinkChargeRange(rank) {
    if (rank >= 9 && rank <= 10) return 180;
    if (rank >= 7 && rank <= 8) return 120;
    if (rank >= 5 && rank <= 6) return 60;
    return null;
}

function getTokenRect(token, position = token?.document) {
    const gridSize = canvas?.grid?.size;
    const x = Number(position?.x);
    const y = Number(position?.y);
    const width = Number(position?.width ?? token?.document?.width) * gridSize;
    const height = Number(position?.height ?? token?.document?.height) * gridSize;
    return [x, y, width, height].every(Number.isFinite) && width > 0 && height > 0
        ? { x, y, width, height, right: x + width, bottom: y + height }
        : null;
}

function getTokenCenter(token, position = token?.document) {
    const rect = getTokenRect(token, position);
    return rect ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } : null;
}

function isVfxEnabled() {
    try {
        return game.settings.get(MODULE_ID, ENABLE_VFX_SETTING) !== false;
    } catch {
        return false;
    }
}

function loadVfxDuration(path) {
    return new Promise((resolve) => {
        const video = document.createElement("video");
        const timeout = setTimeout(() => finish(null), 5000);
        const finish = (duration) => {
            clearTimeout(timeout);
            video.removeEventListener("loadedmetadata", onLoadedMetadata);
            video.removeEventListener("error", onError);
            video.removeAttribute("src");
            video.load();
            resolve(duration);
        };
        const onLoadedMetadata = () => {
            const duration = Number(video.duration) * 1000;
            finish(Number.isFinite(duration) && duration > 0 ? duration : null);
        };
        const onError = () => finish(null);
        video.preload = "metadata";
        video.addEventListener("loadedmetadata", onLoadedMetadata, { once: true });
        video.addEventListener("error", onError, { once: true });
        video.src = path;
        video.load();
    });
}

function getBlinkChargeVfxDuration() {
    blinkChargeVfxDurationPromise ??= loadVfxDuration(BLINK_CHARGE_VFX_PATH);
    return blinkChargeVfxDurationPromise;
}

function getBlinkChargeEndVfxDuration() {
    blinkChargeEndVfxDurationPromise ??= loadVfxDuration(BLINK_CHARGE_END_VFX_PATH);
    return blinkChargeEndVfxDurationPromise;
}

/** Plays the travel effect from fixed points, leaving direct token teleport authority unchanged. */
async function playBlinkChargeTravelVfx(sourceToken, destination, teleport) {
    if (!isVfxEnabled() || typeof globalThis.Sequence !== "function") return null;
    const start = getTokenCenter(sourceToken);
    const endRect = getTokenRect(sourceToken, { ...sourceToken.document, ...destination });
    const end = endRect ? { x: endRect.x + endRect.width / 2, y: endRect.y + endRect.height / 2 } : null;
    const gridCellSize = Number(canvas.grid?.size);
    const endVfxDurationPromise = getBlinkChargeEndVfxDuration();
    const duration = await getBlinkChargeVfxDuration();
    if (!start || !end || !Number.isFinite(duration) || !Number.isFinite(gridCellSize) || gridCellSize <= 0) return null;
    const appearanceTime = BLINK_CHARGE_APPEARANCE_TIME_MS;
    // SocketLib's existing authority route applies the direct document update about one
    // second after dispatch; keep the visible arrival at the requested effect timestamp.
    const teleportDispatchTime = Math.max(0, appearanceTime - BLINK_CHARGE_AUTHORITY_LEAD_TIME_MS);
    const originalAlpha = Number(sourceToken.document.alpha);
    const restoreAlpha = Number.isFinite(originalAlpha) ? originalAlpha : 1;
    const state = { restoreAlpha, teleportPromise: null, teleportResult: null };
    const teleportAtAppearanceTime = () => {
        if (state.teleportPromise) return state.teleportPromise;
        state.teleportPromise = Promise.resolve()
            .then(() => teleport(restoreAlpha))
            .then((result) => {
                state.teleportResult = result;
                return result;
            });
        return state.teleportPromise;
    };
    let effectHookId = null;
    let appearanceTimer = null;
    let endVfxTimer = null;
    const clearTiming = () => {
        if (effectHookId !== null) Hooks.off("createSequencerEffect", effectHookId);
        if (appearanceTimer !== null) clearTimeout(appearanceTimer);
        if (endVfxTimer !== null) clearTimeout(endVfxTimer);
        effectHookId = null;
        appearanceTimer = null;
        endVfxTimer = null;
    };
    const scheduleTeleport = () => {
        if (appearanceTimer !== null || state.teleportPromise) return;
        appearanceTimer = setTimeout(() => {
            appearanceTimer = null;
            void teleportAtAppearanceTime();
        }, teleportDispatchTime);
    };
    const playEndVfx = async (playedDuration) => {
        try {
            await new globalThis.Sequence()
                .effect()
                .file(BLINK_CHARGE_END_VFX_PATH)
                .atLocation(end, { cacheLocation: true })
                .size({ width: gridCellSize * 2.16, height: gridCellSize * 2.16 }, { gridUnits: false })
                .duration(playedDuration)
                .waitUntilFinished()
                .play();
        } catch (error) {
            console.warn("Oleg's QoL | Blink Charge arrival VFX failed; continuing with teleport.", error);
        }
    };
    const scheduleEndVfx = () => {
        void endVfxDurationPromise.then((endVfxDuration) => {
            if (!Number.isFinite(endVfxDuration) || endVfxTimer !== null) return;
            const playedDuration = Math.min(endVfxDuration, appearanceTime);
            const startTime = Math.max(0, appearanceTime - playedDuration);
            if (startTime === 0) {
                void playEndVfx(playedDuration);
                return;
            }
            endVfxTimer = setTimeout(() => {
                endVfxTimer = null;
                void playEndVfx(playedDuration);
            }, startTime);
        }).catch((error) => console.warn("Oleg's QoL | Blink Charge arrival VFX metadata failed.", error));
    };
    try {
        await new globalThis.Sequence()
            .animation(sourceToken)
            .opacity(0)
            .play();
        effectHookId = Hooks.on("createSequencerEffect", (effect) => {
            if ((effect?.data?.file ?? effect?.file) !== BLINK_CHARGE_VFX_PATH) return;
            Hooks.off("createSequencerEffect", effectHookId);
            effectHookId = null;
            scheduleTeleport();
            scheduleEndVfx();
        });
        await new globalThis.Sequence()
            .effect()
            .file(BLINK_CHARGE_VFX_PATH)
            .atLocation(start, { cacheLocation: true })
            .stretchTo(end, { cacheLocation: true })
            .duration(duration)
            .waitUntilFinished()
            .play();
        if (appearanceTimer !== null) {
            clearTimeout(appearanceTimer);
            appearanceTimer = null;
        }
        await (state.teleportPromise ?? teleportAtAppearanceTime());
    } catch (error) {
        console.warn("Oleg's QoL | Blink Charge VFX failed; continuing with teleport.", error);
        await teleportAtAppearanceTime();
    } finally {
        clearTiming();
    }
    return state;
}

async function restoreBlinkChargeTokenVisibility(sourceToken, restoreAlpha) {
    if (!Number.isFinite(restoreAlpha)) return;
    try {
        if (typeof globalThis.Sequence !== "function") throw new Error("Sequencer is unavailable.");
        await new globalThis.Sequence()
            .animation(sourceToken)
            .opacity(restoreAlpha)
            .play();
    } catch (error) {
        console.warn("Oleg's QoL | Failed to restore Blink Charge token opacity.", error);
        sourceToken.alpha = restoreAlpha;
    }
}

function rectanglesOverlap(left, right) {
    return left.x < right.right && left.right > right.x &&
        left.y < right.bottom && left.bottom > right.y;
}

function rectanglesTouch(left, right) {
    const epsilon = 0.001;
    const horizontalGap = Math.max(left.x - right.right, right.x - left.right, 0);
    const verticalGap = Math.max(left.y - right.bottom, right.y - left.bottom, 0);
    return horizontalGap <= epsilon && verticalGap <= epsilon;
}

function isAfterimageToken(token) {
    return Boolean(token?.document?.flags?.["olegs-qol"]?.afterimage?.id);
}

function hasCreatureOccupying(destination, sourceToken) {
    return canvas.tokens.placeables.some((token) => {
        if (token === sourceToken || isAfterimageToken(token) || token?.actor?.isOfType?.("creature") === false) return false;
        const occupied = getTokenRect(token);
        return occupied && rectanglesOverlap(destination, occupied);
    });
}

function segmentIntersectsRect(start, end, rect) {
    const contains = (point) => point.x > rect.x && point.x < rect.right && point.y > rect.y && point.y < rect.bottom;
    if (contains(start) || contains(end)) return true;
    const orientation = (first, second, third) =>
        Math.sign((second.y - first.y) * (third.x - second.x) - (second.x - first.x) * (third.y - second.y));
    const intersects = (first, second, third, fourth) => {
        const one = orientation(first, second, third);
        const two = orientation(first, second, fourth);
        const three = orientation(third, fourth, first);
        const four = orientation(third, fourth, second);
        return one !== two && three !== four;
    };
    const corners = [
        { x: rect.x, y: rect.y }, { x: rect.right, y: rect.y },
        { x: rect.right, y: rect.bottom }, { x: rect.x, y: rect.bottom },
    ];
    return corners.some((corner, index) => intersects(start, end, corner, corners[(index + 1) % corners.length]));
}

function destinationIntersectsMovementWall(destination) {
    return canvas.walls.placeables.some((wall) => {
        const document = wall?.document;
        const coordinates = document?.c;
        if (document?.move === CONST.WALL_SENSE_TYPES.NONE || !Array.isArray(coordinates) || coordinates.length !== 4) return false;
        return segmentIntersectsRect(
            { x: Number(coordinates[0]), y: Number(coordinates[1]) },
            { x: Number(coordinates[2]), y: Number(coordinates[3]) },
            destination
        );
    });
}

function hasMovementLineOfEffect(sourceToken, destination) {
    const center = {
        x: destination.x + destination.width / 2,
        y: destination.y + destination.height / 2,
        elevation: sourceToken.document.elevation,
    };
    return !sourceToken.checkCollision(center, { type: "move", mode: "any" });
}

function casterCanSeeTarget(sourceToken, targetToken) {
    const center = targetToken?.center;
    if (!center || targetToken.isVisible === false) return false;
    const lineOfSight = sourceToken?.vision?.los;
    if (lineOfSight) return lineOfSight.contains(center.x, center.y);

    // A GM client has no vision source for a token it does not control.
    const document = sourceToken?.document;
    const level = document?.parent?.levels?.get(document.level);
    if (!game.user?.isGM || !sourceToken?.hasSight || !level || document.level !== targetToken.document.level ||
        targetToken.document.hidden || document.hasStatusEffect(CONFIG.specialStatusEffects.BLIND)) return false;
    const origin = document.getVisionOrigin();
    const polygon = CONFIG.Canvas.polygonBackends.sight.create(origin, {
        type: "sight",
        level,
        angle: document.sight.angle,
        rotation: document.rotation,
        externalRadius: sourceToken.externalRadius,
        useThreshold: true,
        surfaceExposure: { threshold: document.parent.grid.distance },
    });
    return polygon.contains(center.x, center.y);
}

export function validateBlinkChargeTarget({ sourceToken, targetToken, range }) {
    if (!sourceToken?.actor || !targetToken?.actor || !Number.isFinite(range) || range <= 0) {
        return { ok: false, code: "invalid-context" };
    }
    const distance = Number(sourceToken.distanceTo?.(targetToken));
    if (!Number.isFinite(distance) || distance > range) return { ok: false, code: "target-out-of-range" };
    if (!casterCanSeeTarget(sourceToken, targetToken)) return { ok: false, code: "target-not-visible" };
    if (!hasMovementLineOfEffect(sourceToken, getTokenRect(targetToken))) return { ok: false, code: "target-no-line-of-effect" };
    return { ok: true, distance };
}

export function validateBlinkChargeDestination({ sourceToken, targetToken, position }) {
    const destination = getTokenRect(sourceToken, { ...sourceToken.document, ...position });
    const target = getTokenRect(targetToken);
    if (!destination || !target) return { ok: false, code: "invalid-destination" };
    if (!rectanglesTouch(destination, target) || rectanglesOverlap(destination, target)) {
        return { ok: false, code: "not-adjacent" };
    }
    if (hasCreatureOccupying(destination, sourceToken)) return { ok: false, code: "occupied" };
    if (destinationIntersectsMovementWall(destination)) return { ok: false, code: "inside-wall" };
    if (!hasMovementLineOfEffect(sourceToken, destination)) return { ok: false, code: "no-line-of-effect" };
    return { ok: true, destination };
}

function getCanvasPosition(event) {
    const view = canvas?.app?.view;
    if (!(view instanceof HTMLCanvasElement)) return null;
    const bounds = view.getBoundingClientRect();
    const point = new PIXI.Point(event.clientX - bounds.left, event.clientY - bounds.top);
    return canvas.stage.toLocal(point);
}

function createHint(text) {
    const view = canvas?.app?.view;
    const parent = view?.parentElement;
    if (!parent) return null;
    const hint = document.createElement("div");
    hint.className = "olegs-qol-blink-charge-hint";
    hint.textContent = text;
    Object.assign(hint.style, {
        position: "absolute", top: "12px", left: "50%", transform: "translateX(-50%)",
        zIndex: "100", padding: "6px 10px", color: "#fff", background: "rgba(0, 0, 0, 0.72)",
        border: "1px solid rgba(255, 255, 255, 0.35)", borderRadius: "4px", pointerEvents: "none",
    });
    parent.append(hint);
    return hint;
}

function drawIndicator(graphics, destination, valid) {
    graphics.clear();
    if (!destination) return;
    const color = valid ? 0x31c75a : 0xd94747;
    graphics.lineStyle(3, color, 0.95).beginFill(color, 0.2)
        .drawRect(destination.x, destination.y, destination.width, destination.height).endFill();
}

async function restoreSheet(state) {
    if (!state?.minimizedByFlow || state.sheet?.rendered === false || typeof state.sheet.maximize !== "function") return;
    try {
        await state.sheet.maximize();
    } catch (error) {
        console.warn("Oleg's QoL | Failed to restore Blink Charge character sheet.", error);
    }
}

export async function startBlinkChargeSelection({ message, spell, sourceToken, targetToken, localize }) {
    const rank = getBlinkChargeCastRank(message, spell);
    const range = getBlinkChargeRange(rank);
    if (!rank || !range || !sourceToken || !targetToken) return false;
    const targetValidation = validateBlinkChargeTarget({ sourceToken, targetToken, range });
    if (!targetValidation.ok) {
        ui.notifications.warn(localize(`blinkCharge.${targetValidation.code}`));
        return false;
    }
    await activeSelection?.cancel?.();
    const sheet = sourceToken.actor.sheet ?? null;
    const sheetState = {
        sheet,
        minimizedByFlow: false,
    };
    if (sheet?.rendered && !Boolean(sheet.minimized ?? sheet._minimized) && typeof sheet.minimize === "function") {
        await sheet.minimize();
        sheetState.minimizedByFlow = true;
    }

    const graphics = new PIXI.Graphics();
    canvas.tokens.addChild(graphics);
    const hint = createHint(localize("blinkCharge.selectionHint", { range }));
    let closed = false;
    let confirming = false;
    let lastPosition = null;
    let lastValidation = null;
    const cleanup = async () => {
        if (closed) return;
        closed = true;
        canvas.app.view.removeEventListener("mousemove", onMove, true);
        canvas.app.view.removeEventListener("click", onClick, true);
        window.removeEventListener("keydown", onKeyDown, true);
        hint?.remove();
        graphics.destroy({ children: true });
        if (activeSelection?.cancel === cancel) activeSelection = null;
        await restoreSheet(sheetState);
    };
    const cancel = async () => cleanup();
    const updatePosition = (event) => {
        const point = getCanvasPosition(event);
        if (!point) return;
        const hoveredCell = canvas.grid.getTopLeftPoint?.(point);
        if (!hoveredCell) return;
        lastPosition = { x: hoveredCell.x, y: hoveredCell.y };
        lastValidation = validateBlinkChargeDestination({ sourceToken, targetToken, position: lastPosition });
        drawIndicator(graphics, lastValidation.destination ?? getTokenRect(sourceToken, { ...sourceToken.document, ...lastPosition }), lastValidation.ok);
    };
    const onMove = (event) => updatePosition(event);
    const onKeyDown = (event) => { if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); cancel(); } };
    const onClick = async (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        updatePosition(event);
        if (!lastValidation?.ok || !lastPosition || closed || confirming) return;
        confirming = true;
        const destination = { x: lastPosition.x, y: lastPosition.y };
        let vfxState = null;
        try {
            try {
                await cleanup();
            } catch (error) {
                console.warn("Oleg's QoL | Failed to restore Blink Charge sheet after destination confirmation.", error);
            }
            const teleport = (vfxRestoreAlpha) => executeAuthorityAsGM("teleportBlinkCharge", {
                sourceActorUuid: sourceToken.actor.uuid,
                sourceTokenUuid: sourceToken.document.uuid,
                targetTokenUuid: targetToken.document.uuid,
                sceneUuid: canvas.scene.uuid,
                castMessageId: message.id,
                spellUuid: spell.uuid,
                rank,
                destination,
                vfxRestoreAlpha,
            }, { notify: false });
            vfxState = await playBlinkChargeTravelVfx(sourceToken, destination, teleport);
            const result = vfxState?.teleportResult ?? await teleport();
            if (!result?.ok) ui.notifications.warn(localize("blinkCharge.destinationRejected"));
        } finally {
            await restoreBlinkChargeTokenVisibility(sourceToken, vfxState?.restoreAlpha);
            await cleanup();
        }
    };
    canvas.app.view.addEventListener("mousemove", onMove, true);
    canvas.app.view.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKeyDown, true);
    activeSelection = { cancel };
    return true;
}
