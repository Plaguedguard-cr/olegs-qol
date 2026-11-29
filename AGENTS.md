Oleg's QoL

Custom Foundry VTT module for Pathfinder 2e.

Module ID: olegs-qol

Foundry VTT: 14

Current targets: Foundry VTT 14.371 and PF2e 8.7.2.

The authoritative module version is in module.json.

Working style

Keep changes narrowly scoped to the current task.

Reuse existing helpers, UI patterns, SocketLib paths, storage, and lifecycle code before adding new architecture.

Do not re-audit or refactor unrelated functionality.

Do not change the module version or compatibility fields unless explicitly requested.

Do not create commits unless explicitly requested.

Preserve backward compatibility with existing worlds, flags, settings, Effects, macros, compendiums, and the public API at game.modules.get("olegs-qol").api.

Prefer official Foundry and PF2e APIs.

Keep reports concise: changed files, checks, important assumptions, and unresolved issues.

Localization

All new or changed user-facing text must have equivalent RU and EN localization.

RU and EN keys/placeholders must match.

Do not hardcode user-facing text when localization is appropriate.

Security and authority

Treat player socket payloads as untrusted.

Changes to unowned actors must be validated and executed through the existing active-GM/SocketLib authority path.

Revalidate relevant actor, target, item/application, scene, combat, and outcome data on the authority side.

Authoritative operations must execute exactly once and must not leave partial state after failure.

Do not create a second SocketLib dispatcher or parallel transport path.

Shared infrastructure

Register hooks and socket listeners exactly once.

Prevent duplicate dialogs, messages, Effects, applications, and socket responses.

Independent automations must use independent guards and error handling.

Stable IDs/UUIDs/slugs/applicationIds are authoritative; do not use localized names as identity keys.

Do not overwrite user-modified compendium documents.

Preserve existing compendium document IDs, flags, slugs, and dispatchers.

Keep module compendiums under the existing top-level Oleg's QoL folder.

Runesmith

Esvadir is the reference implementation for a fully implemented rune.

Extend the existing Runesmith architecture instead of creating rune-specific parallel systems.

Etched and Traced use the same passive rune mechanics.

Traced additionally keeps its normal lifecycle data, icon, applicationId, service flags, expiry information, and reconciliation behavior.

Reconciliation restores one complete mechanical Effect, not a placeholder plus a second mechanical Effect.

Etched/Traced Invoke uses the exact applicationId, validates before consumption, and removes the application and linked Effect exactly once.

Free repertoire Invoke does not require an application or target unless the rune's mechanics specifically require one.

Save and Damage controls use PF2e system mechanisms and current values from the source Actor.

Reuse existing chat-card builders and PF2e inline action/condition links instead of inventing new markup.

Repertoire controls use the existing compact blue full-width button style.

The normal rune card sent through the chat icon remains text-only unless the task says otherwise.

Rune-specific exceptions are allowed only when required by the actual rune mechanics.

Static image assets

- Use WebP Lossless with Exact alpha for new static icons. Resize with Lanczos to fit within 128×128 pixels, preserving aspect ratio and transparency. Do not upscale smaller icons.
- Preserve the resolution needed for artwork displayed at large sizes. Keep full-resolution icon sources outside the distributed module.
- Reference WebP in new code, templates, CSS, and compendium documents. If an old icon URL may be stored in a world document, keep an optimized copy at its original path and in its original format. Do not migrate saved world documents to update image paths.
- Verify the decoded WebP and compatibility PNG against the resized reference. Keep WebM, VFX, and other animations outside static-image optimization.

Foundry runtime and live testing

Do not import Foundry runtime modules with ordinary Node.js as a smoke test. Use node --check for syntax.

