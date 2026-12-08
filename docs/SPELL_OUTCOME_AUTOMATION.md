# Spell outcome automation

Confirmed supported casts store their rolled amounts and selected targets with the
caster's existing play state. This write also spends the spell resource. Requests
survive reloads and reach the room DM through the compact Spell results panel.

The DM confirms attack hits, critical hits, or saving-throw results and applies the
results once. HP, temporary HP absorption, concentration checks, conditions, and
the completed-cast marker commit in one transaction. Retrying cannot apply the same
saved cast twice. Missing or relinked targets and changed maps/floors abort the
operation. Players can submit casts but cannot apply other actors' HP or effects.

Known exact damage resistances, vulnerabilities, damage immunities, and condition
immunities are honored. The DM can also specify damage adjustments or condition
immunity when a conditional rule is not present in the saved statistics. Rolls
are retained; changing a result or retrying does not reroll amounts.

Conditions use the existing effects system, including its turn and world-time
expiry, modifiers, and visuals. Linked actors retain condition-source maps so
another token for the actor cannot bypass incapacitation. Concentration effects
belong to a particular concentration instance, including same-spell recasts.
Restoration removes the chosen condition without removing unrelated conditions.
Recorded repeat saves use the shared saving-throw engine; legacy/untracked opportunities need explicit DM review. Spell timing metadata is stored in the existing `timing` map,
so no production permission-rule change is needed.

## Next-save rider presets — development, not published

Custom immediate-damage presets can declare one bounded saving-throw die that is consumed by the next matching save before the end of the caster's next turn. The profile requires an explicit consumption version, matching hit/save trigger and source-turn ending. A declared ability narrows which save consumes it. The cast declares the schema-4 capability `rider-save-consumption-v1`; older resolvers reject unfamiliar semantics. Character and monster payment validate the captured rider against the original profile. No canonical recipe is enabled by this change: Mind Sliver remains manual, and catalog coverage stays at 74 supported recipes out of 368 spells.

The effect stores its caster actor and turn anchor, including when another token for that actor is in initiative. Casting during the caster's own turn retains the effect through that turn and ends it after the next one; off-turn casts use the next caster ending. Unrelated summon turns do not shorten it. Untracked combat declarations require DM resolution rather than an invented ending. Outside combat the existing six-campaign-second fallback is explicit. Already expired secondary effects do not return when delayed damage is applied; results explain their omission. Missing or malformed saved source-turn metadata requires review before a save can consume the effect. Private equivalence and remaining older-client paths still prevent enabling canonical Mind Sliver.

Applying spell results now uses the existing revision-aware transaction helper. A permission-shaped race is retried only after fresh reads prove a captured actor revision changed, the same DM remains in control, and scope is unchanged. Competing DM clients recover the recorded result rather than applying HP/effects twice. Separately arriving actor-turn-clock revisions now trigger normal effect expiration and cleanup; they do not depend on a simultaneous initiative or world-time change.

Local verification: full project checks and Pages build; 209 focused checks including nine next-save preset models; all 194 spell permission/concurrency cases including four new application/expiration/identity cases; all nineteen combined spell UI journeys, including desktop/phone custom-cantrip-to-concentration flows, reload, consumption and source-turn expiration; and a read-only 129-file/runtime probe. Hosted checks and publication verification remain required. No production rules, data or dependencies changed. All sixteen roadmap requirements remain open.

## Recorded concentration saves — development, not published

Concentration checks now retain a stable identity for each damage source. The public shared flow rolls current CON statistics, current conditions, and eligible extra dice; a saved transformation supplies its current physical statistics. A passed save advances only the first pending check. Failure ends that concentration instance and clears its remaining checks. The roll, original-actor history, one-use effect consumption, alias cleanup, and DM-only room receipt commit together. Reloads and competing clients retain one result. Persistent Bless/Bane effects remain active. Voluntary concentration ending does not consume a next-save effect.

