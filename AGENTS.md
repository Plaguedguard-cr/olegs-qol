# Oleg's QoL

Custom Foundry VTT module for Pathfinder 2e.

* Module ID: `olegs-qol`
* The authoritative module version is stored in `module.json`.
* Foundry VTT: 14
* Last fully verified PF2e version: `8.3.0`
* Current compatibility target: `8.4.0`

## Efficient workflow

- Keep changes narrowly scoped to the current task.
- Do not re-audit unrelated module functionality unless required by the task.
- Reuse established project conventions and existing helpers.
- Prefer concise reports focused on changed files, checks, assumptions, and remaining live tests.
- Do not produce long implementation summaries unless explicitly requested.

## Critical constraints

* Do not change the module version unless explicitly requested.
* Do not change `module.json` compatibility fields before successful live testing.
* Do not remove, rename, or alter unrelated existing functionality.
* Preserve backward compatibility with existing worlds, flags, settings, Effects, macros, and compendiums.
* Do not automatically create world macros.
* Prefer official Foundry and PF2e APIs.
* Avoid unrelated refactoring during narrow fixes.
* Do not create commits unless explicitly requested.
* Do not claim live Foundry testing unless it was actually performed.

Actions such as Trip, Shove, Disarm, Reposition, Strike, damage, conditions, and immunity checks are Pathfinder 2e game mechanics.

## Security and active GM

* Do not expose hidden NPC information to players.
* Treat player socket payloads as untrusted.
* Operations affecting unowned actors must be validated and performed by the active GM.
* Revalidate relevant actor, target, message, feat, outcome, range, scene, and combat data on the active GM where applicable.
* Authoritative operations must execute only once, including in games with multiple GMs.
* Failed operations must not leave partial Effects, conditions, flags, or other changes.

## Localization

* All new or changed user-facing text must have equivalent Russian and English localization.
* RU and EN keys and placeholders must match.
* Do not hardcode new user-facing strings when localization can be used.

## Compendiums

Keep both compendiums in one top-level folder:

* `Oleg's QoL`

  * `Oleg's QoL Effects`
  * `Oleg's QoL Macros`

* Do not create another top-level compendium folder.

* Preserve existing document IDs, flags, slugs, and API dispatchers.

* Do not overwrite existing user-modified compendium documents.

* Preserve the manual Bloodspray Curse Effect as a fallback.

## Shared infrastructure

* Preserve the public API at `game.modules.get("olegs-qol").api`.
* Register hooks and socket listeners exactly once.
* Independent passive automations must use independent guards and error handling.
* Cancellation or failure in one automation must not block another automation reacting to the same event.
* Prevent duplicate dialogs, messages, Effects, and socket responses.

## Bloodspray Curse

* Preserve the existing manual fallback and its configuration dialog.
* Automatic processing must react only to a save linked to the specific Bloodspray Curse cast message.
* Read the rank from the actual cast message.
* Critical Success: no Effect.
* Success: normal Effect.
* Failure and Critical Failure: persistent bleed version.
* Preserve Heightened (+2) scaling:

  * ranks 4–5: `2d6`;
  * ranks 6–7: `3d6`;
  * ranks 8–9: `4d6`;
  * rank 10: `5d6`.
* Preserve duplicate-processing guards and non-recursive extra damage.
* Do not refactor Bloodspray recognition without an explicit request and a new live test.

## Telekinetic Maneuver

* Trigger from the spell Cast action, not a separate macro.
* Require one owned caster token and one target.
* Use the spell attack statistic and manual MAP selection.
* Support Disarm, Shove, Reposition, and Trip.
* Check condition immunities before applying Prone or Off-Guard.
* Reposition applies no automatic condition.
* Trip Critical Success deals `1d6` bludgeoning damage.
* Do not trust a player-provided outcome when mutating an unowned actor.

## Whispers of Weakness

* Preserve feat, ownership, range, immunity, and Cursebound checks.
* Do not reveal the target name or numerical creature data to players.
* Do not show a separate success notification.
* The active GM must validate the target before reading hidden creature data.

## Oracular Warning

* Preserve feat and Cursebound checks.
* Cursebound maximum:

  * levels 1–10: 2;
  * levels 11–16: 3;
  * levels 17+: 4.
* Apply the Effect only to the caster and eligible Party tokens within 20 feet.
* Opposition tokens are not recipients.
* Check walls where supported.
* The active GM must independently validate recipients.
* Preserve the correct PF2e source context when cloning the Effect.

## Guiding Shot

* Preserve its compendium macro and public API.
* Preserve prepared ranged Strike selection and system MAP variants.
* Success grants `+1`; Critical Success grants `+2`.
* The source cannot benefit from its own Effect.
* Consume the Effect on the next qualifying attack or at the existing expiry point.
* Preserve active-GM validation and combat cleanup.

## Devise a Stratagem

Shared Stratagem and Strategic Assessment must use one centralized detector.

