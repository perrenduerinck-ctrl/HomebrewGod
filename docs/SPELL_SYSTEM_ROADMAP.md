# Spell-system completion roadmap

This checklist tracks the user's sixteen requirements. A checked item requires visible working behavior, regression coverage, and release verification. Existing partial implementations are retained; counts of supported recipes do not imply complete special rules.

| # | Requirement | Status | Acceptance / remaining work |
| --- | --- | --- | --- |
| 1 | Secondary effects | In progress | Timed speed/reaction riders shipped in PR 72. Healing prevention and next-attack recipes now have implementation and regression coverage. Finish forced movement, conditional damage and the remaining per-spell secondary rules. |
| 2 | Conditions throughout combat | In progress | Enforce actions/reactions, movement, attacks, saves, visibility, automatic failures, critical hits and defenses from both actor and token effects. |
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

- Branch: `ai/spell-next-attack-effects`, based on PR 73 (`ad1a894fe29575e03a121e278112cae56f056d48`).
- Chill Touch healing prevention, action restrictions, condition defenses and persisted spell attack rolls were merged in PR 73. Its main release gates passed except one multiplayer expectation: the action block message omitted the word incapacitated. Deployment was correctly withheld. This pass restores the named condition and verifies that journey; it supersedes that unshipped release.
- Guiding Bolt grants next-attack advantage; Frostbite penalizes the next weapon attack; Vicious Mockery penalizes the next attack. Applicable effects are consumed with the saved roll, including misses and advantage cancellation. Equipped weapons, natural/generic attacks and typed monster attacks use the same roll queue from the combat bar. Character sheet attacks also record rolls; the sheet loads linked tokens before locating the caster.  Weapon HP damage remains a separate explicit DM step. Unlinked/private weapon attacks retain manual handling.
- Externally rolled attacks require acknowledgment of applicable next-attack effects. Their outcome, consumption and HP changes commit together. A dismissed or skipped request consumes nothing. Rolls already recorded cannot consume the same effect again.
- Chill Touch undead targets have disadvantage against their caster through the caster next turn, including linked caster aliases. Unknown creature types require a recorded DM choice. Its healing restriction still expires at the start of that turn.
- Public initiative now stores compact monotonic per-actor start/end counters. New spell effects capture only their caster/targets and remain stable through added combatants, aliases, reloads and delayed resolution. Existing saves keep their legacy fallback. Backward turn navigation does not undo committed attacks/effects; full history/correction and missed-event recovery remain item 9/11 work. This is not a general event-recovery system.
- All 16 requirements remain open until their full acceptance criteria and live verification pass. Catalog remains 368 spells /61 supported result recipes /307 manual; these improvements deepen existing recipes rather than inflate coverage.
- Local verification: full pnpm test and Pages build passed; 74 focused model tests; 30 real Firestore outcome/permission/concurrency tests; five multiplayer journeys including both sheet/combat-bar weapon entry points. A 46-file read-only browser probe passed locally. The weapon journey caught and fixed a sheet linked-token loading bug. Live release verification is pending.