Player sheets request a DM save instead of declaring success/failure. The DM resolves it in Spell results. Player-entered damage, legacy queues and missing concentration-instance timestamps need explicit DM review. Unknown CON bonuses require confirmation, while a known current bonus cannot silently be replaced. A DM can explicitly select a situational advantage/disadvantage mode and add a numeric bonus/penalty with a required reason; both choices are recorded without replacing the current base statistics. This is not automatic detection of every feat, aura or attacker-specific concentration rule. Public monster concentration controls open the same flow. Private concentration saves retain their existing DM-managed workflow; private equivalence remains open and no private facts are copied into shared receipts.

Monster spell-state edits preserve repeat-save and concentration-save histories, queue identities and sequence. Older single-check fields remain readable. Malformed/duplicate queues, stale spells/checks, unknown next-save versions, incapacitation, and changed form links require review before rolling or consuming effects. Recent history is bounded; a durable full-session ledger and correction interface remain open. Canonical Mind Sliver is still manual pending source-turn expiry, private and older-client coverage. No new recipe is enabled: the catalog remains 74 supported result recipes out of 368 categorized spells. All sixteen roadmap requirements remain open. No production rules, data or dependencies changed.

Local checks: full project checks and Pages build; 200 focused model checks including thirteen concentration cases; all 190 spell permission/concurrency cases including eleven new concentration cases; all seventeen combined spell UI journeys including the existing public monster flow, desktop/phone Bless-to-damage-to-save reload journeys and a separate player/DM request-and-confirm journey; a read-only 129-file/runtime probe. Final hosted checks, publication and independent runtime verification remain required.

## Verified release baseline

PR 99 is published at 61e67b7bf6e27846032768baf97dcb477e8fd467: 49 deployed checks and an independent 120-file/runtime probe passed. PR 103 is published at bc970baa4b9dcc6b74f098974b7913ea478d277a: all source gates, 49 deployed checks and an independent 126-file/runtime probe passed. It includes movement-gated Lightning Lure damage, trusted ordinary/damage/repeat saving throws, one-use consumption and form-aware condition saves. This release record supersedes the older development-stage labels below. PR 104 external-save outcomes are published at 33b7756c93ec4d26775136fca8f78f0ff66d9005: both exact-head source runs and main run 47756943048 passed, deploy job 146428600399 finished with all 49 deployed checks (4.7 minutes), and an independent 127-file/runtime probe passed. PR 105 concentration saves passed both exact-head source runs and merged at df7fae109651ab71a0e97f400469336e06ab7e11. Its main run 47760237990 and deployment/live verification remain pending.

## External saving-throw outcomes — development, not published

Applying a DM-supplied saving-throw outcome now prepares an explicitly external result and matching DM room receipt in the same transaction as damage and one-use effect cleanup. Extra-die/next-save effects require acknowledgment. Automatic failure consumes eligible one-use effects without rolling an unused die; a DM override still requires a reason and acknowledgment of those effects. No d20, total, bonus or unknown DC is invented. The saved result retains the supplied outcome and explanatory notes, and display labels identify it as DM-provided.

Skipped or excluded targets do not consume effects. An HP or target validation failure rolls back the receipt and consumption together. Overlapping aliases lose the consumed index, and repeated or competing applications retain one result. Older recorded rolls can be attested when the DM applies them without changing their dice; ambiguous older rolls with preceding next-save effects require review. Effects added after an older roll remain active. Private source/target facts are rejected from this shared receipt path. This batch does not provide replacement rolls or a full correction interface. Changed creature types with an already-recorded save and an active next-save effect require DM review; an older roll is not silently treated as a new save. Local checks pass: full project checks and Pages build; 187 focused models including ten new external-save cases; all 179 permission/concurrency cases; all thirteen combined ordinary, repeat, damage-triggered, external and Lightning Lure UI journeys; and a read-only 127-file/runtime probe. Hosted checks and live verification remain required.

Canonical Mind Sliver remains manual while concentration, source-turn expiry, private equivalence and older-client coverage remain unfinished. No new recipe is enabled by this batch; all sixteen roadmap requirements remain open. No production rules, data or dependencies changed.

## Recorded repeat saves — development, not published