* Trigger only on Success or Critical Success.
* Validate the completed Strike, source actor, rolled target, and eligible attack.
* Ordinary Strikes and Strikes against another target must not qualify.
* Preserve the PF2e 8.3.0 selected-substitution path as a fallback.
* PF2e 8.4.0 detection must not require the removed `SubstituteRoll`.
* A target mark or isolated roll option is not sufficient proof by itself.
* Client recognition and active-GM validation must use the same detector.
* Report reliance on undocumented PF2e fields.

## Shared Stratagem

* Preserve the existing client setting.
* Offer only eligible allies from the same PF2e Party.
* Apply contextual Off-Guard only for the selected ally against the specific target.
* Consume the Effect only on that ally's next qualifying attack.
* Preserve its existing expiry and cleanup.
* Keep all guards and registries independent from Strategic Assessment.

## Strategic Assessment

* Remains passive and has no macro.
* Open its selection window only for the active GM.
* Creature data remains GM-only.
* Random publishes exactly one result without target name or numerical values.
* Manual choice and all cancellation paths publish nothing.
* Immunity remains specific to `sourceActorUuid + targetTokenUuid`.
* Preserve the existing icon and token-specific behavior.
* Keep all guards independent from Shared Stratagem.
* Both automations may react to the same qualifying Strike.

## Combat Actions

* Preserve its compendium macro and public API.
* Preserve Mental and Physical action groups.
* Prefer the modern PF2e action registry.
* Attack actions offer MAP 0, MAP 1, and MAP 2.
* Bon Mot and Dirty Trick appear only with their corresponding feats.
* Preserve current Dirty Trick checks, outcomes, duration, and cleanup.
* Validate unowned-target changes on the active GM.

## Skill Notebooks

* Manual and Automated Skill Notebooks are separate features.
* Manual data remains in `flags.olegs-qol.skillNotebook`.
* Automated data remains in `flags.olegs-qol.skillNotebookAutomated`.
* Do not functionally change one while working on the other.
* Preserve existing progression history, notes, stable Lore links, and actor flags.
* Automated synchronization must prevent recursive update loops.
* External character-sheet changes have priority.
* Lore Items must be linked by stable ID or UUID, not only by name.
* Reset must not remove feats, Rule Elements, Lore Items, Lore names, or notes.
* PF2e-granted ranks must not be treated as reset failures.

## Validation

After every JavaScript change:

1. Run:

   ```bash
   node --check scripts/olegs-qol.mjs
   ```

2. Confirm that the module version was not changed unless a version bump was part of the task. If it was changed, verify that all relevant version references are consistent.

3. Review the complete Git diff and report every changed file.

4. Confirm no unrelated files or compatibility fields were changed.

5. Report assumptions about undocumented PF2e APIs.

6. Confirm localization parity after user-facing text changes.

7. Confirm hooks and socket listeners remain registered exactly once.

8. Do not claim successful PF2e 8.4.0 compatibility before live Foundry testing.

## Foundry Runtime Module Checks

Do not import Foundry VTT runtime modules with ordinary Node.js as a loading or smoke test.

Files that depend on Foundry globals such as `foundry`, `game`, `Hooks`, `canvas`, `ui`, or `CONFIG` are expected to fail when executed outside Foundry. Such imports may also stall while loading dependency chains and do not provide a useful validation result.

For JavaScript and MJS files:

- Use `node --check <file>` for syntax validation.
- Use the project’s existing static checks and test commands where applicable.
- Validate runtime behavior through a live test inside Foundry VTT.
- Do not repeat a Node.js runtime import after it fails because a Foundry global is unavailable.
- Do not create extensive mocks of the Foundry environment unless the task explicitly requires dedicated automated tests.

An error caused only by a missing Foundry global is an expected environment limitation, not evidence of a syntax error or broken module.

## Foundry V15 Preparation

- The target runtime remains Foundry VTT 14 until explicitly changed.
- Prefer current namespaced Foundry V14 APIs over deprecated globals; do not add Application V1 dependencies.
- Do not claim Foundry V15 compatibility without a live test on an actual V15 build and a compatible PF2e release.
- Compatibility warnings from PF2e, core, or other modules are out of scope unless Oleg's QoL appears in the stack.

## Runesmith: Standard for Fully Implemented Runes

Esvadir is the reference implementation for a fully completed rune.

When implementing the next rune, inspect and reuse the existing Esvadir solutions first. Do not create a parallel architecture, separate UI pattern, new SocketLib path, additional storage, independent lifecycle, or custom chat-card format when the existing shared mechanism can be safely extended.

A fully implemented rune should follow these rules:

- Functional controls in the expanded repertoire description use the module’s shared blue button style.
- These controls are compact, arranged vertically, placed one per row, and span the full available width.
- The normal rune card sent through the chat icon remains text-only unless the task explicitly requires otherwise.
- Free Invoke from the repertoire does not require an Etched or Traced application and does not require a target unless the rune’s own mechanics require one.
- Invoke from Etched or Traced uses the exact `applicationId`, validates the application before consumption, and removes the application and its linked Effect exactly once.
- Etched and Traced use the same passive rune mechanics.
- A Traced Effect additionally retains its lifecycle data, traced icon, `applicationId`, service flags, and expiry line.
- Below the expiry line, the Traced Effect contains the same passive description as the Etched Effect.
- Reconciliation restores one complete Traced Effect rather than creating a separate mechanical Effect beside a placeholder.
- Save and Damage actions use PF2e system mechanisms and current values resolved from the source Actor.
- Rune-specific behavior should extend the shared mechanism rather than duplicate it.
- Deviations from the Esvadir reference are allowed only when required by the rune’s actual mechanics. The reason must be explained in the final report.

