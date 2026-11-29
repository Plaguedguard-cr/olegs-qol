import { executeAuthorityAsGM } from "./authority/socketlib-authority.mjs";

export const WARP_PATH_RANGE = 30;
export const DART_BETWEEN_RANGE = 60;
const MODULE_ID = "olegs-qol";
const ENABLE_VFX_SETTING = "enableVfx";
const WARP_PATH_VFX_PATH = `modules/${MODULE_ID}/assets/vfx/warp-path.webm`;
const WARP_PATH_VFX_GRID_SCALE = 3;
const WARP_PATH_VFX_EXTRA_DURATION_MS = 1000;
const WARP_PATH_VFX_METADATA_TIMEOUT_MS = 1000;
const WARP_PATH_ARRIVAL_TOKEN_REVEAL_MS = 700;
const WARP_PATH_VFX_OVERLAP_MS = 700;

let activeSelection = null;
let warpPathVfxDurationPromise = null;

function getTokenRect(token, position = token?.document) {
    const gridSize = Number(canvas?.grid?.size);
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

function getRectCenter(rect) {
    return rect ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } : null;
}

function isVfxEnabled() {
    try {
        return game.settings.get(MODULE_ID, ENABLE_VFX_SETTING) !== false;
    } catch {
        return false;
    }
}

function getTokenVisualState(token) {
    const alpha = Number(token?.alpha ?? token?.document?.alpha);
    const meshAlpha = Number(token?.mesh?.alpha);
    return {
        alpha: Number.isFinite(alpha) ? alpha : 1,
        meshAlpha: Number.isFinite(meshAlpha) ? meshAlpha : null,
        visible: token?.visible !== false,
    };
}

function hideTokenVisual(token) {
    if (!token) return;
    token.alpha = 0;
    if (token.mesh) token.mesh.alpha = 0;
    token.visible = false;
}

function restoreTokenVisual(token, state) {
    if (!token || !state) return;
    if (Number.isFinite(state.alpha)) token.alpha = state.alpha;
    if (token.mesh && Number.isFinite(state.meshAlpha)) token.mesh.alpha = state.meshAlpha;
    token.visible = state.visible !== false;
}

function waitForTokenHideFrame() {
    if (typeof globalThis.requestAnimationFrame !== "function") return Promise.resolve();
    // The first frame paints the alpha change; departure starts on the next
    // one, so its first rendered frame can never precede the hidden Token.
    return new Promise((resolve) => {
        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            resolve();
        };
        // A backgrounded Foundry renderer can suspend animation frames. Do
        // not let that suspend Warp Path mechanics or strand alpha at zero.
        const timeout = setTimeout(finish, 50);
        globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(finish));
    });
}

function loadWarpPathVfxDuration() {
    return new Promise((resolve) => {
        const video = document.createElement("video");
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
        const timeout = setTimeout(() => finish(null), WARP_PATH_VFX_METADATA_TIMEOUT_MS);
        video.preload = "metadata";
        video.addEventListener("loadedmetadata", onLoadedMetadata, { once: true });
        video.addEventListener("error", onError, { once: true });
        video.src = WARP_PATH_VFX_PATH;
        video.load();
    });
}

function getWarpPathVfxTiming() {
    warpPathVfxDurationPromise ??= loadWarpPathVfxDuration();
    return warpPathVfxDurationPromise.then((duration) =>
        Number.isFinite(duration) && duration > 0
            ? {
                playbackRate: duration / (duration + WARP_PATH_VFX_EXTRA_DURATION_MS),
                durationMs: duration + WARP_PATH_VFX_EXTRA_DURATION_MS,
            }
            : { playbackRate: 1, durationMs: null }
    ).catch(() => ({ playbackRate: 1, durationMs: null }));
}

function getWarpPathVfxPlaybackRate() {
    return getWarpPathVfxTiming().then(({ playbackRate }) => playbackRate);
}

