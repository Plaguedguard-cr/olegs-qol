# Orbiting Runestone: Strike -> Damage Roll -> Apply Damage correlation audit

## Scope

This document is a **research-only** audit of the installed PF2e `8.4.0` and
the current Oleg's QoL worktree.  It does not implement Orbiting Runestone,
modify runtime code, mutate world data, or replace a live PF2e control.

It answers a narrower question than
`ORBITING-RUNESTONE-DAMAGE-AUDIT.md`: can a module carry the identity of a
specific successful Strike through a native damage-roll message to a specific
native Apply Damage click, without copying `applyDamageFromMessage` or
replacing PF2e's Block UI?

**Answer:** yes, for the normal Strike -> Roll Damage -> Apply Damage flow,
with a small two-stage, PF2e-8.4.0-pinned bridge.  It requires one capture
handler on the native Strike **Roll Damage** button to add a stable operation
roll option, and one passive capture handler on the native **Apply Damage**
button to tag the exact `DamageRoll` object that PF2e will forward.  The
existing Oleg's QoL `ActorPF2e.applyDamage` wrapper can then consume that
object-local context for the one exact target token.  Native target resolution,
contextual cloning, `applyDamageFromMessage`, Shield Block selection, and the
native `applyDamage` call remain in charge.

This solves correlation only.  It does not remove the separate requirement to
define a type-preserving Runestone absorption policy, documented in the damage
pipeline audit.

## Sources inspected

| Source | Relevant implementation |
| --- | --- |
| `A:\Program Files\FoundryVTT-R\Data\systems\pf2e\pf2e.mjs` | `ChatCards`, `DamageContext`, `DamagePF2e.roll`, `ChatLogPF2e`, `applyDamageFromMessage`, `ActorPF2e.applyDamage`, `DamageRoll.alter` |
| `scripts/olegs-qol.mjs` | current single `applyDamage` wrapper; Rehgog/Marssyl successful-Strike reservations and capture handler |
| `scripts/authority/socketlib-authority.mjs` | existing active-GM authority dispatcher, source validation, in-flight and completed-request de-duplication |

The PF2e source is the compiled 8.4.0 production bundle, not a public
compatibility promise.  All `pf2e.mjs` line numbers below identify the audited
version and must be rechecked after an upgrade.

## 1. PF2e message map: Strike -> Damage Roll

### Attack-roll ChatMessage

A normal Strike produces a ChatMessage with structured PF2e data.  The
relevant fields are:

```js
message.id
message.flags.pf2e.context = {
  type: "attack-roll",
  action: "strike",
  identifier,       // itemId.slug.melee|ranged
  origin: { actor, token, item, ... },
  target: { actor, token, ... },
  outcome,          // success | criticalSuccess | failure | criticalFailure
  domains, options, mapIncreases, ...
}
message.flags.pf2e.origin
message._attack      // resolved prepared Strike when available
message._strike
message.target       // resolves the target token/actor from the context
```

The native `ChatMessagePF2e._attack` resolver uses structured origin/context
and the `identifier`; it does not match a localized chat title
(`pf2e.mjs:28661-28695`).  The existing Rehgog/Marssyl code uses the same
stable fields and has additional support for virtual unarmed strikes through
`message._attack` / `actor.system.actions`.

The narrow hook for a successful Strike is the Foundry
`createChatMessage(message, options, userId)` hook.  Existing
`processNextStrikeEffectAttackMessage` already demonstrates the pattern:

1. require `context.type === "attack-roll"` and `context.action === "strike"`;
2. require the message author/local triggering user identity;
3. resolve the defender from `message.target` / `context.target`;
4. resolve the prepared Strike/item from `message._attack` and structured
   identifier; and
5. send `message.id` to the active-GM authority for revalidation and a
   source-specific reservation.

For Orbiting Runestone the pending record should be created only after the
authority verifies `outcome` is `success` or `criticalSuccess`, that the
defender token is the Runesmith with the live Runestone application, and that
the message's attacker/item/target fields agree.  It should receive its own
random `pendingStrikeId`; the chat message ID is the permanent source reference
for that record, not a display name.

### Damage-roll ChatMessage

The native damage button is handled by `ChatCards.#onClickButton`
(`pf2e.mjs:28336-28415`).  For a Strike it reconstructs the prepared action
from the **attack message** and calls one of these native methods:

```js
message._attack.damage({
  event, altUsage, mapIncreases,
  checkContext: message.flags.pf2e.context,
  target: message.target?.token?.object,
})

// or, for a critical result:
message._attack.critical(sameContext)
```

`createDamageRollFunctions` passes the `checkContext` into `DamageContext`
(`20253-20302`).  `DamageContext.#findMatchingCheckContext` exists only as a
fallback when no check context is supplied: it searches the last three
messages in reverse and compares actor, target token, item UUID, slug, and
melee/ranged mode (`19804-19821`).  It is not an identity relation and must
not be used as the Orbiting Runestone bridge.

`DamagePF2e.roll` creates the damage message and serializes this data into
`flags.pf2e.context` (`18027-18184`):

```js
{
  type: "damage-roll",
  sourceType: "attack",
  target: { actor: targetActorUuid, token: targetTokenUuid },
  domains, options, mapIncreases,
  outcome, unadjustedOutcome,
  // plus flags.pf2e.origin and flags.pf2e.strike
}
```

The damage message has origin/item/target/outcome overlap with the attack
message, but PF2e does **not** serialize `attackMessageId`, a check-roll ID, or
`checkContext` into the damage message.  Thus PF2e's own data alone provides
no direct attack-message reference.

## 2. Why tuple matching is not sufficient

Matching `(attacker, item UUID, target token, outcome)` is better than text,
but it is still a heuristic.  It fails to distinguish these legal sequences:

* two successful Strikes with the same weapon against the same token before
  either damage roll;
* the player creates damage for the first Strike only after making the second;
* two identical prepared/virtual weapons with the same displayed name;
* a damage card created, discarded, and rolled again; and
* timing overlap while a damage modifier dialog is open.

The `last three messages` fallback has exactly this limitation.  Its window
and ordering are implementation details; a later attack, another user's chat
activity, or delayed damage changes its result.  It is useful to PF2e as a
best-effort convenience, but is not acceptable for consumption of a
source-specific Runestone pool.

No localized text is needed by the proposed bridge.

## 3. Recommended correlation bridge

### 3.1 Persist a source-specific pending Strike

On `createChatMessage` of the successful attack message, request an existing
active-GM authority operation that creates a record such as:

```js
{
  pendingStrikeId,
  attackMessageId,
  attackerActorUuid,
  attackerTokenUuid,
  strikeItemUuidOrId,
  identifier,
  targetActorUuid,
  targetTokenUuid,
  outcome,
  runesmithActorUuid,
  runestoneApplicationId,
  state: "ready"
}
```

The authority should persist it with the Runestone application/effect or a
source-owned operation store, not in a client-only map.  Rehgog/Marssyl
reservations on the attack message are the closest existing lifecycle pattern.

### 3.2 Capture native Strike **Roll Damage** and inject an operation option

At `renderChatMessageHTML` for that specific attack message, add a
capture-phase listener to its native
`button[data-action="strike-damage"]` / critical equivalent.  The listener
must be keyed by the persisted `pendingStrikeId`, not by a name or recent
message scan.

It needs to prevent the original *Strike damage-roll* click handler and invoke
the same native prepared Strike method with the same native arguments, plus
one opaque option:

```js
const operationId = foundry.utils.randomID();
await message._attack[method]({
  event,
  altUsage: context.altUsage ?? null,
  mapIncreases: validMapIncrease,
  checkContext: context,
  target: message.target?.token?.object ?? null,
  options: [`olegs-qol:orbiting-runestone:${operationId}`],
});
```

This is not a replacement damage UI or a reimplementation of a damage roll.
It is the same narrow Rehgog/Marssyl capture pattern, and it calls the same
native `message._attack.damage` / `.critical` method that `ChatCards` would
have called.  It preserves PF2e's damage dialog, modifiers, outcomes, roll
construction, and chat-card presentation.

This particular option is carried by `createDamageRollFunctions` into the
native `DamageContext`, then by `DamagePF2e.roll` into the persisted
`flags.pf2e.context.options` array.  On `preCreateChatMessage`, the module can
also stamp an explicit module flag containing `operationId` after verifying
that exact option; that flag is convenient but not essential because the
option itself is already saved in the damage message.

The result is a direct stable bridge:

```text
attackMessageId --authority--> pendingStrikeId
  --captured native Roll Damage--> operationId in PF2e damage context options
  --damageMessageId / rollIndex--> native Apply Damage click
```

No “latest matching Strike” query participates after the option is injected.

