# Oleg's QoL

This repository contains a custom Foundry VTT module for:

- Foundry VTT 14
- Pathfinder 2e system 8.3.0
- Module ID: olegs-qol
- Current module version: 0.0.39

## Critical constraints

- Do not change the module version from 0.0.39 unless the user explicitly requests it.
- Do not remove or rename existing functionality while adding a feature.
- Preserve backward compatibility with the current world and compendiums.
- Do not automatically create world macros.
- Do not expose hidden NPC information to players.
- Actions affecting actors not owned by a player must be handled by the active GM.
- Prefer official PF2e and Foundry APIs over manually reproducing system behavior.
- Treat Trip as the official Pathfinder 2e action “Опрокинуть”.
- Shove, Disarm, Reposition, damage, conditions, and immunity checks are tabletop game mechanics.

## Compendiums

Keep both compendiums inside the single top-level folder:

- Oleg's QoL
  - Oleg's QoL Effects
  - Oleg's QoL Macros

Do not create a separate top-level macro folder.

## Bloodspray Curse

- Preserve the manual Bloodspray Curse compendium effect as a fallback.
- Do not change its manual configuration dialog unless explicitly requested.
- Automatic saving-throw processing must react only to a save linked to a specific Bloodspray Curse spell-cast message.
- Critical Success: no effect.
- Success: normal Bloodspray Curse effect.
- Failure and Critical Failure: persistent bleed version.
- Determine spell rank from the actual cast message.
- Heightened (+2) scaling:
  - ranks 4–5: 2d6
  - ranks 6–7: 3d6
  - ranks 8–9: 4d6
  - rank 10: 5d6

## Telekinetic Maneuver

- Trigger from the spell Cast action, not from a separate macro.
- Require exactly one controlled caster token and exactly one target.
- Use the spell attack statistic instead of Athletics.
- Allow manual MAP selection before maneuver selection.
- Support Disarm, Shove, Reposition, and Trip.
- Check PF2e condition immunities before applying Prone or Off-Guard.
- Reposition must not apply automatic conditions.
- Trip Critical Success deals 1d6 bludgeoning damage.

## Oracular Warning

- The macro remains in Oleg's QoL Macros.
- Check that the actor has the Oracular Warning feat.
- Cursebound maximum:
  - levels 1–10: 2
  - levels 11–16: 3
  - levels 17+: 4
- Apply Effect: Oracular Warning to the caster and Alliance: Party tokens within 20 feet.
- Alliance: Opposition tokens are not recipients.
- Check walls where the Foundry API permits it.

## Whispers of Weakness

- Preserve feat checks, range checks, immunity, hidden target data protection, and Cursebound handling.
- Do not show a separate successful-application notification.
- Do not reveal the target name in notifications, chat output, or immunity descriptions.

## Strategic Assessment

- Trigger passively after a successful Strike that used the Devising a Stratagem result.
- Open the category-selection window only for the active GM.
- Random creates one public result; Choose Manually and all cancellation paths create no chat message.
- Track immunity by the Investigator actor and the specific target token.
- Keep its pending and processed guards independent from Shared Stratagem.
- Allow Strategic Assessment and Shared Stratagem to react independently to the same Strike.

## Validation

After every JavaScript change:

1. Run:
   node --check scripts/olegs-qol.mjs

2. Confirm module.json still contains:
   "version": "0.0.39"

3. Review the complete Git diff.

4. Do not claim the module was tested inside Foundry unless it was actually tested there.

5. Report assumptions about undocumented or uncertain PF2e APIs.

## Verified behavior

Bloodspray Curse automatic saving-throw processing has been manually tested in Foundry VTT 14 with PF2e 8.3.0.

Verified:
- Critical Success;
- Success;
- Failure;
- Critical Failure;
- spell ranks 4 through 10;
- correct Heightened (+2) scaling.

Do not refactor or tighten Bloodspray Curse recognition without an explicit request and a new live Foundry test.
## Skill Notebook Automated

- Skill Notebook Automated is separate from the manual Skill Notebook.
- Its data is stored in `flags.olegs-qol.skillNotebookAutomated`.
- Progress Notebook Automated is separate from the manual Skill Notebook.
- Itsion uses explicit rank-change points with inheritance between them.
- Missing rank points mean inheritance; before the first point the effective rank is Untrained.
- Explicit Untrained is a real rank change and is not the same as inheritance.
- No class-based level restrictions are enforced. Early Expert, Master, or Legendary ranks are allowed.
- Editing Notebook history recalculates the effective rank at the actor's current level and synchronizes it to the character sheet.
- External changes made directly in the character sheet have priority and are recorded as a rank-change point at the actor's current level.
- Character-sheet changes must be tracked even while the Automated Notebook window is closed.
- Synchronization must prevent recursive Notebook → actor → hook → Notebook update loops.
- Lore rows are linked to Lore Items by stable Item ID or UUID, not only by name.
- Reset clears manually recorded progression but must not remove feats, Rule Elements, Lore Items, Lore names, or Notes.
- Automatically granted effective ranks from PF2e must not be treated as failed reset operations.
- The ordinary Skill Notebook must not be functionally changed while working on Skill Notebook Automated.

## Strategic Assessment

- Strategic Assessment is passive automation and does not use a macro.
- It triggers independently from Shared Stratagem; both may trigger from the same qualifying Strike.
- It uses the same confirmed detection of a successful Strike with Devising a Stratagem, but has separate pending and processed guards.
- The selection window and creature data are GM-only.
- Random publishes exactly one result publicly in chat.
- The public message must not contain the target's name or any numeric statistic values.
- Choose Manually, Cancel, window close, and Escape do not create a ChatMessage.
- Immunity is represented by a programmatically created Effect, not a compendium effect.
- Immunity is specific to the pair `sourceActorUuid + targetTokenUuid`.
- Different Investigators and different tokens of the same linked actor are treated separately.
- The immunity effect uses `assets/strategic-assessment-immunity.svg`.
- Its icon is visible in the actor's effect list but hidden from token status icons.
- Original module SVG assets must follow the visual style of the existing Oleg's QoL icon set.

## Shared automation safeguards

- Passive automations must not block one another through shared early returns or shared guards.
- Errors or cancellation in one automation must not prevent another valid automation from resolving.
- Hooks and socket handlers must be registered exactly once.
- User-facing Russian changes must always receive equivalent English localization with matching keys and placeholders.