async function playWarpPathVfx(location, gridSize, { onStarted } = {}) {
    if (!location || !Number.isFinite(gridSize) || gridSize <= 0 || typeof globalThis.Sequence !== "function") return false;
    try {
        const { playbackRate, durationMs } = await getWarpPathVfxTiming();
        const playPromise = new globalThis.Sequence()
            .effect()
            .file(WARP_PATH_VFX_PATH)
            .atLocation(location, { cacheLocation: true })
            .size({ width: gridSize * WARP_PATH_VFX_GRID_SCALE, height: gridSize * WARP_PATH_VFX_GRID_SCALE }, { gridUnits: false })
            .playbackRate(playbackRate)
            .waitUntilFinished()
            .play();
        // `play()` is the Sequencer start boundary. Consumers that need to
        // synchronize a Token visual can safely begin their timer here.
        onStarted?.({ durationMs });
        await playPromise;
        return true;
    } catch (error) {
        console.warn("Oleg's QoL | Warp Path VFX failed; continuing with teleport.", error);
        return false;
    }
}

/** Runs only the departure animation; mechanics remain in the existing authority flow. */
async function playWarpPathDepartureVfx(sourceToken, start, gridSize, restoreVisualState, options) {
    const played = await playWarpPathVfx(start, gridSize, options);
    if (!played) restoreTokenVisual(sourceToken, restoreVisualState);
    return played;
}