Repeat saving throws now roll current statistics, conditions and extra dice through the shared saving-throw engine. A versioned schedule is captured when the condition is applied. Public combat saves wait for an actual completed turn of the affected actor, including a different initiative token for that actor. A failed save advances one opportunity and consumes eligible one-use effects; success removes only the affected condition and dependencies. The DM room receipt, original-actor history, condition result and effect cleanup commit once across competing clients. Reloading retains the same roll. Recent history is bounded, not a full-session correction ledger.

Legacy/untracked saves, a new fight, a creature removed from initiative, and missed turns require explicit DM review. Missed opportunities resolve one at a time using current facts, with that choice recorded. Fear requires a recorded out-of-sight confirmation. Unknown schedules or triggers require review. Escape ability checks keep their separate manual workflow and do not consume saving-throw dice. Private saves and automatic sight checks remain open requirements.

Condition saves use the active transformation's statistics while retaining effects and history on the original creature. Missing or mismatched form metadata requires review. The effect panel updates repeat-save availability in place when only the turn changes, keeping its controls in place during turn updates. Actual desktop/phone journeys verify a failed attempt, one-use penalty cleanup, a reload, and a successful attempt after the next completed turn; an unchanged turn cannot grant a second attempt.

Mind Sliver remains manual until external saves, concentration, private paths and source-turn expiry share the full workflow. No new recipe is enabled by this batch; catalog counts remain unchanged and all sixteen roadmap requirements remain open. These development notes supersede the earlier foundation-stage descriptions below. No production rules, data or dependencies changed. Local verification passes: full project checks and Pages build; 177 focused models including seven new schedule/form cases; all 174 spell permission/concurrency cases including completed turns, competing DMs, one-use penalties, missed/legacy review, Fear sight review, unknown bonuses, automatic failure, account changes and current form statistics; all eight combined save UI journeys, including desktop and phone reloads and stable controls; and a read-only 126-file/runtime probe. Final hosted gates and live verification remain required.

## Damage-triggered saving-throw consumption — development, not published

Damage-triggered condition saves now use the same internal one-save effect contract as ordinary recorded spell saves. The penalty die, effect removal, affected condition result, actor and original/current token indexes, and trusted DM receipt commit together. Failed saves consume the one-use effect while retaining the condition and later damage-save opportunities; successful saves end only the affected condition/dependencies and retain unrelated Prone. Simultaneous DM clients retain one roll and result. Automatic failures consume without rolling an unused die. Unknown consumption versions and an effect combining incompatible damage-save/one-use rules stop before partial changes.

The preparation layer shares mutable token indexes so ending a condition cannot restore a consumed effect. Revision recovery compares the original actor revision even when a condition result has already prepared its next revision. Existing persistent extra-die buffs remain active.

Mind Sliver remains manual. External saves, end-turn repeats, concentration, private saves and source-turn expiry still need the shared workflow before public one-save presets are enabled. Catalog counts are unchanged and all sixteen roadmap requirements remain open. No production rules, data or dependencies changed. Local verification passes: full project checks and Pages build; 53 focused models; all 165 resource/outcome/interruption/guided/condition permission cases, including five new damage-save consumption cases; desktop and phone actual HP-damage/save/reload journeys; and a read-only 123-file/runtime probe that verifies shared mutation preparation. Hosted gates and publication remain pending.

## Saving-throw event foundation — development, not published

Ordinary spell saves recorded by the DM now retain a matching DM-only room receipt bound to the immutable cast and target. A player-editable caster record cannot erase a recorded save to reroll it, alter its declaration after the roll, or restore a settled cast to apply the damage again while the receipt is retained. Older saves without receipts remain readable. Pending receipts are kept separately from the most recent 32 settled receipts; 256 pending events or 200 KB require resolving existing saves before another is recorded. This bounded history is not a full-session audit or correction system.

The internal one-save effect contract consumes matching extra-die effects atomically with an ordinary recorded spell save, including overlapping copies and the original/current token aliases. Persistent Bless/Bane effects remain active. An automatic failure consumes an eligible one-save effect without rolling an unused die. Unknown consumption versions require DM review. Transaction retries retain their dice and verify relevant actor revisions before recovering a permission race. Existing permissions are used unchanged.

