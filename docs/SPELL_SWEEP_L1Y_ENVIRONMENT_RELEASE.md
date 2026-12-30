# Level 1: original outlines and persistent environments

This batch makes Faerie Fire, Fog Cloud and Floating Disk Playable using shared mechanics and genuine recorded DM decisions. It is a checked local candidate; push, exact-head checks, merged-main checks and independently confirmed publication are separate steps recorded in its release PR.

| Milestone | Total | Playable | Partial | Not Started | Advanced | Complete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cantrips | 45 | 45 | 0 | 0 | 0 | 0 |
| Level 1 | 57 | 44 | 0 | 13 | 0 | 0 |
| Catalog | 368 | 95 | 67 | 206 | 0 | 0 |

Level 1 is 77.2% Playable; overall coverage is 25.8%. Fully Complete remains 0%. DM-guided describes resolution, not a separate rank. All 365 other spell review rows remain identical to the checked main baseline, including separately preserved Dash/falling prototypes; this release does not count those prototypes as published or accepted main functionality.

## Actual gameplay changes

- Faerie Fire captures the original twenty-foot cube, chosen blue/green/violet color, original creature saves, single slot/action payment and minute of concentration. Failed-save creatures receive timed outlines; actual sight controls attack advantage and suppression of invisibility benefits. Original objects and ten-foot dim light have recorded DM setup and original-ending cleanup. Object-only casts remain usable. Higher slots add no benefit.
- Fog Cloud captures its original point and twenty-foot radius per paid slot level. The actual map preview updates when the slot changes. The DM applies actual obscurity and records visibility, senses and wind rulings. The original hour, concentration, dispersal and cleanup are retained without inventing blindness or sight through walls.
- Floating Disk uses actual map-point placement, its original three-foot diameter, one-hour duration, load/route/distance rules and independent casting. Its existing ritual flow takes 606 seconds without a slot. The DM records actual disk/load movement and consequences; no falling damage or automatic position is invented.
- Shared version-two environment profiles retain original limits and a separate cleanup receipt bound to the actual original ending. Expired environments remain visible beyond recent history until cleanup is recorded. Cleanup cannot charge another resource, clear newer concentration, rewrite the ending or delete unrelated environment state.
- Guided result controls remain disabled through their full in-flight decision, including snapshot redraws. Failed decisions retain editable drafts. Beginning a validated weapon action collapses prior results so they do not cover the next map target; saved results stay available.

## Verification

- Focused checks: 68 outline/environment/legacy models, 176 complete recipe/outcome matrix cases and 15 cache/map/combat cases passed.
- Native local database tests: 11 new owner/DM/concurrency/SDK cases and 310 broader permission, old-spell, condition, control and movement cases passed against unchanged main security rules.
- Browser integration: 93 desktop/phone creator, map, new casting, upcast, ritual, reload, cleanup and overlap cases passed. Seven additional unchanged guided and weapon journeys passed, including the formerly obstructed sheet/combat-bar target selection.
- Every one of 224 registered local gate commands was exercised: 218 passed. Six existing external-rule-mirror comparisons failed because the separate parent `Firebase.js` contains unpublished Dash/falling changes while this candidate intentionally preserves current main rules. Their original assertions and both files are unchanged. These failures are recorded, not treated as passes; all hosted source-owned release gates remain mandatory.
- Final acceptance/count/cache/legacy checks passed 64 cases. The Pages build and targeted 365-row preservation check passed. Historical import aliases, older paid records, custom spell copies, native SDK metadata, map navigation, current-map character placement and the latest spell-menu keyboard repair are preserved.

## Release boundaries and remaining work

No backend rules or dependency versions change. Dash/falling implementations and their checked dependent drafts remain preserved separately pending their backend update. This release uses the existing rules contract and does not silently deploy those permissions.

The character-map action, repeated spell-menu repair and split preview/results interface are independently confirmed live at `81a36c3b2fc71bf9d881e95bdbe5f99f43942385`: all seven main checks and deployment [52706264176](https://github.com/perrenduerinck-ctrl/HomebrewGod/actions/runs/52706264176), fourteen exact public files and eight safe public desktop/phone fixtures passed. That interface publication did not change spell counts; its spell baseline was Level 1 41/57 and catalog 92/368 Playable.

Actual objects, lighting, fog, special senses, loads, routes, hidden bodies and unusual geometry retain explicit DM decisions and normal map/inventory controls. Private facts must stay private. Optional components/equipment/ammunition enforcement, advanced environmental automation, rare interactions and visual polish remain deferred; they do not block Playable. Continue the remaining thirteen Level 1 spells before Level 2.

## Packaging follow-up

The generated Pages artifact now includes the public browser-fixture helper directory as well as its HTML pages. Previously those pages could pass from a source checkout while their packaged helper imports were missing. Thirteen desktop/phone outline and persistent-environment cases pass directly against the generated artifact, with no production writes or substituted local responses. This follow-up does not alter spell counts or the accepted runtime mechanics. PR152 tracks the updated head; every final exact-head and merged-main gate and independent live check remains required.
