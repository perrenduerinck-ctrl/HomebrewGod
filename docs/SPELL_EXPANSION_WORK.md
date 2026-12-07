# Spell preset expansion

The five requested follow-up areas now have shared implementations and representative catalog recipes. Development coverage is 76 supported result recipes out of 368 categorized spells (20.7%); 292 spell rule sets remain explicitly manual. Confirm publication against the release evidence in the roadmap. Supported results do not imply every special rule of a spell is automatic.

## Ground terrain and Ice Storm

Ice Storm uses shared immediate mixed damage and a saved difficult-ground profile. Its bludgeoning dice increase with higher slots while cold remains 4d6. Creature damage and the reviewed ground area resolve in one DM transaction. A cast into an empty creature area can still leave terrain. Known object tokens are excluded from these creature results.

The area is shown on the map and in active spell results. After the DM confirms the surface and elevation, normal walking spends an extra foot only for the portion of its center path within the area. Overlapping areas do not stack; crawling adds its cost. Range boundaries use analytic clipping, rather than sample points that can miss a narrow crossing. Fresh command reads reject changed costs before position or budget writes. Confirmation also rejects a changed starting elevation outside terrain, preserving movement until a fresh preview is made. Flying avoids ground terrain; uncertain surfaces and unusual footprints require DM resolution. No walls, support or private facts are inferred.

The source actor's saved turn boundary ends terrain after the caster's next turn, including alias tokens and reorder-safe counters. Outside combat the fallback is six campaign seconds. An already expired area does not return when damage is resolved late. Reloads retain the original area and duration. Early DM ending records a reason without changing HP or spending another spell resource. Expired areas are filtered by every movement client and pruned when later terrain is created; no continuously connected DM is needed for ordinary expiry.

Renamed copies retain the profile. Existing custom damage spells that did not declare terrain remain independent. Character slots, monster slots/daily uses, older-client capability rejection and recorded-save geometry fingerprints are checked. The current room limit is 64 active terrain areas; replacing general encounter caps is still a separate roadmap requirement.

Mobile map popovers now include a sticky Close button so a popup covering its original summary remains dismissible by touch.

## Linked primary and secondary targets

Chain Lightning and renamed copies share a versioned linked-target profile: one primary within 150 feet of the caster and distinct secondary creatures within 30 feet of that primary. Level 6 permits four total targets; each higher slot adds one, up to seven at level 9. Damage remains one saved 10d8 lightning amount, with individual Dexterity saves, half damage on success and each creature's defenses. A linked alias cannot receive a second bolt.

The map checks token-center distances and elevation. Before payment, a read-phase guard checks fresh caster and target positions, actor identities, map, scene and floor. Changed selections reject the transaction without spending the slot. Normal movement after payment does not rewrite captured cast geometry. Source identity, slot, profile and count are bound to payment; schema-4 capability linked-targets-v1 prevents older resolvers from silently ignoring the new rules. Recorded saves and interruption signatures also bind the linked declaration.

The DM confirms primary visibility and declared geometry before recording new saves or applying HP changes. The map does not infer walls, sight, willingness or unusual footprints. The completed result retains that review. Objects, mixed creature/object chains and special geometry use an explicit guided mode for the entire chain, retaining the actual resource and DM ruling; it does not apply object or creature HP changes automatically. Private targeting remains a separate unfinished roadmap area.

Existing saved custom spells are not rewritten into this profile. New copies preserve linked targeting and their guided alternative through homebrew normalization. Monster slots and limited uses use the same validation. Tests include casting cancellation, upcasting, resistance/immunity, reloads, competing DMs, stale selections, recorded-save tampering and the guided object mode.

## Catalog and immediate outcomes

Catalog repairs preserve original SRD provenance; the browser self-tests check the reviewed save/damage totals. Reviewed repairs fix targeting shapes, Primal Savagery's target, Disintegrate's slot damage, and separate Meteor Swarm damage types. Flame Strike now separates fire and radiant damage and saves one extra upcast roll; the DM chooses its damage type before saves and defenses are applied.

Additional direct-damage recipes include Primal Savagery, Sword Burst, Thunderclap, Word of Radiance, Hellish Rebuke, Circle of Death, and Sapping Sting. Shared creature selection supports Mass Healing Word, Prayer of Healing and upcast Longstrider. Prayer of Healing creates its outcome only after casting completes, atomically with its single slot expenditure.

## Damage and healing batch order

The current priority is damage and healing through shared mechanics, followed by buffs/debuffs/conditions, summons/forms, movement and then narrative magic. This batch adds two complete result recipes; it does not complete either the damage or healing catalog.