Mind Sliver remains manual and the public preset editor does not enable one-save riders yet. External saves, damage-triggered saves, end-turn repeats, concentration, private events, and complete source-turn expiry still require the common consumption workflow before that spell can be called automated. Catalog counts are unchanged; all sixteen roadmap requirements remain open. Local checks pass: full project checks and Pages build; 170 focused models, including 12 new event/consumption cases; all 160 spell resource, outcome, interruption, guided and condition permission checks (83 plus 77 run without overlapping database resets); desktop and phone one-use/reload/settlement journeys; and a read-only 123-file/runtime probe. The browser regression also verifies that unfamiliar consumption versions remain reviewable and that correcting the effect refreshes the controls. Hosted source checks and publication remain pending. No production rules, data or dependencies changed.

## Conditional damage and failed-save riders

Conditional damage is a validated recipe field, not a spell-name branch. Toll the Dead records both scaled rolls and selects the die from authoritative target HP in the applying transaction. The result panel previews that same choice and updates when target HP changes. Unknown HP requires review; temporary HP never selects the alternate roll. Successful saves that deal no damage do not require an HP-based die choice. Copies keep the recipe and reject incompatible dice-choice expressions.

Arms of Hadar uses the existing save-damage and failed-save rider contracts. Failed saves prevent reactions until the target's next turn even if damage is immune; successful saves halve damage without that restriction. The caster is excluded from the sphere.

## Stabilization results

The stabilization preset verifies a living linked creature at zero HP, excludes undead/constructs and refuses known death. Monsters require a recorded living-creature confirmation. Applying the result resets death-save counters and records stability without restoring HP or removing unconsciousness. The character sheet exposes the state and prevents ordinary death-save adjustments until damage ends stability. Tracked healing and HP edits also clear the marker before a later zero-HP episode.

Ordinary death-save rolls, damage-related failures and natural recovery still require the DM. Private/unlinked targets and active forms need review. Existing saves without a stable marker retain their manual counters. This is independent of healing prevention: stabilizing a creature does not restore any hit points.

## Damage recorded outside spell results

Linked character damage (including hits entirely absorbed by temporary HP), lower Set Current values and linked monster damage retain saved condition-damage events. A connected DM resolves damage-ending effects against their original actor and captured effect IDs. Player-entered character damage requires the DM to confirm the current recorded facts; a changed record requires review again. DM-owned character and room-monster damage records can be processed automatically. Pending cleanup survives disconnects; newer casts are preserved, and DM-written room receipts repair aliases that load later. Player-editable actor history cannot authorize that cleanup or replay a confirmed event. The result panel identifies damage awaiting the DM. These changes do not resolve damage-triggered repeat saving throws.

The pending actor queue rejects saturation before HP changes. Recent cleanup receipts are a bounded summary, not full-session history. Unlinked/private tokens, older snapshots missing these rules and aliases beyond retained receipts still need DM review. No production permission-rule change is required.

## Damage-triggered condition saves

Condition recipes can declare a saving throw triggered by tracked damage. Hideous Laughter uses Wisdom with advantage. Each accepted damage event creates one saved opportunity on its condition. The DM opens the affected creature from the pending-save shortcut and rolls using current known statistics, condition rules and extra save dice. Unknown bonuses require a recorded confirmation. Failure consumes one opportunity; success ends the affected condition and dependencies without removing unrelated Prone.

The result, dice and ending effects commit together with a DM-only-write room receipt. Concurrent clients cannot settle the same opportunity twice; player-edited actor history cannot authorize it. Later monster actions preserve the history, and trusted receipts repair aliases loaded after a save. The resolver loads when needed. Private/unlinked targets, older snapshots, untracked damage and automatic ordinary end-of-turn saves remain outside this workflow.

## Current coverage