### 3.3 Observe, do not replace, native Apply Damage

The normal damage application is:

```text
ChatLogPF2e.#onClickApplyDamage
  -> applyDamageFromMessage
  -> contextual clone per selected token
  -> ActorPF2e.applyDamage
```

`applyDamageFromMessage` (`53158-53207`) receives the source message and
roll index, determines the selected token(s), computes `roll.alter(multiplier,
addend)`, and invokes `applyDamage` for each token.  It does not accept an
extra context argument.

A module listener on the exact native `.damage-application` control can run in
the DOM capture phase before the existing non-capture/bubbling action handler.
It reads:

* the containing `data-message-id`;
* PF2e's `data-roll-index` (assigned during message render at `28740-28744`);
* `message.rolls[rollIndex]`;
* the persisted operation option/module flag; and
* the original pending record's target token UUID.

It must then let the event continue normally.  It must not call
`preventDefault`, `stopPropagation`, or copy `applyDamageFromMessage`.

### 3.4 Carry that exact click into the existing applyDamage wrapper

The application wrapper receives the same `DamageRoll` object in
`params.damage`, but not a message ID.  The narrow bridge is an ephemeral
object-local association:

```text
Apply Damage capture
  -> tag the exact outgoing DamageRoll object with an unenumerable Symbol
     or record it in a WeakMap
  -> native applyDamageFromMessage continues
  -> existing Oleg's QoL applyDamage wrapper reads that WeakMap/Symbol
  -> only acts if params.token.uuid === pending.targetTokenUuid
```

For ordinary **Apply Damage** (multiplier `1`, addend `0`), PF2e's
`DamageRoll.alter(1, 0)` returns the original evaluated roll (`1294-1328`), so
the capture listener can associate `message.rolls[rollIndex]` directly.

For half/double/addend controls, `alter` produces another `DamageRoll`.  A
complete bridge should use a one-shot wrapper on that **one roll instance's**
`alter` method: call the original, place the Symbol/WeakMap association on the
exact returned object, restore the original method immediately, and allow
native code to proceed.  This is only object tagging; it does not choose
targets, calculate IWR, or reproduce `applyDamageFromMessage`.

The existing wrapper can now resolve the authoritative target from
`params.token`, compare its token UUID with the pending record, and either:

* invoke the Runestone authority claim/transform only for the exact Runesmith;
  or
* call the original PF2e method untouched for every other actor.

The association is local to the client where the native Apply click and native
`applyDamage` execute.  The persistent operation/pending state remains
authority-side.  This split is intentional: opaque JavaScript object identity
cannot cross clients, while source-specific resource consumption must not
trust a client.

## 4. Native Apply Damage interception options

| Option | Result | Risk / decision |
| --- | --- | --- |
| A. Capture-phase DOM listener on native controls | Reads message, roll index, and tags the outgoing roll while event continues to PF2e | Best Apply seam in 8.4.0. DOM/private, but no copied target or Block logic. Must bind once per rendered card and guard version. |
| B. Wrap exact PF2e Apply click handler | Could receive event/button and call original | Private handler is not a supported public extension point; unnecessary for normal buttons. Use only if PF2e changes event dispatch or context-menu parity is required. |
| C. Hook before `ActorPF2e.applyDamage` | Existing module wrapper is reached before original damage application | Insufficient by itself: no message ID / roll index / attack ID. It is the consumer, not the source of correlation. |
| D. `createChatMessage` / `pf2e.damageRoll` hooks only | Can observe attack and damage messages | Insufficient for identical repeated Strikes because PF2e does not include the attack message ID on the damage message. |
| E. Replace/copy `applyDamageFromMessage` | Technically possible | Reject: it duplicates selected-token, contextual-clone, ephemeral-effect, roll-alter, Block, and future PF2e maintenance behavior. |

The same capture technique is already used by Rehgog/Marssyl for the native
Strike damage button.  In PF2e 8.4.0 `ChatCards.listen` registers an ordinary
non-capture click listener (`28336-28343`); a module listener registered with
`{ capture: true }` observes the event before that native callback.  This is a
DOM dependency, not a Foundry/PF2e public hook.

## 5. Multiple targets and repeated application

### One damage card, many selected tokens

PF2e supports this.  `applyDamageFromMessage` loops over normalized selected
tokens and invokes `applyDamage` separately for every token (`53179-53197`).
The proposed tag is shared by those calls, but the pending record contains the
exact `targetTokenUuid` from the original Strike.  The wrapper compares
`params.token.uuid` before doing anything.

