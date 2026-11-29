# Spell-system completion roadmap

This checklist tracks the user's sixteen requirements. A checked item requires visible working behavior, regression coverage, and release verification. Existing partial implementations are retained; counts of supported recipes do not imply complete special rules.

| # | Requirement | Status | Acceptance / remaining work |
| --- | --- | --- | --- |
| 1 | Secondary effects | In progress | Timed speed/reaction riders shipped in PR 72. Finish healing prevention, next-attack benefits/penalties, forced movement, conditional damage and per-spell coverage labels. |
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

- Branch: `ai/spell-combat-roadmap`, based on PR 72 (`b06cdd138ad63799c5056ae299a2d23100275d90`).
- Active: Chill Touch healing prevention, persisted attack-roll foundation, action restrictions and effect-based damage responses.
- Implemented locally: healing prevention across spell and sheet paths; ordinary action/bonus/reaction restriction checks; active condition/effect damage defenses; optional DM attack rolling with saved dice, armor class, advantage/disadvantage cancellation and proximity criticals. Unknown sight, fear, distance and ranged-threat facts require explicit DM choices or a documented roll-mode decision.
- One-use attack-effect consumption commits with its saved roll and has concurrency tests. Guiding Bolt/Frostbite/Vicious Mockery recipes and weapon attack integration remain pending stable end-of-next-turn tracking and recording externally rolled attacks; these are not marked complete.
- Explicit remaining-rule notes now travel inside copied recipes and appear with their saved results; Guiding Bolt, Frostbite, Vicious Mockery, forced-movement spells and other affected recipes identify their unhandled secondary rules.
- Local verification passed: full pnpm test and Pages build; 78 focused calculation/model checks; 28 Firestore outcome/entity/permission tests; four spell-room journeys (Chill Touch, saved attacks, Ray of Frost, Shocking Grasp); all 11 Spell Creator checks and all 11 broader action-bar/effects/movement checks. The broad UI run caught and fixed null actor handling for unlinked/generic tokens.
- Release and live verification are pending. No roadmap requirement is marked complete by this pass.
- Modified implementation areas: spell recipes/contracts/results/panel/catalog; healing/condition/effect rules and persistence; character sheet healing controls and creator context; attack roll calculation/persistence; action availability; cache versions and focused regression tests.
- Tests and release evidence: record actual results here before closing a requirement.