The generated [spell preset catalog](SPELL_PRESET_CATALOG.md) is the current inventory: 68 spells have supported result recipes, including the saved Shield and Counterspell reaction workflows. See [expansion work](SPELL_EXPANSION_WORK.md) for the shared area, buff, summon, transformation and healing rules and their limits.

Persistent hazards support sphere, cylinder and cube geometry. Appearance damage retains a single cast roll and a captured target list, grouped into one result with separate creature saves. First entry and start/end-turn triggers use saved receipts. Movable areas spend the action or bonus action from the same combat-turn ledger used by ordinary actions; Flaming Sphere can move and ram with one bonus action.

## Target eligibility

Creature-type restrictions and target ability-score bounds belong to validated recipe fields. Hold Monster excludes undead. Hideous Laughter requires Intelligence 5 or higher. The current linked actor supplies known facts; missing facts require a DM confirmation recorded with the result. A stale confirmation cannot replace a newer known type or score. Ineligible targets receive no damage, healing or conditions from that recipe. These checks preserve independently renamed library and character copies. Older saved snapshots retain their original fields and require review; they are not silently upgraded.

The score control keeps input focus and pending decisions while updating its explanation. Resolving a result still requires the current DM. Damage-triggered repeat saves and a safe upgrade/correction workflow remain separate work.

## Timed secondary effects

Ray of Frost saves a nonstacking 10-foot speed reduction on a hit. Shocking Grasp saves a reaction restriction. Both last until the start of the caster next turn, or six campaign seconds outside combat. They survive reloads and follow linked actor aliases. A miss applies neither effect; damage immunity does not negate a successful-hit trigger. Reaction commands recheck the saved restriction before spending a resource. The DM updates live movement allowances while preserving distance already spent. Players retain their existing movement permissions; switching movement modes under a speed effect requires the DM.

## Healing prevention and recorded attacks

Chill Touch saves healing prevention until the start of the caster next turn. Spell-result healing checks the active effect and the character sheet disables Heal with an explanation. Its actor summary is saved and removed alongside the effect, preserving protection across reloads and linked aliases. Direct Set Current remains an explicit DM/player correction control. Against known undead creatures, attacks against the caster have disadvantage through the end of the caster next turn. Unknown creature types need a DM choice.

Spell attack cards offer an optional DM roll step. Two d20 values, the applied roll mode, total and outcome are saved once, with target AC and known condition modifiers. Natural 1/20, proximity criticals on paralyzed/unconscious targets, and advantage/disadvantage cancellation are supported. Unknown visibility, fear-source sight, target proximity or ranged threats require DM facts or an explicit mode override. Saved hit/critical/miss results become the default outcome; HP application remains a separate confirmation. Rerolling the same event cannot consume another one-use effect. Weapon and spell rolls share this saved-event workflow. Guiding Bolt, Frostbite and Vicious Mockery use it to consume their matching next-attack effects once.

Ordinary actions, bonus actions and reactions now use condition restrictions, including legacy actor condition arrays. Spell damage includes active effect-based defenses and Petrified resistance to all damage.

## Original first-pass spells

Acid Splash, Chill Touch, Eldritch Blast, Fire Bolt, Frostbite, Poison Spray,
Ray of Frost, Sacred Flame, Shocking Grasp, Vicious Mockery,
Burning Hands, Dissonant Whispers, Guiding Bolt, Inflict Wounds, Magic Missile,
Ray of Sickness, Scorching Ray, Shatter, Thunderwave, Fireball, Lightning Bolt,
Cone of Cold, Finger of Death, Cure Wounds, Healing Word, Mass Cure Wounds,
Mass Healing Word, Heal, Lesser Restoration, Hold Person, Hold Monster,
Blindness/Deafness, Charm Person, Entangle, Grease, Hypnotic Pattern,
Hideous Laughter, and Greater Invisibility. Only definitions actually present
in the catalog are counted by the automated coverage test.

The supported damage/healing amount and listed conditions are automated. Other
rules, such as forced movement, reaction restrictions, sight-dependent modifiers,
escape checks or conditional spell endings still require normal
adjudication. An explicit Other spell rules section distinguishes this boundary.

## Remaining work