Consequences:

* a damage card applied to the original Runesmith and other selected actors
  triggers Runestone only for that Runesmith token;
* a card applied only to an unrelated token cannot consume the Runesmith's
  pending Strike; and
* two Runesmiths remain independent because the authority claim also requires
  `runesmithActorUuid` and `runestoneApplicationId`.

If a token was deleted/replaced or the recorded target is not among the
selected targets, the fail-safe is native unmodified damage.  Do not fall back
to an actor-name or “same actor somewhere else” match.

### Applying the same card twice

PF2e has no unique native application ID.  The module must supply one
idempotency key at authority level, for example:

```text
pendingStrikeId : damageMessageId : rollIndex : targetTokenUuid
```

The first valid claim atomically moves the record from `ready` to `processing`
and later to `consumed`/`resolved`.  A second click on the same card/target
must receive `already-consumed` and pass through to native PF2e damage without
another Runestone reduction.  It must never subtract Runestone HP twice.

If a player rolls damage twice from the same successful Strike but applies only
one card, each damage card can carry a distinct `operationId` referring to the
same `pendingStrikeId`.  Authority consumption is still by the pending Strike
and target, so the first one actually applied is the only one that can use the
Runestone.  This is deterministic and requires no “first rolled card” guess.

## 6. State, cancellation, and authority design

### Persistent authority record

The active GM must own the source of truth.  A future authority handler should
validate, on every claim:

* sender is active and owns the relevant actor as required by the existing
  authority policy;
* attack and damage messages exist and match the saved IDs/options;
* `flags.pf2e.context.type` values are `attack-roll` / `damage-roll`;
* the source/target token UUIDs, item/identifier, success outcome, and
  Runestone application still match;
* the specified target token is the Runesmith that owns the application; and
* the state/key is not already processing or consumed.

Use the existing SocketLib dispatcher and request-ID cache.  Do not create a
second transport or accept `absorbedDamage`, a target UUID, or a pending ID
from the client without re-resolving it.

### Client-local operation context

The Symbol/WeakMap association exists only long enough to bridge one native
click into the local `applyDamage` wrapper.  It should be removed in a
`finally` path after the wrapper has handed off/finished the claim.  A bounded
timeout is a backstop for a cancelled native handler or an exception; it is
not source of truth and must never later match another roll by formula/text.

If the authoritative claim fails, the wrapper calls the original native
`applyDamage` with untouched parameters.  If the claim succeeds but native
application throws, authority requires an explicit `abort`/recovery state so a
Runestone point is not silently consumed.  The final resource commit and
destruction logic remain a separate, post-native-application transaction.

### Multiplayer matrix

| Scenario | Safe behaviour |
| --- | --- |
| Target owner clicks Apply Damage | Local capture tags its local roll; wrapper asks active GM to claim; native call remains local. |
| GM clicks Apply Damage | Same flow entirely on GM client; authority still uses the same key. |
| Two users apply different cards | Separate local roll objects and separate operation IDs; authority records are independent. |
| Two users click the same card/target | Both may reach native Apply, but only one authority claim can acquire the pending key; no double Runestone consumption. |
| Two Runesmiths have Runestone | Stable application/source actor IDs isolate records. |
| Same card targets several actors | Wrapper's exact token UUID comparison limits intervention to the recorded Runesmith token. |

Native actor-update permission remains PF2e/Foundry's responsibility.  The
Runestone authority check must not be mistaken for permission to apply damage
to an unowned actor.

## 7. Native Block compatibility

The proposed Apply capture listener observes and tags the roll, then permits
PF2e to run normally.  It does not alter:

* the `Block` toggle;
* selected shield UI;
* `CONFIG.PF2E.chatDamageButtonShieldToggle`;
* `shieldBlockRequest`; or
* `ActorPF2e.applyDamage`'s shield Hardness and shield-HP work.

The existing apply wrapper sees the original `params.shieldBlockRequest` from
the native call.  Any future Runestone typed-roll transform must preserve that
parameter and call the existing original application exactly once.

This is materially safer than copying `applyDamageFromMessage`, whose current
implementation owns those details.

## 8. Version-risk classification and fail-safe