For automated live tests, launch a separate Foundry server in the background using its Node.js entry point. Use the Node.js version required by the installed Foundry build, a temporary `--dataPath`, a dedicated port, and a disposable PF2e world. A typical server invocation is `node <Foundry app>/main.mjs --dataPath=<QA data> --port=<QA port> --world=<QA world> --noupnp --noupdate`. Capture server output and retain the QA process IDs. Keep the user's Foundry and browser sessions available. Use separate browser contexts for GM and Player, and grant Player OWNER only on QA actors.

Launch the QA browser with `--headless=new`, a dedicated CDP port, and a temporary profile outside the repository. A hidden or minimized desktop window does not satisfy this requirement. If headless startup fails, resolve the error before continuing and leave the user's existing browser windows alone.

Cap all QA processes together at 50% of total machine CPU, targeting 35–40% with headroom. On Windows, use a CPU-limited Job Object or an equivalent mechanism for the server, browser process tree, and test drivers. Measure aggregate CPU during the test. Reduce parallelism or pause testing as it approaches the ceiling, then resume the requested checks. Apply limits only to processes started for QA.

Prefer SwiftShader software WebGL for the QA browser and verify the active renderer with CDP or WebGL. Check GPU engine usage for the QA process tree before and during the run. If it sustains a high GPU load or the user reports fan noise, pause verification and reduce the load using only QA processes. Verify that the load has fallen before resuming. Close only the QA server and browser when the test is done.

Perform CDP/live validation when the task explicitly requires it or when runtime-sensitive mechanics need it. Do not force a long live-test cycle for simple copy/UI/localization work when the task says it is unnecessary.

Never claim a live test passed unless it was actually executed and the expected runtime state was observed.

After every Foundry client reload, reacquire the current `/game` target from `http://127.0.0.1:9222/json/list` or the assigned QA CDP port when 9222 is in use. Do not reuse the old CDP session.

Recoverable test-harness problems or module-owned runtime bugs are part of the test/fix loop: diagnose, fix, reload if needed, and retest.

Do not return a partial validation report while required live scenarios remain unfinished.

Report a blocker only after reasonable available alternatives have been tried and the problem cannot be resolved within the repository/tooling.

Never modify LevelDB directly to simulate runtime behavior.

Validation

For changed files, run the relevant checks:

node --check <changed-js-or-mjs-file>

parse changed localization JSON

existing project/content-pack verification when pack content changed

git diff --check

git diff --stat

git status --short

Also confirm:

no unrelated files or compatibility fields changed;

localization parity for user-facing text;

hooks/socket listeners are not duplicated;

undocumented PF2e fields/APIs are called out when relied upon.

Technical reports and releases

Keep all technical reports, audits, test results, diagnostic data, and test screenshots locally under `docs/reports/`. Keep these files out of Git and all distributed module ZIPs.

Before every commit, review `git diff --cached --name-status` and confirm that no technical report or test artifact is staged for inclusion. Staged removals of previously tracked reports are allowed.

Build distribution ZIPs from the release ref with `git archive --format=zip` so `.gitattributes` exclusions apply. Inspect each ZIP before distribution to verify it contains no technical reports or test artifacts.

Git and Foundry pack cleanup

Always inspect git status --short before cleanup or staging.

Foundry may stay open during development and live testing.

Fully close Foundry before restoring/cleaning LevelDB-backed pack churn and before final staging/commit cleanup.

Restore/remove only technical Foundry pack churn; never discard real source/localization/content changes.

Stage files explicitly; never use git add ..

Before committing, check git diff --cached --check, git diff --cached --stat, and git status --short.

### Runesmith chat action layout

For all Runesmith chat surfaces, including rune cards, Invoke cards, reminder cards, and similar action cards:

- When a card contains multiple functional action buttons, render them vertically.
- Each action button must occupy its own row and use the full available width.
- Do not render action pairs or groups horizontally (for example, Save + Damage or Save + Invoke Damage).
- This is the default Runesmith chat UI behavior and must be applied through shared presentation/CSS where possible, not configured separately for individual runes.
