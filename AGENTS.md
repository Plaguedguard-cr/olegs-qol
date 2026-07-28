# Oleg's QoL

This repository contains a custom Foundry VTT module for:

- Foundry VTT 14
- Pathfinder 2e system 8.3.0
- Module ID: olegs-qol
- Current module version: 0.0.37

## Critical constraints

- Do not change the module version from 0.0.37 unless the user explicitly requests it.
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

## Validation

After every JavaScript change:

1. Run:
   node --check scripts/olegs-qol.mjs

2. Confirm module.json still contains:
   "version": "0.0.37"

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
