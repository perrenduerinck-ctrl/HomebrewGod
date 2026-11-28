# Expansion work in progress

Requested scope: complete the five follow-up areas from the shared preset refactor.
The full request is not complete and this branch has not been published.

## Checkpoint 1 — implemented and checked

- Shared catalog repairs for Hypnotic Pattern, Major Image, Create Bonfire,
  Flaming Sphere, Primal Savagery, Disintegrate, Meteor Swarm, and Spirit Guardians.
- Additional immediate damage and Fear condition recipes.
- Timed AC/speed buffs: Shield of Faith, Barkskin, Longstrider. Shared buff editor,
  source tracking, same-spell stacking suppression, concentration/duration cleanup.
- Cloudkill turn/entry damage, scaling, ten-minute lifetime and once-per-caster-turn
  drift. Heavy obscurity, wind dispersal, sinking, and path detection are still DM work.
- Catalog coverage is now 52 supported result recipes / 316 manual spell rule sets.

Checks: pnpm test passed (output/expand-full-checks2.log); 18 outcome tests,
10 area tests, preset tests, 11 Spell Creator browser tests, 10 Firestore outcome
permission tests, and the renamed library-to-character cast browser test passed.

## Remaining authorized work

- Expand immediate healing and mixed damage choices (Flame Strike upcasting chooses
  fire or radiant; do not invent a fixed choice). Other special damage rules remain.
- Additional condition endings and buffs, area entry/exit and moving auras.
- Summon stat-block selection, token creation, initiative/control and cleanup.
- Transformation stat blocks, separate form HP, overflow/reversion and cleanup.
- Full multiplayer release checks, commit/review, publishing, and live checks after
  the complete scope is ready. Existing user authorization to publish persists.

Existing vfx/tokenAutomation.js and tokens/index.js support summon creation and
appearance-only transforms. The latter is NOT mechanical polymorph: do not claim
it handles statistics or form HP. No additional automation for those types has
been enabled at this checkpoint.
