# Orbiting Runestone: audit PF2e damage pipeline

## Scope and conclusion

This is a **research-only** audit of PF2e `8.4.0` and the current Oleg's QoL
worktree.  It does not implement `Orbiting Runestone`, alter a damage flow, or
change any compendium or actor data.

**Conclusion:** the requested outcome cannot be made fully automatic with the
native PF2e damage pipeline while also preserving all of these guarantees:

1. exact association with one successful Strike;
2. an automatic DC 11 flat check before that Strike's damage is applied;
3. a first-N-points Runestone reduction that preserves each damage type;
4. unchanged native Apply Damage / Shield Block behaviour; and
5. no module-owned reimplementation of PF2e IWR.

PF2e provides the typed roll and the final native application, but no public
intermediate reducer or application identity at the required boundary.  A
complete feature is technically possible only by accepting a private,
version-pinned integration and defining an allocation rule for multi-instance
damage.  That is materially different from delegating the whole operation to
PF2e.

The recommended decision is **partial automation**: automate the successful
Strike marker and the DC 11 check (with an explicit player confirmation before
Apply Damage), keep the normal PF2e Apply Damage and Block controls, and have
the player apply the Runestone reduction manually.  Do not claim exact
automatic absorption until the allocation rule and a private 8.4.0 seam are
explicitly approved.

## Sources inspected

* `A:\Program Files\FoundryVTT-R\Data\systems\pf2e\pf2e.mjs` (PF2e 8.4.0
  production bundle): `DamageRoll`, `DamageInstance`, `applyIWR`,
  `ActorPF2e.applyDamage`, `ActorPF2e.calculateHealthDelta`,
  `applyDamageFromMessage`, and `ChatLogPF2e`.
* `scripts/olegs-qol.mjs`: existing `ActorPF2e.applyDamage` wrapper,
  Oljinex, Cruonign, Germantria, Rehgog/Marssyl message reservations, and the
  SocketLib authority dispatcher.
* `scripts/runesmith/cruonign-iwr-adapter.mjs` and
  `scripts/runesmith/passive-rune-effects.mjs` for the version-pinned IWR and
  Shield Block precedents.

`pf2e.mjs` is the installed production bundle, not a stable public API
surface.  Function and line references below identify the inspected 8.4.0
implementation; they must be re-audited for every PF2e upgrade.

## 1. Exact native Apply Damage path

The normal chat-card route is:

```text
damage card button[data-action="applyDamage"]
  -> ChatLogPF2e.#onClickApplyDamage (pf2e.mjs:54835, 54915)
  -> applyDamageFromMessage (53158)
  -> one selected/target token at a time
  -> targetActor.getContextualClone(...)
  -> contextualClone.applyDamage({...}) (53188)
  -> ActorPF2e.applyDamage (31411)
  -> Actor update + PF2e damage-taken ChatMessage (31488-31575)
```

`applyDamageFromMessage` reads the selected `DamageRoll` from
`message.rolls[rollIndex]`, derives options from
`message.flags.pf2e.context`, resolves ephemeral target effects, then invokes
`applyDamage` on a **contextual clone** of each affected target.  The actual
actor is updated from that clone's method.  This matters for module code: a
wrapper must re-resolve the authoritative actor from the token, as the existing
Oljinex/Germantria wrapper does.

The native call parameters are limited to:

```js
{ damage, token, item, rollOptions, skipIWR, shieldBlockRequest,
  breakdown, notes, outcome, final }
```

There is no `messageId`, `rollIndex`, attack-check ID, or target-selection ID
in that payload.  This is the central missing correlation key for Orbiting
Runestone.

### Native order inside `ActorPF2e.applyDamage`

For ordinary damage (`final !== true` and `skipIWR !== true`), the 8.4.0 code
does the following:

1. `applyIWR(this, damageRoll, rollOptions)` produces `finalDamage` and an IWR
   breakdown (`pf2e.mjs:31419-31423`).