| Seam | Classification | Upgrade risk |
| --- | --- | --- |
| `createChatMessage`, `preCreateChatMessage`, `renderChatMessageHTML` | Foundry hooks | Low to medium; hook payload/HTML timing still needs smoke test |
| SocketLib authority dispatcher | module-owned infrastructure | Low, reuse existing validation/de-duplication |
| `flags.pf2e.context`/`origin`/`strike` | PF2e structured data, not a documented external contract | Medium |
| `ChatCards` Strike damage path / `message._attack` | PF2e implementation | Medium-high |
| `.damage-application`, `data-roll-index`, capture-phase event order | DOM dependency | High |
| `DamageRoll.alter` one-shot tagging | PF2e implementation method | High |
| `ActorPF2e.applyDamage` wrapper | already used by module, PF2e internal | Medium-high |

Use a hard feature guard:

```js
game.system?.id === "pf2e" && game.system?.version === "8.4.0"
```

On a mismatch or any validation failure, do not attempt a heuristic.  Leave
the native damage UI and `applyDamage` flow untouched, log a single
developer-facing compatibility warning, and fall back to the manual rule.

## 9. Complexity assessment

**High, but not excessive for the feat if full automation is a product goal.**

The bridge itself is a small amount of code, and it avoids the much larger risk
of copying `applyDamageFromMessage`.  The complexity comes from the necessary
state machine and test matrix:

* authority-side pending/processing/consumed/abort states;
* exact operation IDs across attack and damage messages;
* a capture-phase DOM seam at both native buttons;
* an object-local bridge into the one existing `applyDamage` wrapper;
* multi-target and repeat-click idempotency; and
* version guards and a manual fail-safe.

It is not “excessive” in the sense of requiring a separate damage engine or
replacement Block UI.  It is, however, too complex to implement as an
unvalidated convenience patch: runtime tests against real PF2e chat cards are
mandatory.

## 10. Required live test matrix before implementation is accepted

1. Success and Critical Success each create distinct pending records and
   propagate the right operation ID into their damage messages.
2. Two same-weapon Strikes against the same Runesmith before damage rolls;
   roll/apply the first after the second and prove each message retains its own
   source ID.
3. Two identical weapons, two attackers, and two Runesmiths.
4. Damage rolled twice from one attack; apply only the second card.
5. One damage card applied to several selected tokens, including and excluding
   the recorded Runesmith.
6. Full, half, double, and Shift-adjusted Apply Damage controls; verify the
   actual altered roll passed to `applyDamage` retains the bridge tag.
7. Native Block toggle, multiple shield selection, raised/unraised/broken
   shield, and normal target resolution.
8. Repeated Apply on the same card from one client and concurrent clicks from
   two clients; prove exactly one authority claim consumes the pending Strike.
9. Damage-roll dialog cancellation, native `applyDamage` exception, reload,
   and stale-operation cleanup.
10. Existing Oljinex, Cruonign, Germantria, Rehgog, and Marssyl flows retain
    their current exactly-once behaviour.

## 11. Final recommendation

1. **Can one successful Strike be reliably connected to one native Apply
   Damage?** Yes, with the operation-ID bridge described above.
2. **Can this be done without textual heuristics?** Yes.  Use chat message
   IDs, actor/token/item UUIDs, `pendingStrikeId`, and an opaque operation
   option persisted in structured PF2e context.
3. **Can native Apply Damage and Block remain practically untouched?** Yes.
   The Apply handler continues unchanged; the module only observes its click
   and tags the native outgoing roll.  Block remains wholly PF2e-owned.
4. **What is the best seam?** Capture the native Strike Roll Damage control to
   inject the operation option, then capture native Apply Damage passively and
   consume it in the existing `ActorPF2e.applyDamage` wrapper.
5. **Is private PF2e integration required?** Yes: `ChatCards`, message DOM,
   `data-roll-index`, and `DamageRoll.alter` are 8.4.0 implementation seams.
6. **What is the update risk?** Medium-high, controlled by a strict 8.4.0
   guard, smoke tests, and a safe manual fallback.
7. **What is the implementation complexity?** High, chiefly because of
   authority/idempotency and live regression coverage, not because native
   damage logic must be duplicated.
8. **Is the integration worth doing for Orbiting Runestone?** Conditionally
   yes.  It can provide a genuinely good automatic UX while preserving native
   damage and Block behaviour.  Proceed only together with the separately
   approved typed-damage absorption policy and the full live test matrix; do
   not implement a heuristic-only version.