Before completing a rune task, the final report must state:

- which Esvadir helpers, UI components, and execution paths were reused;
- which new shared components were added;
- which rune-specific exceptions were required and why.

When a live Foundry client is available through CDP, use it to verify runtime behavior for changes involving PF2e hooks, chat messages, effects, combat lifecycle, or actor preparation. Static checks are not sufficient evidence that runtime mechanics work. Do not report implementation as working until the relevant live test passes.

### Live Foundry CDP testing

- When a running Foundry client is available through CDP, use it for live runtime validation of changes that affect PF2e mechanics, hooks, effects, chat messages, combat lifecycle, actor preparation, or similar runtime behavior.
- Static checks such as `node --check`, JSON parsing, and `git diff --check` validate syntax and file integrity only. They are not a substitute for a relevant live Foundry test.
- Keep Foundry running during implementation, debugging, and live-test iterations when useful.
- After every Foundry client reload, query `http://127.0.0.1:9222/json/list` again and resolve the current `/game` page target. Do not reuse a `webSocketDebuggerUrl` or CDP session obtained before the reload.
- For raw CDP WebSocket communication, send every command with a unique `id` and wait for the response carrying that same `id`. Do not rely on ordering of unrelated CDP events or responses.
- Prefer a simple `Runtime.enable` followed by a minimal read-only `Runtime.evaluate` as a connection sanity check before running a larger live-test scenario.
- If a custom PowerShell WebSocket wrapper behaves unreliably, treat the wrapper as suspect before assuming that Foundry, PF2e, or the module is broken. Use a more reliable CDP client if needed.
- Do not claim that a live test passed unless the scenario was actually executed and its expected runtime state was observed.
- If live testing is unavailable or blocked, report that explicitly instead of presenting static analysis as runtime verification.
- Never modify Foundry LevelDB data directly as a substitute for exercising the normal Foundry/PF2e runtime APIs.
- Before restoring or cleaning LevelDB-backed pack files, or before final Git staging/commit cleanup, fully close Foundry first.

- Errors in the CDP test harness itself (for example JavaScript syntax errors, malformed Runtime.evaluate expressions, or wrapper bugs) are not implementation blockers. Fix the test harness and continue the required live-test automatically unless the error may have modified world data or left runtime state uncertain.

### Autonomous live-test troubleshooting

- Treat live-test automation as an engineering task, not as a single scripted attempt. When a test step fails, diagnose the failure, repair the test path, and continue automatically.
- A failure of one testing technique is not a live-test blocker if another reasonable runtime, UI, API, or temporary test-harness path is available.
- Do not stop for routine test-harness problems such as JavaScript syntax errors, stale CDP targets, WebSocket wrapper failures, inaccessible private module symbols, missing global references, DOM selector changes, or the need to locate a different runtime entry point.
- When a private internal symbol is unavailable from CDP, inspect the module's normal execution path and prefer, in order: the real UI path, an existing public/runtime-accessible function, data already exposed through application/effect/runtime state, or a minimal temporary test bridge.
- A temporary test bridge is allowed when necessary for live validation. It must call the existing implementation rather than duplicate game logic, must be narrowly scoped to testing, and must be removed before the final diff.
- Before reporting a live-test blocker, try all reasonable alternatives available with the current tools. A blocker report must state what approaches were attempted and why each failed.
- Do not send intermediate reports for recoverable test-harness failures. Continue working until the required live scenarios pass or a genuine unrecoverable blocker is reached.

### Autonomous test-fix loop

- Finding a runtime bug in Oleg's QoL during live validation is not a blocker. It is part of the task: diagnose it, fix it, reload Foundry when necessary, and rerun the affected live test.
- Do not stop or report back merely because the current implementation throws an exception, a SocketLib handler is missing, an Effect is incorrect, a hook does not fire, expected state is absent, or another module-owned runtime behavior fails.
- Continue the test -> diagnose -> fix -> reload -> retest cycle autonomously until the required scenarios pass.
- A problem is a blocker only when it cannot reasonably be fixed or worked around within the current repository and available Foundry/CDP tooling. Bugs in code being modified by the current task are never blockers by themselves.
- Do not send intermediate progress reports for recoverable implementation bugs or test-harness problems.
- Before reporting an actual blocker, make multiple reasonable attempts to diagnose and resolve it and state why further progress requires something unavailable outside the current tools or repository.
- Return to the user after live validation succeeds, not after the first failed live-test step.
- Do not return a partial validation report while required live-test scenarios remain unfinished. Passing one scenario or completing static checks does not complete a task whose live validation matrix is still incomplete.