2. Applies recipient `damage-received` synthetic modifiers and damage dice to
   that scalar (`31424-31444`).
3. If the chat Shield Block toggle was selected and the held shield is raised,
   subtracts shield Hardness (`31445-31458`).
4. Applies the target actor's own Hardness to the post-shield scalar
   (`31459-31470`).
5. Passes the remainder to `calculateHealthDelta` (`31471`).
6. `calculateHealthDelta` consumes temporary HP first, then Stamina Points
   when that variant is active, then normal HP (`31692-31721`).
7. Updates shield HP for the Shield Block overflow, updates the actor, creates
   persistent-damage conditions where appropriate, and posts a damage-taken
   chat message (`31478-31575`).

Therefore the actual 8.4.0 order is not simply “Shield Block, then IWR”.  It
is:

```text
typed IWR -> damage-received synthetics -> shield Hardness -> actor Hardness
-> temporary HP -> stamina (if enabled) -> HP update
```

## 2. IWR details and what is retained

`applyIWR` (`pf2e.mjs:30396-30520`) processes every evaluated
`DamageInstance`.  For each affected instance, it checks ordinary immunity,
critical-hit immunity, precision immunity, applicable weakness, and the
highest applicable resistance.  `applyOnce` weaknesses are accumulated and
added once afterwards.  It returns:

```js
{
  finalDamage: number,
  applications: [{ category, type, adjustment, ... }],
  persistent: DamageInstance[]
}
```

The original `DamageRoll` remains available to the caller, including all
instances.  However `applyDamage` immediately converts the IWR result to a
single `finalDamage` scalar before Shield Block and HP handling.  There is no
public callback between an individual instance's IWR result and that scalar.

This also means a post-`calculateHealthDelta` hook sees only a scalar delta;
it cannot reconstruct which types survived IWR, Shield Block, temp HP, or
stamina.

## 3. Native Shield Block, reaction, and shield selection

The chat `Block` control is `ChatLogPF2e.#onClickShieldBlock`
(`pf2e.mjs:55011-55077`).  It:

* gets active selected tokens;
* permits selection among equipped, non-broken, non-destroyed shields when
  there is exactly one target and more than one shield;
* stores the selected `shieldId` in the button DOM; and
* toggles the process-wide `CONFIG.PF2E.chatDamageButtonShieldToggle` flag.

`applyDamageFromMessage` copies that boolean into `shieldBlockRequest`; then
`ActorPF2e.applyDamage` validates raised/not-broken/not-destroyed status,
uses `attributes.shield.hardness`, and subtracts shield HP for the overflow.

The inspected chat path does **not** consume a reaction or an action-frequency
resource.  It is a UI selection for the manually adjudicated Shield Block
reaction.  Consequently Orbiting Runestone can leave this native UI in place,
but must not describe it as a system-enforced reaction-consumption API.

If a module could safely deliver a typed reduced `DamageRoll` to native
`applyDamage`, the native Block control would operate normally on that
remainder.  The difficulty is creating that reduced roll, not preserving the
button.

## 4. DamageRoll representation

PF2e's `DamageRoll` (`pf2e.mjs:1157-1306`) owns an ordered
`instances` collection.  Each `DamageInstance` (`1329-1466`) retains:

* `type` (for example `slashing`, `fire`, `void`);
* `persistent`, `kinds`, and material tags;
* its evaluated `total`;
* `formalDescription` used by IWR predicates;
* `critImmuneTotal`; and
* `componentTotal("precision")` and `componentTotal("splash")`.

Thus a roll such as `10 slashing + 8 fire` is not intrinsically untyped.
Precision, splash, persistent damage, material effects, crit-specific damage,
and rider instances are represented in this structured data.

The important negative finding is that PF2e exposes no public operation like:

```js
damageRoll.reduceFirstPoints(amount, allocationPolicy)
```

`DamageRoll.alter(multiplier, addend)` is not such an operation: for an
evaluated multi-instance roll, its numeric addend is inserted into the **first
instance** (`pf2e.mjs:1296-1328`).  It is unsuitable as a generic Runestone
absorber and would silently impose a first-instance rule.

