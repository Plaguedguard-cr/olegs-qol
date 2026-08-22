const MODULE_ID = "olegs-qol";
const TROLISTRI_CONTENT_ID = "runesmith.rune.trolistri";
const PASSIVE_EFFECT_FLAGS = ["passiveRuneEffect", "tracedRunePlaceholder"];
const RANGE_FEET = 20;
const DISTANCE_EPSILON = 0.001;

let installed = false;

function isTrolistriPassiveEffect(effect, bearerActor) {
    if (effect?.type !== "effect" || bearerActor?.documentName !== "Actor") return false;
    return PASSIVE_EFFECT_FLAGS.some((key) => {
        const flags = effect.flags?.[MODULE_ID]?.[key];
        return flags?.contentId === TROLISTRI_CONTENT_ID && flags.bearerActorUuid === bearerActor.uuid &&
            typeof flags.applicationId === "string" && flags.applicationId;
    });
}

function getActiveTrolistriBearers(movingToken) {
    const movingActor = movingToken?.actor ?? null;
    if (!movingActor?.isOfType?.("creature")) return [];
    return (canvas?.tokens?.placeables ?? []).filter((bearerToken) => {
        const bearerActor = bearerToken?.actor ?? null;
        return bearerToken !== movingToken && bearerActor?.isOfType?.("creature") &&
            bearerActor.uuid !== movingActor.uuid && movingActor.isEnemyOf?.(bearerActor) &&
            [...(bearerActor.items ?? [])].some((effect) => isTrolistriPassiveEffect(effect, bearerActor));
    });
}

function offsetBounds(offset, grid) {
    const point = grid?.isGridless ? offset : grid?.getTopLeftPoint?.(offset);
    const width = Number(grid?.sizeX ?? grid?.size);
    const height = Number(grid?.sizeY ?? grid?.size);
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
        !Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
        return null;
    }
    return new PIXI.Rectangle(point.x, point.y, width, height);
}

function distanceToBearer({ bearerToken, movingToken, bounds, elevation }) {
    if (!bounds || typeof bearerToken?.distanceTo !== "function") return NaN;
    return bearerToken.distanceTo({
        document: { elevation },
        mechanicalBounds: bounds,
        actor: movingToken.actor,
    });
}

function isApproachingTrolistriBearer({ bearerToken, movingToken, from, to }) {
    const grid = canvas?.grid ?? null;
    const fromBounds = offsetBounds(from, grid);
    const toBounds = offsetBounds(to, grid);
    const elevation = Number(movingToken?.document?.elevation ?? 0) +
        (Number(to?.k ?? 0) * Number(grid?.distance ?? 0));
    const fromDistance = distanceToBearer({ bearerToken, movingToken, bounds: fromBounds, elevation });
    const toDistance = distanceToBearer({ bearerToken, movingToken, bounds: toBounds, elevation });
    return Number.isFinite(fromDistance) && Number.isFinite(toDistance) &&
        toDistance <= RANGE_FEET && toDistance < (fromDistance - DISTANCE_EPSILON);
}

function appliesTrolistriDifficultTerrain({ movingToken, from, to }) {
    return getActiveTrolistriBearers(movingToken).some((bearerToken) =>
        isApproachingTrolistriBearer({ bearerToken, movingToken, from, to })
    );
}

function withDifficultTerrain(segment, TerrainData) {
    const currentDifficulty = Number(segment?.terrain?.difficulty ?? 1);
    if (currentDifficulty >= 2) return segment;
    const terrain = segment?.terrain?.clone?.({ difficulty: 2 }) ?? new TerrainData({ difficulty: 2 });
    return { ...segment, terrain };
}

/**
 * Adds Trolistri's directional terrain effect to Foundry V14's documented
 * TerrainData movement-cost factory. The wrapper leaves scene terrain alone
 * and supplies normal difficult-terrain data only for qualifying segments.
 */
export function installTrolistriMovementCostAdapter() {
    if (installed) return true;
    const TerrainData = CONFIG?.Token?.movement?.TerrainData;
    if (typeof TerrainData?.getMovementCostFunction !== "function") return false;
    const original = TerrainData.getMovementCostFunction;
    TerrainData.getMovementCostFunction = function trolistriMovementCostFunction(token, options) {
        const calculateCost = original.call(this, token, options);
        if (typeof calculateCost !== "function") return calculateCost;
        const movingToken = canvas?.tokens?.get?.(token?.id) ?? null;
        if (!movingToken) return calculateCost;
        return (from, to, distance, segment) => calculateCost(
            from,
            to,
            distance,
            appliesTrolistriDifficultTerrain({ movingToken, from, to })
                ? withDifficultTerrain(segment, TerrainData)
                : segment,
        );
    };
    installed = true;
    return true;
}
