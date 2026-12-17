# Spell completion by level

Generated from the catalog and explicit implementation review by `pnpm audit:spell-completion`. The generator checks inventory, fingerprints and report consistency; it does not prove a spell works. Promotion to Complete requires an independent lifecycle review and live evidence.

Work order: **Cantrips → Level 1 → Levels 2–9 individually**. Finish the current level before implementing higher-level spells. Shared foundations needed for that level are allowed. Existing higher-level code, saved content and recipes are retained.

**Complete:** all applicable casting, resources, targeting, effects, duration and cleanup work and are verified. **Partial:** implemented behavior exists; exact missing mechanics remain. **DM-guided:** judgment-based effects have a declaration, reviewed decision, recorded outcome and cleanup path; limitations remain visible. **Not started:** spell-specific mechanics have no executable implementation; catalog entries, class access, animation and the generic declaration framework are preserved.

DM-guided is a workflow classification, not an automatic milestone pass. Outstanding deterministic mechanics, shared blockers and missing level-specific runtime/release evidence must be resolved before clearing the level. Narrative answers, illusions and wishes remain DM decisions.

**Current milestone: Cantrips — 45 spells.**

| Milestone | Total | Complete | Partial | DM-guided | Not started | State |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Cantrips](spell-levels/00-cantrips.md) | 45 | 0 | 32 | 3 | 10 | Current — unfinished |
| [Level 1](spell-levels/01-level-1.md) | 57 | 0 | 23 | 4 | 30 | Queued; existing work retained |
| [Level 2](spell-levels/02-level-2.md) | 57 | 0 | 17 | 2 | 38 | Queued; existing work retained |
| [Level 3](spell-levels/03-level-3.md) | 47 | 0 | 14 | 1 | 32 | Queued; existing work retained |
| [Level 4](spell-levels/04-level-4.md) | 39 | 0 | 7 | 1 | 31 | Queued; existing work retained |
| [Level 5](spell-levels/05-level-5.md) | 41 | 0 | 14 | 2 | 25 | Queued; existing work retained |
| [Level 6](spell-levels/06-level-6.md) | 31 | 0 | 6 | 0 | 25 | Queued; existing work retained |
| [Level 7](spell-levels/07-level-7.md) | 20 | 0 | 5 | 0 | 15 | Queued; existing work retained |
| [Level 8](spell-levels/08-level-8.md) | 16 | 0 | 2 | 0 | 14 | Queued; existing work retained |
| [Level 9](spell-levels/09-level-9.md) | 15 | 0 | 2 | 0 | 13 | Queued; existing work retained |

## Reporting after each batch

Report the current level and total; Complete / Partial / DM-guided / Not-started counts; the actual spells and shared mechanics improved; remaining blockers; and whether the change is local, pushed or confirmed live. Counts come from this review, not the result-recipe inventory. A test-only or documentation-only batch does not complete another spell.

## Current blockers and reuse

Finish cantrip target contracts, secondary effects, conditions and typed casting requirements; extend the optional one-use bonus flow to remaining check/save entry points; then finish attack/item riders, persistent lights/entities, movement and environmental modes. Reuse the current saved attack/save, movement, condition, duration and DM-decision engines. Maintain the [sixteen original requirements](SPELL_SYSTEM_ROADMAP.md); this changes sequencing and reporting, not scope.

The cantrip rules and profiles were reviewed individually. Higher-level rows preserve the current catalog/profile baseline and inspected narrative branches; their full end-to-end acceptance review occurs when that level becomes current. No uncertain path is promoted to Complete.

Lifecycle completion is separate from result-recipe support. Existing implementations are retained and must meet their full per-spell acceptance gate before promotion. Shared components/campaign handling and protected private casting remain explicit blockers. Duration/mode limits, unsupported geometry and disconnected processing are listed where relevant.

## Secondary catalog measures

0/368 spells are classified Complete. 87/368 (23.6%) have supported result recipes. These measure different things. The former rough overall roadmap estimate is historical; spell-level lifecycle counts are now the primary progress measure.

Review date: 2026-12-17. Basis: Actual 368-spell catalog and current execution/guided profiles; individual cantrip rules reviewed, including saved target contracts and physical turn timing with recorded legacy review. Higher-level end-to-end acceptance remains queued in level order. All sixteen original requirements remain in scope.; catalog sweep audit and local shared cantrip area/mode batches; no new live completion claims; local optional Guidance/Resistance check and save integration, with incomplete specialized-entry and release gates retained. Release state must be taken from the verified release report; an audit file is not deployment evidence.