## 5. Allocation of an absorption across types

For `8 slashing + 8 fire` with a 10-point Runestone, PF2e 8.4.0 has no standard
reducer that answers whether the remainder is `0 slashing + 6 fire`,
`6 slashing + 0 fire`, or a proportional split.  `applyIWR` iterates instances
to calculate IWR, but it does not expose a reusable pre-IWR allocation policy.

Any fully automatic design must first make the following game-rule decision
explicit and test it:

| Candidate policy | Consequence |
| --- | --- |
| DamageRoll instance order | deterministic, but leaks PF2e formula/term order into rules |
| Physical before energy / named priority | custom rules language and edge cases |
| Proportional | requires rounding policy and changes type-specific IWR results |
| Player chooses | preserves types but is no longer fully automatic |

Without this decision, subtracting 10 from the total and passing `6 untyped`
would be incorrect: it loses immunity, weakness, resistance, precision,
splash, persistent, material, and critical semantics.

## 6. Synthetic recipient / pseudo-target audit

No native “damage recipient” or barrier document exists in the inspected 8.4.0
API.  `ActorPF2e.applyDamage` is actor-centric: it reads the recipient's IWR,
shield, hardness, temp HP, stamina, and HP; it then performs embedded-document
and actor updates.  A synthetic actor or clone is therefore not an independent
Runestone recipient by default.

The system does use a contextual clone for the target application, but that
clone intentionally carries the target's defenses.  Oljinex is the existing
safe precedent: it creates another contextual clone solely to alter shield
Hardness for one native application.  It is not a separate object that can
take Runestone HP without inheriting actor data.

Creating a pseudo-actor with no defenses would require constructing and
maintaining private actor data, suppressing its updates/chat/persistent
conditions, and defining how incoming types are forwarded.  It would be a
parallel damage system, not reuse of PF2e's native semantics.

## 7. Comparable PF2e/module mechanisms

* **Temporary HP:** native and safe, but `calculateHealthDelta` consumes it
  after IWR, shield/actor Hardness, and only as an untyped scalar.  It cannot
  implement first-N typed Runestone absorption.
* **Shield Block:** native, but applies only shield Hardness at its fixed
  post-IWR location; it cannot consume a separate Runestone HP pool.
* **Oljinex:** module wrapper changes only contextual shield Hardness before
  calling original `applyDamage`; it proves native Block can remain native,
  but does not solve typed pre-IWR reduction.
* **Cruonign:** retains the real merged DamageInstance, then mirrors the
  version-pinned typed IWR calculation in
  `cruonign-iwr-adapter.mjs` to derive leeching.  It is deliberately limited
  to one void instance and expressly excludes Shield Block, HP updates, and
  healing.  This is evidence that reproducing IWR is an acknowledged narrow
  compatibility seam, not a general API.
* **Germantria:** wraps `calculateHealthDelta` to split the already final
  scalar, then performs a separate final damage application on the source.
  It is necessarily post-IWR/post-Block and cannot model the requested
  Runestone ordering.
* **Eidolon/barrier analogue:** no separate reusable “absorb damage then pass
  typed remainder” mechanism was found in PF2e 8.4.0's installed source.

## 8. Successful Strike -> exact later damage application

PF2e damage-roll messages do contain useful structured context:

* `flags.pf2e.context.type === "damage-roll"`;
* origin actor/item and the target actor/token;
* `outcome` (`success` or `criticalSuccess`);
* roll options, domains, and `flags.pf2e.strike` metadata.

`DamageContext.#findMatchingCheckContext` (`pf2e.mjs:19804-19821`) itself
looks back through the last three chat messages and matches origin, target,
item UUID/slug.  That is a convenience heuristic, not an immutable
attack-to-damage key.