- Additional persistent zones, healing zones, recurring actions and delayed weapon-hit effects.
- Split healing pools and additional mixed-damage/special outcome recipes.
- Additional condition triggers and special saves/contests.
- More summoned creature and transformation variants beyond Conjure Animals and Polymorph.
- Private DM-only caster/target workflows. These currently retain existing controls
  so private targets are not copied into shared character result records.

The current batch supports up to 24 targets and retains up to 24 pending casts per
caster plus recent completed results. Wider areas fall back to the existing
controls. Resolve or dismiss a full pending queue before adding another automated
cast.

## Verification

Pure calculation and transaction tests cover slot/cantrip scaling, damage/save
math, critical hits, projectiles, temporary HP absorption, concentration instance
expiry, restoration, actor aliases, and rollback. Isolated Firestore tests cover
concurrent DMs, player permissions, atomic casts, full-size areas, monsters, and
removal after token deletion. Browser room journeys exercise the visible casting
and results controls, source-specific healing, restoration, concentration cleanup,
cantrip scaling, reloads, and player-to-DM handoff.
## Recurring areas — second pass

Moonbeam and Hunger of Hadar now save their placed area, selected slot, and save DC.
Use **Apply spell results** once to activate the area. Placement deals no damage.
The area remains visible after closing the targeting tools and reloading.

While a DM client is connected, initiative changes queue the appropriate result:
Moonbeam at turn start; Hunger of Hadar cold damage at turn start and a separate
Dexterity save for acid damage at turn end. Saved turn receipts prevent two DM
tabs, reloads, or repeated clicks from generating duplicate damage. HP still
changes only when the DM resolves the saved result. Concentration and the one-minute
duration stop further triggers. Reconnecting after skipped turns queues only the
current start trigger; it does not invent a backlog of damage for missed turns.

Moonbeam includes a once-per-turn **Resolve entering area** control. The DM
confirms actual creature entry; casting or moving a beam onto a creature does not
count as entry. **Move beam (action)** selects a new map point up to 60 feet away
without spending another slot or dealing immediate damage. The shared combat ledger spends
that action. The beam retains its elevation when moved.

Areas use saved map-relative coordinates, token footprints, floor, and elevation.
Private targets retain existing controls. Moonbeam shapechanger rules, Hunger of
Hadar blindness/difficult terrain remain manual. Observed committed movement into or through supported areas is detected.
Shared character areas are visible to players; monster-source areas currently use
the DM view. Additional recurring spells, summon variants and special condition triggers remain
future work.


## Prone movement and standing

Prone crawling previews show both distance and its doubled movement cost. **Stand Up** in the combat bar spends half the creature's current normal speed, clears prone, and preserves movement already spent and other conditions. Dash increases the movement budget, not the standing price. Standing does not spend an Action. Zero speed or insufficient remaining movement explains why the button is unavailable. This follows the [2014 Basic Rules movement rules](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/combat).

For owned public characters, standing is a saved request. **Cancel Standing** cancels pending intent without payment. A connected DM completes it; a reconnecting DM resumes the queue. The transaction rechecks the token, ownership, turn, map, transformation, conditions and movement, then removes prone and pays together. Separate DM clients cannot charge the same request twice. Applied receipts retain the paid cost. Outside combat, standing clears prone without creating a movement budget.

Private tokens retain their existing DM controls. Prone flight needs the DM to decide hovering, magical support or falling; no fall or fall damage is invented. This does not complete all condition rules: escape checks, source-dependent restrictions and additional senses remain on the roadmap.


## Recorded roll dice (Bless and Bane)

Bless adds and Bane subtracts a separately saved d4 on recorded spell/weapon attacks and recorded saving throws. Each event saves its d20s, each extra die, the contributing effect name, total and result. Same-spell copies contribute only their most potent die (newest equal copy); different spells keep their independent dice. The [2014 spell descriptions](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spells) and [same-spell stacking rule](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spellcasting) determine these defaults.

