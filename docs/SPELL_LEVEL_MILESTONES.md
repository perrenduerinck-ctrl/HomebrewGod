# Spell playability by level

Generated from the existing catalog review by `pnpm audit:spell-completion`. The primary milestone is **Playable**, with reasonable recorded DM resolution where automation is unavailable. A valid result recipe alone is not acceptance evidence.

Work order: **Cantrips → Level 1 → Levels 2–9 individually**. Advance when every spell at the current level is Playable or better. Preserve existing higher-level work and saved content.

**Not Started:** no meaningful spell-specific casting functionality. **Partial:** some core work exists, but essential playability or its evidence is incomplete. **Playable:** all applicable essential mechanics work, including reasonable DM-controlled resolution. **Advanced:** additional reviewed automation and complex interactions. **Complete:** all intended mechanics, optional features and polish are implemented and verified.

DM-guided describes the resolution method, not a separate completion rank. Narrative answers and judgments remain genuine DM decisions.

Catalog: **101/368 (27.4%) Playable or better**. Fully Complete: **0/368 (0.0%)**. 267 preserved higher-level profiles still need per-spell essential acceptance review when their level becomes current.

**Current milestone: Level 1 — 50/57 (87.7%) Playable or better.**

| Milestone | Total | Not Started | Partial | Playable | Advanced | Complete | Playable or better | State |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [Cantrips](spell-levels/00-cantrips.md) | 45 | 0 | 0 | 45 | 0 | 0 | 100.0% | Playable milestone met |
| [Level 1](spell-levels/01-level-1.md) | 57 | 7 | 0 | 50 | 0 | 0 | 87.7% | Current |
| [Level 2](spell-levels/02-level-2.md) | 57 | 38 | 17 | 2 | 0 | 0 | 3.5% | Queued; existing work retained |
| [Level 3](spell-levels/03-level-3.md) | 47 | 32 | 14 | 1 | 0 | 0 | 2.1% | Queued; existing work retained |
| [Level 4](spell-levels/04-level-4.md) | 39 | 31 | 7 | 1 | 0 | 0 | 2.6% | Queued; existing work retained |
| [Level 5](spell-levels/05-level-5.md) | 41 | 25 | 14 | 2 | 0 | 0 | 4.9% | Queued; existing work retained |
| [Level 6](spell-levels/06-level-6.md) | 31 | 25 | 6 | 0 | 0 | 0 | 0.0% | Queued; existing work retained |
| [Level 7](spell-levels/07-level-7.md) | 20 | 15 | 5 | 0 | 0 | 0 | 0.0% | Queued; existing work retained |
| [Level 8](spell-levels/08-level-8.md) | 16 | 14 | 2 | 0 | 0 | 0 | 0.0% | Queued; existing work retained |
| [Level 9](spell-levels/09-level-9.md) | 15 | 13 | 2 | 0 | 0 | 0 | 0.0% | Queued; existing work retained |

## Essential acceptance

Review casting and targeting; applicable attacks/saves, damage/healing and effects; actual resources/upcasting and actions; concentration/duration and cleanup; reliable saving and multiplayer; and a usable recorded DM resolution path. Irrelevant mechanics require an explicit not-applicable reason. Missing or unreviewed essentials prevent Playable status. Security, data integrity and multiplayer protections remain mandatory.

## Deferred optional enforcement and polish

- Material ingredient tracking — planned campaign enforcement defaults to disabled.
- Costly component consumption — planned campaign enforcement defaults to disabled.
- Ammunition tracking — planned campaign enforcement defaults to disabled.
- Equipment and free-hand enforcement.
- Advanced verbal and somatic restrictions.
- Custom spell animations and visual polish.
- Rare or unusual interactions.

These do not block Playable. Preserve catalog data and implemented behavior; defer configurable campaign settings until Phase 4 and visual polish until Phase 5. Advanced automation such as automatic geometry, special senses and rare interaction handling can remain DM-reviewed during the breadth-first sweep.

## Review and reporting

After each batch, report the current level, five classification counts, Playable-or-better and fully Complete percentages, actual changes, essential blockers, deferred optional features, and local/pushed/confirmed-live status. Recipe support remains secondary: 97/368 (26.4%). A documentation-only reclassification does not claim new automation.

The earlier strict audit is retained in `data/spellCompletionLegacyAudit.json`; historical batch reports and testing evidence are preserved. Higher-level generic profile support is not silently promoted without essential per-spell review. See [the roadmap](SPELL_SYSTEM_ROADMAP.md) and [current sweep](SPELL_SWEEP_PROGRESS.md).

Review date: 2027-01-01. Basis: Preserved individual cantrip and narrative-workflow review plus C01–C14a release evidence; revised essential Playable acceptance with explicit DM resolution. Optional enforcement/advanced automation deferred. Higher-level generic profiles remain pending individual review. Local Friends work is separately identified; no new live release is claimed. L1C reuses prior acceptance evidence and verifies three senses, four target-bound buffs and Alarm through actual focused native/model/browser checks; no higher-level re-audit or optional enforcement required. L1D environment utilities accepted through 12 model, 5 native and 10 desktop/phone cases. L1E verifies Burning Hands and Thunderwave damage plus original-area environmental tasks; bounded cone/directional-cube capture and safe native secondary actor copies are tested. Actual authenticated named-map acceptance: 12 cantrip casts, 11 Level 1 casts/modes/rituals and all nine unchanged creator/multiclass journeys now pass, retaining their prior effects/duration/cleanup evidence. L1G individually verifies Dissonant Whispers through mapped Bard casting, limited-use monster payment, saved Wisdom/deafness outcomes, current-speed target reaction movement and explicit DM alternate/historical/legacy decisions. No higher-level spell reclassification. L1H verifies Entangle ground, recorded action-paid escape and original-cast cleanup through actual mapped/native/UI flows; higher-level work remains unchanged. L1I individually verifies Hideous Laughter initial/repeat/damage/expiry endings and one-creature payment using preserved condition foundations. Higher-level generic profiles remain pending individual review. L1J individually verifies Grease initial/later saves, persistent nonconcentration ground, original DC, real payment, duplicate-safe trigger receipts and independent prone cleanup; full local release gates pass (2,176 unit/static/data/build, 601 native, three actual mapped desktop/phone journeys). No new live claim. L1K individually verifies Sleep and Color Spray whole-HP pool casting/payment, recorded eligibility/ties, ordinary conditions, paid wake/damage/expiry and original physical caster turn cleanup. Thirty-one models, eight focused native cases and seven actual mapped desktop/phone journeys pass; broader release gates are pending. No higher-level promotion. L1N individually verifies Mage Armor actual casting/payment, original eligibility, shared base-AC projection, eight-hour timing, action dismissal, protected history/current-AC updates, native permissions/concurrency and actual mapped desktop/phone sheet/reload cleanup. All broad local gates pass. No higher-level reclassification.; L1Y independent current-main outline and persistent-environment integration retains original evidence and changes only three spell reviews; canonical and broad current-main essential acceptance now passes, with hosted release checks still pending; L1Z reviews only Unseen Servant after actual token/casting/command/cleanup acceptance, preserving the other367 reviews L1AD individually verifies the actual2014 Wrathful Smite pre-cast first-hit/fear/Action-check lifecycle through canonical Paladin/public-monster full-map desktop/phone ordinary/upcast/reload/expiry journeys and native concurrency/SDK checks.57 generated-website journeys and14 related native cases pass. Only its spell review changes;367 others remain intact.. Release status comes from the verified release report.