At application time, native `applyDamageFromMessage` does **not** pass that
message ID to `applyDamage`.  It takes whatever selected token(s) the user has
at click time.  A single damage card may be applied to several tokens, and a
player can apply several cards to the same token.  The target recorded when
damage was rolled and the target selected when damage is applied can differ.

The module has a useful related precedent, not a solution: Rehgog/Marssyl
record a source-specific reservation on the successful **attack message** in a
`createChatMessage` hook, keyed by `message.id`, then capture the later
*damage-roll* button to add a temporary native `DamageDice` effect.  It does
not intercept the later native **Apply Damage** card and it does not need to
subtract typed hit points.  It cannot by itself supply Orbiting Runestone's
application identity.

## 9. Flat-check insertion point

There are two observable points, neither supplies the complete requirement by
itself:

1. `createChatMessage` for a successful attack roll can persist a
   source/target/item/outcome marker.  This is how Rehgog/Marssyl observe a
   successful Strike.  It is after the attack message exists, but before a
   player rolls or applies damage.
2. The existing module `ActorPF2e.applyDamage` wrapper is reached before the
   original native damage application.  It could run a DC 11 flat check before
   calling the original method.

The second point lacks `messageId`, `rollIndex`, and attack identity; without a
new private UI interception it can only make a heuristic match against a
pending marker.  That fails the requested exactness under rapid multiple
Strikes, multiple damage cards, alternative targets, reapplications, splash,
or another user's concurrent interaction.

`Hooks.callAll("pf2e.damageRoll", roll)` is too late for a clean identity
bridge: it is emitted by `DamagePF2e.roll` after the damage chat message is
created and provides the `DamageRoll`, not the created message object.

## 10. Destruction timing and concurrency

For an automatic Runestone pool, safe destruction requires a stable
application ID plus an authority-side, idempotent claim/commit sequence:

```text
claim marker + remaining stone HP
  -> determine/check absorption
  -> native damage applies exactly once
  -> commit consumed stone HP / create destruction consequence exactly once
```

The commit must follow the awaited original `applyDamage` call, because only
then did the native actor/shield update actually complete.  But the Runestone
remainder must be chosen *before* that call.  PF2e exposes no transaction that
atomically covers both the unrelated Runestone state and its own actor/shield
updates.  A production implementation would therefore need explicit recovery
for failed native application and simultaneous clicks, and must never use a
client-supplied absorbed amount as authority.

Existing SocketLib authority already has the appropriate dispatcher and
request-ID de-duplication.  A future operation must join that dispatcher,
re-resolve actor/token/message/application on the active GM, validate user
ownership, and persist a stable operation/application ID.  It must not add a
second socket transport or trust an arbitrary client payload.

## 11. Existing Oleg's QoL damage seams and compatibility risks

`scripts/olegs-qol.mjs` already installs one `ActorPF2e.applyDamage` wrapper.
It resolves the authoritative actor, prepares Oljinex/Cruonign/Germantria
contexts, calls the original function once, then processes post-application
behaviour.  A Runestone wrapper must extend this existing wrapper; another
wrapper would create ordering and double-application risk.

Specific risks:

* **Oljinex** creates a contextual clone with higher shield hardness before
  original `applyDamage`.  Runestone must not alter the clone/params in a way
  that bypasses its native Block handling.
* **Cruonign** inspects the real incoming void `DamageInstance` after native
  application and mirrors typed IWR.  Mutating `params.damage` would change
  what Cruonign sees unless a separate immutable raw-roll snapshot is carried.
* **Germantria** instruments `calculateHealthDelta`, the scalar post-IWR
  location.  A Runestone transform before native IWR changes the scalar it
  shares; a post-delta design is too late for Runestone.
* **Temp HP** uses the same final scalar in `calculateHealthDelta`; treating a
  Runestone as temp HP changes the mandated order.
* **Rehgog/Marssyl** show a robust source/message reservation pattern, but
  their capture point is the damage-roll action, not chat Apply Damage.

All four make a generic “just subtract the final HP damage” approach
incorrect.

## 12. Architecture comparison