Toll the Dead uses a validated conditional-damage profile. Both scaled damage rolls are saved at casting; fresh current/maximum target HP chooses the d8 or d12 roll at resolution. Temporary HP does not count as missing HP. A linked character uses canonical combat HP; an active transformation or linked monster uses its token HP. Unknown or invalid HP blocks damaging resolution for review, while a successful no-damage save can complete. Renamed templates and existing approved dice-choice scaling retain the same behavior. Unapproved or mismatched dice choices cannot enable automatic results.

Arms of Hadar reuses save damage and a timed failed-save reaction restriction. Slot scaling, half damage on successful saves, caster exclusion and the start-of-target-turn duration use shared mechanics. A failed save still blocks reactions when necrotic damage is immune. Reload and duplicate confirmation preserve the recorded result and effect.

## Stabilization

Spare the Dying and custom stabilization presets use fresh linked creature state. Eligible living creatures at zero HP become stable without gaining HP or losing unconsciousness; death-save counters reset. Known death and undead/construct exclusions cannot be overridden. A monster at zero HP requires an explicit recorded DM confirmation that it remains alive. The sheet identifies stability and disables ordinary death-save adjustments while it lasts.

Tracked damage, healing and HP edits clear the marker so a later zero-HP episode cannot inherit stale stability. Monster spell-state normalization preserves the marker. Reloads and concurrent DM requests cannot apply the same spell twice. Saved characters without a stable marker retain their existing manual counters; normalization does not silently erase them.

Ordinary death-save rolls, damage-related failures, the 1d4-hour natural recovery rule, private/unlinked targets and active forms remain DM work. This implements stabilization results, not resurrection or a complete death-state engine. The underlying rules are documented in the [2014 Basic Rules](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/combat).

## Timed secondary effects

Ray of Frost applies one nonstacking 10-foot speed penalty on a hit. Shocking Grasp prevents reactions on a hit. Both use saved, reusable timed-effect recipes, survive reloads, and end at the start of the caster next turn (six campaign seconds outside initiative). Damage immunity does not cancel an effect that requires only a hit. Added summon turns do not expire these effects before their caster turn.

Reaction controls show the restriction, and the command transaction rechecks saved effects before spending a reaction or spell resource. Linked actor aliases share effects. The DM synchronizes live movement allowances without erasing spent distance; Dash and DM-controlled movement modes use the adjusted speed. Players can use their revised allowance. Switching movement modes while a speed effect is active requires the DM under existing production permissions; the UI explains this. Metal-armor advantage for Shocking Grasp remains DM adjudication. No production rules are changed.

Shield release verification: PR 79 merged as `2f9bd24a2dc84e7251980ed9a85584b267248bd9`. All main release gates, 45 spell journeys, 48 deployed-site checks and an independent 64-file read-only live probe passed.

## Checked forced movement

Thunderwave now retains its caster origin and physical map scale when cast. Its 15-foot cube extends from the caster face in the aimed direction, excludes its caster, and shares the same geometry in preview and actual targeting. A failed save proposes a 10-foot push. The reusable movement profile also validates straight pulls and size limits for custom recipes; existing catalog pulls are not silently enabled.

The DM previews the swept creature footprint and confirms the route. Known physical map objects, rotated barriers and map edges shorten the proposal. Open doors and objects on other floors do not stop it. The confirmation covers unknown height, occupants, drops and unmarked terrain. HP and the checked position commit together; stale targets, form/link changes or changed object revisions require a fresh preview. Forced movement does not spend turn movement and retries cannot push twice. A recorded DM resolution handles missing legacy geometry, an ambiguous direction, unmodeled facts or a damage-triggered form reversion. Private obstacle identities are omitted from shared receipts. Sight-only walls are not assumed to be physical barriers.

## Conditions and buffs

Shield of Faith, Barkskin and Longstrider use timed numeric modifiers. Same-spell bonuses do not stack; another caster's remaining effect resumes when the newer one ends. Conditions track their source and concentration. Fear offers its conditional end-turn/out-of-sight save; Entangle offers its action-based Strength escape check. Damage-ending conditions and ordinary repeat saves retain their shared handling. Conditional checks require the DM to confirm that the stated trigger occurred.

## Areas and moving auras

Cloudkill supports poison damage, slot scaling, duration and once-per-caster-turn drift. Spirit Guardians follows position and elevation, remembers excluded creatures (including linked aliases), chooses radiant/necrotic damage, halves affected speed and shares start/entry receipts per turn. Moving the aura onto a creature does not deal entry damage.

Committed token movement into or through a stationary area queues entry damage while the DM is connected. The observed segment is checked against area geometry, token footprint, elevation and floor. Reconnection establishes a fresh movement baseline; unseen historical movement is not invented. The entry control remains available for paths or movement the client did not observe. Saves and damage application remain DM-confirmed.

## Further persistent-hazard recipes