function rectanglesOverlap(left, right) {
    return left.x < right.right && left.right > right.x &&
        left.y < right.bottom && left.bottom > right.y;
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
        Math.sign((second.y - first.y) * (third.x - first.x) - (second.x - first.x) * (third.y - first.y));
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

function getFootprintPoints(destination, gridSize) {
    const columns = Math.max(1, Math.round(destination.width / gridSize));
    const rows = Math.max(1, Math.round(destination.height / gridSize));
    const points = [];
    for (let column = 0; column < columns; column += 1) {
        for (let row = 0; row < rows; row += 1) {
            points.push({
                x: destination.x + (column + 0.5) * gridSize,
                y: destination.y + (row + 0.5) * gridSize,
            });
        }
    }
    return points;
}

function hasSightWallCollision(sourceToken, destination) {
    const origin = getTokenCenter(sourceToken);
    if (!origin) return null;
    const elevation = Number(sourceToken.document?.elevation ?? 0);
    const backend = CONFIG.Canvas?.polygonBackends?.sight ?? CONFIG.Canvas?.polygonBackends?.vision ?? null;
    if (!backend || typeof backend.testCollision !== "function") return null;
    try {
        const result = backend.testCollision(
            { ...origin, elevation },
            { ...destination, elevation },
            { type: "sight", mode: "any", source: sourceToken }
        );
        if (typeof result === "boolean") return result;
        if (Array.isArray(result)) return result.length > 0;
        return Boolean(result);
    } catch (error) {
        console.warn("Oleg's QoL | Warp Path sight collision failed.", error);
        return null;
    }
}

function sourceCanSeeDestination(sourceToken, destination) {
    const los = sourceToken?.vision?.los;
    const gridSize = Number(canvas?.grid?.size);
    if (!Number.isFinite(gridSize) || gridSize <= 0) return false;
    // A destination is only valid when the actual source Vision polygon covers
    // its full occupied footprint. This intentionally does not use Blink
    // Charge's physical line-of-effect test: Warp Path requires sight only.
    const points = getFootprintPoints(destination, gridSize);
    if (los?.contains) return points.every((point) => los.contains(point.x, point.y));
    if (sourceToken.document?.sight?.enabled !== true) return false;
    // GM sheets can be opened for an unselected token, for which Foundry has
    // no active VisionSource. Preserve the same sight-wall semantics without
    // selecting the token or granting a physical line-of-effect requirement.
    return points.every((point) => hasSightWallCollision(sourceToken, point) === false);
}

function measureDistance(sourceToken, destination) {
    const source = getTokenCenter(sourceToken);
    const target = destination
        ? { x: destination.x + destination.width / 2, y: destination.y + destination.height / 2 }
        : null;
    if (!source || !target) return Number.NaN;
    try {
        const measured = canvas.grid?.measurePath?.([source, target]);
        const distance = Number(measured?.distance ?? measured?.cost ?? measured?.euclidean);
        if (Number.isFinite(distance)) return distance;
    } catch (error) {
        console.warn("Oleg's QoL | Warp Path grid measurement failed.", error);
    }
    const distancePixels = Number(canvas?.dimensions?.distancePixels);
    return distancePixels > 0 ? Math.hypot(target.x - source.x, target.y - source.y) / distancePixels : Number.NaN;
}

function measureFootprintDistance(first, second) {
    const gridSize = Number(canvas?.grid?.size);
    if (!first || !second || !Number.isFinite(gridSize) || gridSize <= 0) return Number.NaN;
    const firstPoints = getFootprintPoints(first, gridSize);
    const secondPoints = getFootprintPoints(second, gridSize);
    let nearest = Number.POSITIVE_INFINITY;
    for (const source of firstPoints) {
        for (const target of secondPoints) {
            try {
                const measured = canvas.grid?.measurePath?.([source, target]);
                const distance = Number(measured?.distance ?? measured?.cost ?? measured?.euclidean);
                if (Number.isFinite(distance)) nearest = Math.min(nearest, distance);
            } catch (error) {
                console.warn("Oleg's QoL | Warp Path footprint measurement failed.", error);
            }
        }
    }
    return Number.isFinite(nearest) ? nearest : Number.NaN;
}

export function validateDirectTeleportDestination({ sourceToken, position }) {
    const destination = getTokenRect(sourceToken, { ...sourceToken?.document, ...position });
    if (!sourceToken?.actor || !destination) return { ok: false, code: "invalid-destination" };
    if (hasCreatureOccupying(destination, sourceToken)) return { ok: false, code: "occupied", destination };
    if (destinationIntersectsMovementWall(destination)) return { ok: false, code: "inside-wall", destination };
    return { ok: true, destination };
}

export function validateWarpPathDestination({ sourceToken, position, range = WARP_PATH_RANGE }) {
    const destination = getTokenRect(sourceToken, { ...sourceToken?.document, ...position });
    if (!sourceToken?.actor || !destination || !Number.isFinite(range) || range <= 0) {
        return { ok: false, code: "invalid-destination" };
    }
    const distance = measureDistance(sourceToken, destination);
    if (!Number.isFinite(distance) || distance > range) return { ok: false, code: "out-of-range", destination };
    if (!sourceCanSeeDestination(sourceToken, destination)) return { ok: false, code: "not-visible", destination };
    if (hasCreatureOccupying(destination, sourceToken)) return { ok: false, code: "occupied", destination };
    if (destinationIntersectsMovementWall(destination)) return { ok: false, code: "inside-wall", destination };
    return { ok: true, destination, distance };
}

/** Validates a Warp Path-style destination that must also be within a Strike's current reach. */
export function validateAerialFlashDestination({ sourceToken, targetToken, position, range, reach }) {
    const base = validateWarpPathDestination({ sourceToken, position, range });
    if (!base.ok) return base;
    const target = getTokenRect(targetToken);
    if (!target || !Number.isFinite(reach) || reach < 0) return { ok: false, code: "invalid-reach", destination: base.destination };
    const distance = measureFootprintDistance(base.destination, target);
    if (!Number.isFinite(distance) || distance > reach) {
        return { ok: false, code: "out-of-reach", destination: base.destination, distance };
    }
    return { ...base, reach, targetDistance: distance };
}

/**
 * Validates a Warp Path-style destination for a selected prepared Strike.
 * PF2e applies range-increment penalties itself; this only rejects positions
 * beyond the system''s six-increment maximum before the teleport is committed.
 */
export function validateHushDestination({ sourceToken, targetToken, position, range, strike }) {
    const base = validateWarpPathDestination({ sourceToken, position, range });
    if (!base.ok) return base;
    const target = getTokenRect(targetToken);
    if (!target || !strike || typeof strike !== "object") return { ok: false, code: "invalid-strike", destination: base.destination };
    const distance = measureFootprintDistance(base.destination, target);
    if (!Number.isFinite(distance)) return { ok: false, code: "invalid-target-distance", destination: base.destination };
    if (strike.isRanged) {
        const increment = Number(strike.rangeIncrement);
        if (!Number.isFinite(increment) || increment <= 0 || distance > increment * 6) {
            return { ok: false, code: "out-of-range", destination: base.destination, distance };
        }
        return { ...base, targetDistance: distance, rangeIncrement: increment };
    }
    const reach = Number(strike.reach);
    if (!Number.isFinite(reach) || reach < 0 || distance > reach) {
        return { ok: false, code: "out-of-reach", destination: base.destination, distance };
    }
    return { ...base, targetDistance: distance, reach };
}

function getCanvasPosition(event) {
    const view = canvas?.app?.view;
    if (!(view instanceof HTMLCanvasElement)) return null;
    const bounds = view.getBoundingClientRect();
    return canvas.stage.toLocal(new PIXI.Point(event.clientX - bounds.left, event.clientY - bounds.top));
}

function createHint(text) {
    const parent = canvas?.app?.view?.parentElement;
    if (!parent) return null;
    const hint = document.createElement("div");
    hint.className = "olegs-qol-warp-path-hint";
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
        console.warn("Oleg's QoL | Failed to restore Warp Path character sheet.", error);
    }
}
/** Displace is Foundry's instant, unmeasured teleport action. */
export function moveTokenToTeleportDestination(token, destination, options) {
    return token.move({ ...destination, action: "displace" }, { ...options, animate: false });
}