| Architecture | Native parts preserved | Missing/unsafe behaviour | Assessment |
| --- | --- | --- | --- |
| A. Post-health-delta reduction (Germantria style) | full native IWR, Block, temp HP, stamina | Runestone acts after all defenses; cannot preserve requested order or typed absorption | Reject |
| B. Temp HP / synthetic recipient | native HP calculation only | wrong ordering; no true pseudo-recipient API; synthetic actor inherits or must reimplement defenses | Reject |
| C. Pre-`applyDamage` typed-roll transformation | native IWR, Block, actor Hardness, temp HP/stamina/HP after transform | needs private AST/instance transform and an explicit allocation policy; no application ID in params | Technically possible but version-pinned and not “PF2e does it” |
| D. Intercept native Apply Damage UI and reimplement its caller | can forward selected roll to native `applyDamage` | must replicate private `applyDamageFromMessage`, token/contextual clone selection, Shield Block toggle, and chat behaviour | Higher risk; reject as a first implementation |
| E. Partial/manual Runestone reduction with native Apply/Block | all PF2e damage semantics remain native | user applies the approved reduction after DC check | Recommended now |

Option C is the only route that can place a transformed typed remainder before
native IWR and retain native Shield Block.  It must be explicitly labeled as
an internal PF2e 8.4.0 integration, with a guard that disables it on version
change.  It still cannot meet strict exact Strike-to-Apply identity without an
additional UI seam.

## 13. Direct answers to the decision questions

1. **Can native Apply/Take Damage be used?** Yes, for the final recipient
   application; it is the correct endpoint.
2. **Can native Shield Block remain usable?** Yes.  Its chat toggle and shield
   selection survive if the final native call receives a valid reduced
   `DamageRoll`.
3. **Does that chat control consume a reaction automatically?** No; the
   inspected PF2e 8.4.0 handler only toggles/selects a shield.  Reaction use
   remains a player/GM responsibility.
4. **Can a scalar remainder preserve damage types?** No.
5. **Does PF2e provide a standard multi-component reducer?** No.
6. **Can a synthetic Runestone target be isolated from the Runesmith's
   defenses with a public API?** No.
7. **Can a post-IWR/final-health hook model first-N Runestone absorption?**
   No; it is too late and loses type information.
8. **Can a successful Strike be correlated exactly with later native
   application using current `applyDamage` parameters?** No; those parameters
   omit chat-message and attack IDs.
9. **Can a DC 11 flat check be observed before damage?** Yes, but exact
   one-Strike/one-application automation requires a new correlation/UI seam;
   the safe existing hook only creates a pending marker.
10. **Should full automatic Orbiting Runestone be implemented now?** No,
    unless the project explicitly accepts a fixed allocation policy, a
    version-pinned private PF2e integration, and a larger test/recovery scope.

## Recommendation and next safe step

Adopt the following scope for a first release:

1. On a successful Strike, create a source-specific pending marker using the
   established `createChatMessage`/authority reservation pattern.
2. Run and record the DC 11 flat check for that marker before the player rolls
   or applies damage; do not infer it from an unrelated later damage card.
3. If it succeeds, present a compact reminder with the remaining Runestone HP
   and a clear instruction to reduce the relevant typed damage manually.
4. Keep PF2e's normal damage card, native `Block` selection, IWR, shield,
   temp HP, and actor update untouched.
5. Commit/destroy the Runestone only through existing active-GM authority with
   a stable application/operation ID.

Before considering full automation, obtain two explicit product decisions:

* the required allocation rule for mixed damage; and
* whether it is acceptable to intercept/replace a private PF2e 8.4.0
  Apply-Damage boundary and pin the feature to that system version.

Then prototype only the narrow transformed-`DamageRoll` option in an isolated
test world, with cases for: multiple types, weakness/resistance/immunity,
critical, precision, splash, persistent, material effects, raised/broken/
destroyed shields, temp HP, stamina, simultaneous applications, multiple
Runesmiths, and failure/reload recovery.  No live damage was applied during
this audit.
