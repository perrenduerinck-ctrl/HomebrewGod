# Spell-system completion roadmap

This checklist tracks the user's sixteen requirements. A checked item requires visible working behavior, regression coverage, and release verification. Existing partial implementations are retained; counts of supported recipes do not imply complete special rules.

| # | Requirement | Status | Acceptance / remaining work |
| --- | --- | --- | --- |
| 1 | Secondary effects | In progress | Timed speed/reaction riders shipped in PR 72. Healing prevention and next-attack recipes now have implementation and regression coverage. Finish forced movement, conditional damage and the remaining per-spell secondary rules. |
| 2 | Conditions throughout combat | In progress | Actions/reactions, saved attacks and condition-aware saving throws have implementations. Continue movement (including prone/standing), charmed/frightened source restrictions, visibility/senses, checks and remaining defenses across all entry points. |
| 3 | Reactions and interruptions | Planned | Pause eligible attacks/casts, allow eligible reactions, resolve countering and recalculate original results; cancellation and stale clients spend nothing. |
| 4 | Targeting and environment | Partial | Existing shapes/range/elevation remain. Complete cover, walls, sight, willingness, size/type/senses with explicit DM choices for unknown facts. |
| 5 | Components and equipment | Planned | Configurable verbal/somatic/material/focus/hand checks and atomic costly/consumed components. |
| 6 | Campaign rules | Planned | Visible versioned rule profile and explicit homebrew overrides used consistently by creator, sheet and combat. |
| 7 | Class access and resources | Partial | Existing canonical sources, multiclass statistics, rituals and slots have tests. Expand matrix alongside new features and safe level changes. |
| 8 | Private DM automation | Planned | Equivalent private results with no hidden data copied into shared actor records or messages. |
| 9 | Turns and reconnects | Partial | Saved receipts prevent duplicate existing triggers. Add durable event ordering, recovery choices and explicit missed-event handling. |
| 10 | Larger encounters | Planned | Replace whole-cast 24-target/queue limits with bounded grouped processing and manageable result lists. |
| 11 | History and correction | Planned | Persistent readable cast/resource/target/roll/effect history, recorded corrections and safe undo/adjustments. |
| 12 | Everyday interface | Partial | Existing compact creator/sheet/results are retained. Unified cast flow, active effects, uses, eligibility explanations and fewer repeated panels. |
| 13 | Preset editor and migrations | Partial | Catalog templates and recipe validation exist. Add composable effect controls, preview and safe recipe upgrades for saved custom spells. |
| 14 | Animation consistency | Partial | Existing shared previews retained. Verify all relevant anchors, scale, elevation, movement and timing across creators and actual casting. |
| 15 | Verification | In progress | Extend pure, transaction, permission, multiplayer, migration, reload and cancellation coverage for each completed behavior. |
| 16 | Documentation and coverage | In progress | Maintain this checklist, generated catalog, in-app limits and release evidence together. |

Priority: secondary effects and conditions, common buffs/defenses, reactions/counterspells, then weapon effects and repeat actions. Open-ended magic needs guided DM workflows with recorded outcomes and duration/cleanup, rather than fabricated automatic story decisions.

Constraints: preserve saved characters, monsters and custom spells; keep plain JavaScript/Firebase/GitHub Pages. No production Firestore-rule or production-data changes without explicit approval. No new system dependencies without approval.

## Current work

- Creator startup follow-up: PR 75 merged as `d0c920e91b7be7b858c909ee006d82ef80a9a066`, but main run [46293606166](https://github.com/perrenduerinck-ctrl/HomebrewGod/actions/runs/46293606166) withheld deployment after 40/41 spell journeys passed. A cold creator module could finish loading off-route, skip boot, and remain dormant on the next open. The follow-up tracks activation and starts a dormant creator on reopening without resetting an active draft. A controlled off-route-load regression fails with the old behavior and passes with the repair; draft preservation and the exact Guiding Bolt reload journey pass. Full local pnpm test/Pages build and seven focused creator/model checks passed. Live verification remains required.


- PR 74 merged as `94bf7038d146fc9788e8d273f71cac996140a873`. Main release run [46288787481](https://github.com/perrenduerinck-ctrl/HomebrewGod/actions/runs/46288787481) withheld deployment: 38/39 spell journeys passed, Moonbeam hit a stale-revision permission race, and the 15-minute job limit canceled final completion. The current follow-up repairs that verified race and supersedes this unshipped release. PR 73 deployment was withheld by a multiplayer message regression that PR 74 fixes.
- Next-attack implementations in PR 74: Guiding Bolt, Frostbite, Vicious Mockery and the undead-specific Chill Touch penalty; saved spell/weapon/external attack events consume applicable effects, including misses. Public per-actor phase counters preserve new turn durations through order edits, aliases and reloads. Weapon damage, private/unlinked attacks, backward-turn correction and general missed-event recovery remain open.
- Area turn synchronization now recovers a rejected write only after a fresh read proves that its actor revision changed and the same DM/scope remains authorized. Unchanged revisions and genuine permission failures are not retried. A real emulator test injects the exact competing transaction; one queued result is retained. CI runs every spell journey in two isolated emulator shards (21+20 tests) with a 25-minute limit; no checks are removed.
- Saving-throw implementation (merged in PR 75): Optional DM saving throws derive known character proficiency/ability bonuses and explicit monster save bonuses, use known effects and save both d20s/outcome before the separate HP confirmation. Unknown statistics require a DM value; ordinary natural 1/20 saves do not invent automatic failure/success.
- Paralyzed, petrified, stunned and unconscious targets automatically fail Strength/Dexterity saves; restrained targets have disadvantage on Dexterity saves. Applies to legacy actor/token conditions and saved effects. External adjudication must explain an override of automatic failure; that reason is recorded with the result. Saved rolls survive reloads and concurrent DM requests cannot reroll. Private saves remain manual until item 8.
- Petrified targets now grant attack advantage, resist ordinary damage, and are immune to poison damage/poisoning. Full movement, source-scoped charmed/frightened restrictions, special-sense behavior, condition checks and repeat-save integration remain open. This pass does not mark item 2 complete.
- Local verification: full pnpm test and Pages build; 32 real Firestore outcome/security/concurrency checks; four attack/save browser regression journeys plus two save-specific journeys covering unknown bonuses and recorded overrides. 78 focused model checks and a 51-file read-only local release probe also passed. Record the final commit/CI/live evidence before marking shipped.
- All 16 requirements remain open until full acceptance and live verification. Catalog remains 368 spells /61 supported result recipes /307 manual. No production Firestore rules, production data or new system dependencies changed.