/** Reuses Warp Path's visual primitives for a direct selected teleport. */
export async function runWarpPathDirectTeleport({ sourceToken, destinationToken, destination, onTeleport }) {
    const start = getTokenCenter(sourceToken);
    const arrival = destination ? getTokenCenter(sourceToken, destination) : getTokenCenter(destinationToken);
    const gridSize = Number(canvas?.grid?.size);
    const useVfx = isVfxEnabled() && Boolean(start && arrival && Number.isFinite(gridSize) && gridSize > 0 && typeof globalThis.Sequence === "function");
    const visualState = getTokenVisualState(sourceToken);
    let arrivalOwnsReveal = false;
    try {
        if (!useVfx) return (await onTeleport?.()) ?? { ok: false, code: "afterimage-teleport-failed" };
        hideTokenVisual(sourceToken);
        await waitForTokenHideFrame();
        const departurePlayed = await playWarpPathDepartureVfx(sourceToken, start, gridSize, () => restoreTokenVisual(sourceToken, visualState), {});
        const result = await onTeleport?.();
        if (!result?.ok) return result ?? { ok: false, code: "afterimage-teleport-failed" };
        if (!departurePlayed) return result;
        arrivalOwnsReveal = true;
        void playWarpPathVfx(arrival, gridSize, { onStarted: () => setTimeout(() => restoreTokenVisual(sourceToken, visualState), WARP_PATH_ARRIVAL_TOKEN_REVEAL_MS) }).then((played) => { if (!played) restoreTokenVisual(sourceToken, visualState); });
        return result;
    } catch (error) {
        console.warn("Oleg's QoL | Direct Warp Path teleport visual failed.", error);
        return { ok: false, code: "afterimage-teleport-failed" };
    } finally {
        // Sequencer failure can never strand a real token at alpha zero.
        if (!arrivalOwnsReveal) restoreTokenVisual(sourceToken, visualState);
    }
}