Bane applies only on a failed Charisma save. Both recipes select up to three creatures at first level, plus one for each higher slot, and stop contributing when their duration or concentration ends. Prone and other roll-mode rules continue to apply. A natural 1/20 attack keeps its normal attack rule; ordinary saving throws still compare the adjusted total, and automatic-failure conditions are never overturned by a bonus die.

When entering an external attack/save result, acknowledge the listed extra-die effects. The history records that acknowledgment without inventing a die result. Private roll workflows and the separate sheet concentration-check controls retain DM adjudication; ability checks do not use Bless or Bane. The preset editor supports bounded attack/save bonus or penalty dice and rejects incompatible rules. Bless and Bane were released and verified in PR 78; the full roadmap remains open.


## Saved defensive reactions

During initiative, the DM records an incoming hit in **Spell results**. Use **Record external hit / miss** for dice rolled elsewhere; no die value is invented. Known eligible defenses automatically open a saved public reaction window, and wardable Magic Missile projectiles can open it without an attack roll. **Offer reactions before damage** also allows the DM to pause a recorded hit explicitly. Applying HP is blocked while the window is open. Unknown facts remain a DM decision, rather than a timer that silently skips a player.

An owned public character can pass, describe another reaction, request a selected defensive spell use, or withdraw the pending request. Only the actual room DM approves the shared result. Shield approval rechecks current ownership, actor/form, map/floor, combat phase, conditions, spell access, the selected pool and the reaction ledger. The spell resource, reaction, timed effect and adjusted original result commit together. A changed or cancelled request cannot charge a resource; separate DM clients cannot charge it twice.

Shield adds a nonstacking +5 AC until the reacting creature's next turn. Saved d20s and extra dice remain unchanged; natural critical hits stay critical. Every already-recorded projectile hit on that creature is reviewed together, and later attacks use the active defense. External hits need a confirmed resulting outcome. All Magic Missile darts aimed at the protected creature are negated, including linked token aliases; other targets are unaffected. An active ward covers later missiles without another spell use. The saved interruption preserves its ward when damage application is delayed until after effect expiry.

The ordinary Shield button on the sheet or combat bar opens this same incoming-event flow. No resource is spent merely opening it. Copies can retain the **Defensive reaction** preset, change the bounded AC bonus and optionally disable the force-dart ward. Incompatible casting time, range, concentration or mixed presets are rejected.

Reconnects restore room windows and owner requests. Closed responses retain spell/payment/reason metadata; applying or dismissing the original cast saves its reaction receipts with the cast. The bounded room queue never discards an unapplied defense to make space: resolve pending results when it reaches its limit. This is recent cast history, not the complete durable history/correction system still on the roadmap.

Private events, outside-initiative triggers, Counterspell and interruption chains, other reactive spell types and larger queues remain unfinished. The DM can record explicit adjustments with reasons and use existing resource controls for unsupported reactions. Cancel a stale window or dismiss its original result without inventing a spell payment.


## Recurring healing and timed target follow-ups

The version-1 recurring-healing profile supports one linked public creature, initial healing and a non-concentration duration. Regenerate uses one HP at each actual creature turn start; exploration uses six campaign seconds per tick. A connected DM processes the saved room schedule. Fresh actor life, current form HP, healing restrictions, same-spell overlap, original actor identity and the room clock are rechecked in the transaction. Duplicate events do not heal twice. Missed intervals require an explicit DM-confirmed eligible tick count bounded by the observed interval; current HP is never inferred backward. History records actual healing, blocked/skipped intervals, repairs and early endings. Active schedules and recent receipts are bounded at 64 each; this is not a full-session correction ledger or background service.

Version-2 secondary tasks bind to the original cast targets and completion clock. They support scheduled decisions and an explicitly allowed early exception. Regenerate's severed members restore after two campaign minutes; immediate reattachment requires the actual held-part/stump facts in the DM context note. Recording that outcome changes neither HP nor resource payment. The resolver checks the current room clock and changed targets/map. Version-1 saved-area tasks remain compatible. Unknown definitions remain retained for review, and old independent manual copies stay manual. Private targets and unlinked or untracked combat creatures still use DM resolution.