Create Bonfire preserves a 5-foot cube, uses total character level for cantrip damage, and saves appearance/first-entry/end-turn outcomes. Insect Plague supports a shared appearance roll, slot scaling, first entry and end-turn damage. Incendiary Cloud supports appearance/entry/end-turn fire damage and caster-turn drift. End-of-turn damage is evaluated before the next caster-turn drift.

Flaming Sphere supports its physical 5-foot diameter, a separate 5-foot end-turn proximity, and moving up to 30 feet with an optional ram. One bonus action pays for both movement and ram. Area movement now uses the same combat-turn ledger as the action bar; Moonbeam movement consumes an action. Repeated movement commands retain receipts, and duplicate requests do not spend twice or queue extra damage.

Appearance damage is captured and rolled at cast confirmation, then queued as one grouped result after the area is placed. Each creature still gets its own save. Reloading or repeated placement cannot reroll or duplicate that damage; creatures moving before DM resolution retain their captured result. Known unlinked map objects are excluded from these creature-only hazards.

Lighting, ignition, barriers/pits, difficult terrain, obscurity, wind and spreading around corners remain adjudicated as stated in the individual preset notes.

## Summons and transformations

Conjure Animals creates independent copies of a chosen eligible beast stat block, public creature tokens and grouped initiative entries. Upcasting supports the full count multipliers through 32 creatures. Template records are never edited. Dismissal, lost concentration, expiry and zero HP clean up the created tokens, monster records and initiative entries.

Polymorph validates beast type, challenge rating, target level/CR and positive authoritative target HP. Its independent form supplies actual HP, AC, walking/flying/swimming/climbing/burrowing speeds and monster actions. Form movement replaces original movement modes, which are restored on reversion. The original actor retains body HP and concentration; damage checks use the full damage source and excess damage carries back to the original. Reversion restores original links/statistics and current body HP without resetting map position. A deleted form token also clears the original form marker. Original spellcasting is blocked, and the original character sheet labels and disables its reserved HP controls while transformed. The DM controls form/summon combat.

Minute/hour spell durations and new saved areas use the campaign clock, which advances six seconds per completed combat round; adding summons does not shorten them by changing the turn count. Turn-specific conditions retain their explicit turn ending.

Room permissions are unchanged. Entity creation and outcome completion are transactional and idempotent. No production test-room data is written.

## Remaining limits

Other catalog spells remain manual until they have reviewed recipes. Examples include Meteor Swarm's four areas, Disintegrate's special destruction rules, resurrection sequences, most weapon-hit riders, illusions, terrain creation and other summon/form variants. Wind/obscurity/sinking in Cloudkill, visibility and alignment choices, creature AI, verbal orders and unlisted special rules remain DM adjudication. Automation still requires the DM online for area triggers and cleanup.

## Verification and release

Focused checks cover mixed damage, selection boundaries, timed completion, moving auras, exclusions, same-spell modifier stacking, pass-through entry, beast CR restrictions, form overflow, concentration, self-transformation, monster forms, token deletion, expiry, 32-creature upcasting and multiplayer/browser reload behavior. Full regression and publishing results are recorded in the release PR.


## Saved spell interruptions

Counterspell uses a reusable legacy 2014 preset. During initiative, a connected DM offers reaction windows for newly saved public spell results before their attacks, saves or HP resolve. The owner can request, pass or withdraw; the DM verifies sight and any unknown range, then approves one canonical spell resource and reaction in the same transaction. A source caster can counter a Counterspell. Each chain resolves from its latest interruption and retains checks, payments and decisions across reloads. Bard Jack of All Trades and Wizard Improved Abjuration use canonical class levels without double-counting proficiency. Known check conditions are included; uncertain fear visibility and unknown bonuses need DM decisions. External checks require acknowledgment.

Copies retain independent interruption identities and the editor rejects incompatible range, casting time, duration, targets and ignored effects. Original spell payment is retained when countered; only matching new concentration is cleared. DM cancellation/adjudication and missing-source cleanup record reasons. Owner requests cannot be silently skipped or approved after reassignment. Pending receipts are retained rather than evicted. Shared windows exclude private casters/targets. Private casting, exploration, spells without saved result recipes, other editions, delayed impact animations and general corrections remain roadmap work. Local verification passed all 48 fresh multiplayer spell journeys, nine spell-resource checks, 46 outcome-permission checks, 19 interruption-permission checks, 131 focused model/cache checks, 14 editor browser checks, full pnpm test, the Pages build and an 83-file read-only local probe. Hosted release verification is pending. PR 81 merged as `bf3f6b853269018daa516e9dcfa5800317b108ad`, but its main release withheld deployment on the room-presence rejoin failure. The checked recovery follow-up will supersede that withheld release; this implementation is not yet described as published.
