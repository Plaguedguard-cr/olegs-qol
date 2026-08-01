const SOCKETLIB_MODULE_ID = "socketlib";
const SOCKETLIB_READY_HOOK = "socketlib.ready";
const AUTHORITY_SCHEMA_VERSION = 1;
const AUTHORITY_DISPATCHER = "dispatchAuthorityOperation";
const AUTHORITY_RESULT_CACHE_TTL_MS = 2 * 60_000;
const SUPPORTED_LOCALES = new Set(["en", "ru"]);

let authorityModuleId = null;
let authoritySocket = null;
let authorityDispatcherRegistered = false;
let authorityInitializationRegistered = false;
let authorityLocaleResolver = () => "en";
let authorityLocalizer = () => "";
let authorityHandlers = new Map();
const authorityInFlight = new Map();
const authorityCompleted = new Map();

export function initializeSocketLibAuthority({
    moduleId,
    handlers,
    getLocale,
    localize,
}) {
    authorityModuleId = moduleId;
    authorityHandlers = new Map(handlers ?? []);
    authorityLocaleResolver = getLocale ?? authorityLocaleResolver;
    authorityLocalizer = localize ?? authorityLocalizer;

    if (authorityInitializationRegistered) return;
    authorityInitializationRegistered = true;

    Hooks.once(SOCKETLIB_READY_HOOK, registerSocketLibAuthority);
}

export function isSocketLibAuthorityReady() {
    const socketLibModule = game.modules.get(SOCKETLIB_MODULE_ID);
    return Boolean(
        socketLibModule?.active &&
            authoritySocket &&
            authorityDispatcherRegistered
    );
}

export async function executeAuthorityAsGM(operation, payload = {}, options = {}) {
    const requestId = normalizeRequestId(
        payload.requestId ?? foundry.utils.randomID()
    );
    const locale = normalizeLocale(
        payload.locale ?? payload.language ?? authorityLocaleResolver()
    );

    if (!authorityHandlers.has(operation)) {
        return authorityFailure(operation, requestId, "unsupported-operation", {
            notify: options.notify,
        });
    }
    if (!isSocketLibAuthorityReady()) {
        const errorCode = getSocketLibAvailabilityError();
        console.error(`${authorityModuleId} | SocketLib authority unavailable.`, {
            operation,
            requestId,
            errorCode,
        });
        return authorityFailure(operation, requestId, errorCode, {
            notify: options.notify,
        });
    }
    if (!game.users.activeGM) {
        console.error(`${authorityModuleId} | No active GM is available for SocketLib.`, {
            operation,
            requestId,
            errorCode: "no-active-gm",
        });
        return authorityFailure(operation, requestId, "no-active-gm", {
            notify: options.notify,
        });
    }

    const request = {
        schemaVersion: AUTHORITY_SCHEMA_VERSION,
        requestId,
        operation,
        locale,
        payload: {
            ...payload,
            requestId,
            language: locale,
        },
    };

    try {
        const response = await authoritySocket.executeAsGM(
            AUTHORITY_DISPATCHER,
            request
        );
        if (!isAuthorityResponse(response, operation, requestId)) {
            console.error(`${authorityModuleId} | Invalid SocketLib authority response.`, {
                operation,
                requestId,
                response,
            });
            return authorityFailure(operation, requestId, "invalid-response", {
                notify: options.notify,
            });
        }
        if (response.ok) return response.result;

        console.warn(`${authorityModuleId} | SocketLib authority request rejected.`, {
            operation,
            requestId,
            errorCode: response.errorCode,
        });
        return authorityFailure(operation, requestId, response.errorCode, {
            notify: options.notify,
        });
    } catch (error) {
        console.error(`${authorityModuleId} | SocketLib authority request failed.`, {
            operation,
            requestId,
            error,
        });
        return authorityFailure(operation, requestId, "remote-exception", {
            notify: options.notify,
        });
    }
}

function registerSocketLibAuthority() {
    if (authoritySocket || !authorityModuleId) return;

    const socketLibModule = game.modules.get(SOCKETLIB_MODULE_ID);
    if (!socketLibModule?.active || !globalThis.socketlib) {
        console.error(`${authorityModuleId} | SocketLib is not active at socketlib.ready.`);
        return;
    }

    authoritySocket = globalThis.socketlib.registerModule(authorityModuleId);
    authoritySocket.register(AUTHORITY_DISPATCHER, dispatchAuthorityOperation);
    authorityDispatcherRegistered = true;
}

export async function dispatchAuthorityOperation(request) {
    const operation = request?.operation;
    const requestId = normalizeRequestId(request?.requestId);
    const locale = normalizeLocale(request?.locale);
    if (!isAuthorityRequest(request, operation, requestId)) {
        return authorityResponse(false, operation, requestId, "invalid-request");
    }

    const senderUserId = this.socketdata?.userId;
    const sender = game.users.get(senderUserId);
    if (!sender?.active) {
        return authorityResponse(false, operation, requestId, "sender-not-active");
    }

    const handler = authorityHandlers.get(operation);
    if (!handler) {
        return authorityResponse(false, operation, requestId, "unsupported-operation");
    }

    const requestKey = `${senderUserId}:${operation}:${requestId}`;
    cleanupAuthorityResults();
    const cached = authorityCompleted.get(requestKey);
    if (cached) return cached.response;

    const inFlight = authorityInFlight.get(requestKey);
    if (inFlight) return inFlight;

    const execution = executeAuthorityHandler({
        handler,
        operation,
        requestId,
        locale,
        payload: request.payload,
        sender,
    });
    authorityInFlight.set(requestKey, execution);
    try {
        const response = await execution;
        authorityCompleted.set(requestKey, {
            response,
            completedAt: Date.now(),
        });
        return response;
    } finally {
        authorityInFlight.delete(requestKey);
    }
}

