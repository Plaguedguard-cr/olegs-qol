const CAST_A_SPELL_OPTION = "origin:action:slug:cast-a-spell";
const CAST_OPTION_VERSION = "8.5.0";

export function isPF2eSpellCastMessage(message, { saved = false } = {}) {
    const origin = message?.flags?.pf2e?.origin;
    if (origin?.type !== "spell") return false;
    if (Array.isArray(origin.rollOptions) && origin.rollOptions.includes(CAST_A_SPELL_OPTION)) return true;

    // Older cards used the same flags for both Cast and Send to Chat.
    const systemVersion = saved ? message._stats?.systemVersion ?? game.system.version : game.system.version;
    return foundry.utils.isNewerVersion(CAST_OPTION_VERSION, systemVersion);
}