export async function startWarpPathSelection({
    sourceToken,
    actionItemId,
    localize,
    range = WARP_PATH_RANGE,
    localizationPrefix = "veilDancer.warpPath",
    validateDestination = null,
    onSelected = null,
}) {
    const view = canvas?.app?.view;
    if (!sourceToken?.actor || typeof actionItemId !== "string" || !actionItemId ||
        !Number.isFinite(range) || range <= 0 || typeof localizationPrefix !== "string" || !localizationPrefix ||
        !(view instanceof HTMLCanvasElement) || !canvas?.scene || !canvas?.grid?.getTopLeftPoint || !globalThis.PIXI?.Graphics) {
        ui.notifications.warn(localize(`${localizationPrefix}.selectionUnavailable`));
        return false;
    }

    // Fetch metadata while the player chooses a destination so the confirming
    // click can hide the token and launch the departure VFX immediately.
    if (isVfxEnabled() && typeof globalThis.Sequence === "function") void getWarpPathVfxPlaybackRate();

    await activeSelection?.cancel?.();
    const sheetState = { sheet: sourceToken.actor.sheet ?? null, minimizedByFlow: false };
    let graphics = null;
    let hint = null;
    let closed = false;
    let confirming = false;
    let lastPosition = null;
    let lastValidation = null;
    let pendingVisualRestore = null;

    const cleanup = async ({ restore = true, restoreTokenAlpha = restore } = {}) => {
        if (closed) return;
        closed = true;
        view.removeEventListener("mousemove", onMove, true);
        view.removeEventListener("click", onClick, true);
        window.removeEventListener("keydown", onKeyDown, true);
        hint?.remove();
        graphics?.destroy({ children: true });
        if (activeSelection?.cancel === cancel) activeSelection = null;
        if (restoreTokenAlpha && pendingVisualRestore) restoreTokenVisual(sourceToken, pendingVisualRestore);
        pendingVisualRestore = null;
        if (restore) await restoreSheet(sheetState);
    };
    const cancel = async () => cleanup();
    const validate = typeof validateDestination === "function"
        ? validateDestination
        : ({ position }) => validateWarpPathDestination({ sourceToken, position, range });
    const updatePosition = (event) => {
        const point = getCanvasPosition(event);
        const hoveredCell = point && canvas.grid.getTopLeftPoint(point);
        if (!hoveredCell) return;
        lastPosition = { x: hoveredCell.x, y: hoveredCell.y };
        lastValidation = validate({ sourceToken, position: lastPosition, range });
        drawIndicator(graphics, lastValidation.destination ?? getTokenRect(sourceToken, { ...sourceToken.document, ...lastPosition }), lastValidation.ok);
    };
    const onMove = (event) => updatePosition(event);
    const onKeyDown = (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopImmediatePropagation();
        void cancel();
    };
    const onClick = async (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        updatePosition(event);
        if (!lastValidation?.ok || !lastPosition || closed || confirming) return;
        confirming = true;
        const destination = { x: lastPosition.x, y: lastPosition.y };
        if (typeof onSelected === "function") {
            try {
                await cleanup();
                await onSelected({ destination, validation: lastValidation });
            } catch (error) {
                console.error("Oleg's QoL | Warp Path destination handling failed.", error);
                ui.notifications.warn(localize(`${localizationPrefix}.destinationRejected`));
            }
            return;
        }
        const start = getTokenCenter(sourceToken);
        const arrival = getRectCenter(getTokenRect(sourceToken, { ...sourceToken.document, ...destination }));
        const gridSize = Number(canvas?.grid?.size);
        const useVfx = isVfxEnabled() && Boolean(start && arrival && Number.isFinite(gridSize) && gridSize > 0 && typeof globalThis.Sequence === "function");
        const restoreVisualState = getTokenVisualState(sourceToken);
        let arrivalRevealPending = false;
        let arrivalRevealTimer = null;
        let arrivalFlowPromise = null;
        let arrivalStartTimer = null;
        const revealArrivalToken = () => {
            if (arrivalRevealTimer !== null) clearTimeout(arrivalRevealTimer);
            arrivalRevealTimer = null;
            if (!arrivalRevealPending) return;
            arrivalRevealPending = false;
            restoreTokenVisual(sourceToken, restoreVisualState);
        };
        const startArrivalFlow = () => {
            if (arrivalFlowPromise) return arrivalFlowPromise;
            arrivalFlowPromise = (async () => {
                const result = await executeAuthorityAsGM("teleportWarpPath", {
                    sourceActorUuid: sourceToken.actor.uuid,
                    sourceTokenUuid: sourceToken.document.uuid,
                    sceneUuid: canvas.scene.uuid,
                    actionItemId,
                    destination,
                }, { notify: false });
                if (!result?.ok) {
                    ui.notifications.warn(localize(`${localizationPrefix}.destinationRejected`));
                    return;
                }
                if (useVfx) {
                    // Keep the token hidden through the opening of the arrival
                    // VFX, then reveal it 700 ms after Sequencer actually starts.
                    arrivalRevealPending = true;
                    void playWarpPathVfx(arrival, gridSize, {
                        onStarted: () => {
                            arrivalRevealTimer = setTimeout(revealArrivalToken, WARP_PATH_ARRIVAL_TOKEN_REVEAL_MS);
                        },
                    }).then((played) => {
                        // If Sequencer cannot start, preserve the normal visible
                        // token state instead of leaving it transparent.
                        if (!played) revealArrivalToken();
                    });
                }
            })();
            return arrivalFlowPromise;
        };
        const scheduleArrivalFlow = ({ durationMs } = {}) => {
            // Start teleport, arrival VFX, and its reveal timer 700 ms before
            // the measured end of the departure VFX. If metadata is missing,
            // start immediately rather than block the mechanic.
            const delay = Number.isFinite(durationMs) ? Math.max(0, durationMs - WARP_PATH_VFX_OVERLAP_MS) : 0;
            arrivalStartTimer = setTimeout(() => {
                arrivalStartTimer = null;
                void startArrivalFlow().catch(() => {});
            }, delay);
        };
        // Restore the sheet as soon as the player confirms the destination.
        // Teleport and VFX continue independently below.
        const sheetRestorePromise = restoreSheet(sheetState);
        // Hide on the confirming left-click itself, before any selector
        // cleanup or media metadata work can defer the visual transition.
        if (useVfx) {
            pendingVisualRestore = restoreVisualState;
            hideTokenVisual(sourceToken);
            await waitForTokenHideFrame();
        }
        if (closed) return;
        try {
            await cleanup({ restore: false, restoreTokenAlpha: false });
            if (!useVfx) {
                await startArrivalFlow();
                return;
            }
            const departurePlayed = await playWarpPathDepartureVfx(
                sourceToken,
                start,
                gridSize,
                restoreVisualState,
                { onStarted: scheduleArrivalFlow }
            );
            // The scheduled flow normally starts 700 ms before departure
            // finishes. This fallback keeps mechanics safe if its timer or the
            // departure VFX failed before it could run.
            if (!arrivalFlowPromise) {
                if (arrivalStartTimer !== null) clearTimeout(arrivalStartTimer);
                arrivalStartTimer = null;
                if (!departurePlayed) restoreTokenVisual(sourceToken, restoreVisualState);
                startArrivalFlow();
            }
            await arrivalFlowPromise;
        } catch (error) {
            console.error("Oleg's QoL | Warp Path teleport failed.", error);
            ui.notifications.warn(localize(`${localizationPrefix}.destinationRejected`));
        } finally {
            // VFX and authority failures must never leave a token transparent.
            if (arrivalStartTimer !== null) clearTimeout(arrivalStartTimer);
            if (!arrivalRevealPending) restoreTokenVisual(sourceToken, restoreVisualState);
            pendingVisualRestore = null;
            await sheetRestorePromise;
        }
    };

    try {
        if (sheetState.sheet?.rendered && !Boolean(sheetState.sheet.minimized ?? sheetState.sheet._minimized) && typeof sheetState.sheet.minimize === "function") {
            await sheetState.sheet.minimize();
            sheetState.minimizedByFlow = true;
        }
        graphics = new PIXI.Graphics();
        canvas.tokens.addChild(graphics);
        hint = createHint(localize(`${localizationPrefix}.selectionHint`, { range }));
        view.addEventListener("mousemove", onMove, true);
        view.addEventListener("click", onClick, true);
        window.addEventListener("keydown", onKeyDown, true);
        activeSelection = { cancel };
        return true;
    } catch (error) {
        console.error("Oleg's QoL | Warp Path selection could not start.", error);
        await cleanup();
        ui.notifications.warn(localize(`${localizationPrefix}.selectionUnavailable`));
        return false;
    }
}