async function executeAuthorityHandler({
    handler,
    operation,
    requestId,
    locale,
    payload,
    sender,
}) {
    const sourceValidation = await validateAuthoritySource(payload, sender);
    if (!sourceValidation.ok) {
        return authorityResponse(
            false,
            operation,
            requestId,
            sourceValidation.errorCode
        );
    }

    let result;
    try {
        result = await handler({
            ...payload,
            requestId,
            language: locale,
            requestingUserId: sender.id,
        });
    } catch (error) {
        console.error(`${authorityModuleId} | SocketLib authority handler threw.`, {
            operation,
            requestId,
            error,
        });
        throw error;
    }
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        return authorityResponse(false, operation, requestId, "invalid-handler-result");
    }
    if (!result.ok) {
        return authorityResponse(
            false,
            operation,
            requestId,
            normalizeErrorCode(result.code ?? result.errorCode ?? "authority-rejected")
        );
    }
    return authorityResponse(true, operation, requestId, null, result);
}

async function validateAuthoritySource(payload, sender) {
    const sourceUuid =
        payload?.sourceActorUuid ??
        payload?.attackerActorUuid ??
        payload?.sourceTokenUuid ??
        null;
    if (!sourceUuid) return { ok: true };

    const source = await fromUuid(sourceUuid);
    const actor =
        source?.documentName === "Actor"
            ? source
            : source?.actor ?? source?.document?.actor ?? null;
    if (!actor) return { ok: false, errorCode: "actor-not-found" };
    if (
        !actor.testUserPermission?.(
            sender,
            CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
        )
    ) {
        return { ok: false, errorCode: "source-not-owned" };
    }
    return { ok: true };
}

function isAuthorityRequest(request, operation, requestId) {
    return Boolean(
        request &&
            request.schemaVersion === AUTHORITY_SCHEMA_VERSION &&
            isIdentifier(operation, 96) &&
            isIdentifier(requestId, 64) &&
            SUPPORTED_LOCALES.has(request.locale) &&
            request.payload &&
            typeof request.payload === "object" &&
            !Array.isArray(request.payload)
    );
}

function isAuthorityResponse(response, operation, requestId) {
    return Boolean(
        response &&
            typeof response === "object" &&
            response.operation === operation &&
            response.requestId === requestId &&
            typeof response.ok === "boolean" &&
            (response.ok || typeof response.errorCode === "string")
    );
}

function authorityResponse(ok, operation, requestId, errorCode = null, result = null) {
    return ok
        ? { ok: true, operation, requestId, result }
        : {
              ok: false,
              operation: isIdentifier(operation, 96) ? operation : "unknown",
              requestId: isIdentifier(requestId, 64) ? requestId : "unknown",
              errorCode: normalizeErrorCode(errorCode),
          };
}

function authorityFailure(operation, requestId, errorCode, { notify = false } = {}) {
    const normalizedErrorCode = normalizeErrorCode(errorCode);
    const result = {
        ok: false,
        code: normalizedErrorCode,
        errorCode: normalizedErrorCode,
        message: authorityLocalizer(getAuthorityErrorLocalizationKey(normalizedErrorCode), {
            action: operation,
        }),
    };
    if (notify) ui.notifications.error(result.message);
    return result;
}

function getAuthorityErrorLocalizationKey(errorCode) {
    return {
        "socketlib-missing": "socketlib.required",
        "socketlib-inactive": "socketlib.inactive",
        "socketlib-not-ready": "socketlib.notReady",
        "no-active-gm": "socketlib.gmRequired",
        "unsupported-operation": "socketlib.handlerMissing",
        "remote-exception": "socketlib.remoteFailed",
    }[errorCode] ?? "socketlib.requestFailed";
}

function getSocketLibAvailabilityError() {
    const socketLibModule = game.modules.get(SOCKETLIB_MODULE_ID);
    if (!socketLibModule) return "socketlib-missing";
    if (!socketLibModule.active) return "socketlib-inactive";
    return "socketlib-not-ready";
}

function normalizeLocale(value) {
    const locale = String(value ?? "").trim().toLocaleLowerCase();
    return SUPPORTED_LOCALES.has(locale) ? locale : "en";
}

function normalizeRequestId(value) {
    return isIdentifier(value, 64) ? value : foundry.utils.randomID();
}

function normalizeErrorCode(value) {
    return isIdentifier(value, 96) ? value : "authority-rejected";
}

function isIdentifier(value, maximum) {
    return typeof value === "string" && value.length > 0 && value.length <= maximum;
}

function cleanupAuthorityResults(now = Date.now()) {
    for (const [key, entry] of authorityCompleted) {
        if (now - entry.completedAt > AUTHORITY_RESULT_CACHE_TTL_MS) {
            authorityCompleted.delete(key);
        }
    }
}
