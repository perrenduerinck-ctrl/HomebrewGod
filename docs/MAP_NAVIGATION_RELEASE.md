# Puzzle-map navigation repair

The user prioritized this repair before more spell implementation. This batch improves navigation; it does not claim to complete every future map feature.

- Fixed: tile Focus buttons were underneath the floating toolbar, and inactive tile actions could stop receiving clicks after a refresh. DM actions now remain visible below the toolbar. Player boards do not display editing actions.
- Fixed: ordinary saved-map selection left puzzle focus active. Selecting an ordinary map now explicitly switches to the single-map view.
- Fixed: a selected floor could override the board or focused tile. Explicit room/puzzle choices leave that floor view, while keeping all saved locations, floors, tile images and their records.
- Improved: direct **Puzzle board** and **Focus tile** controls avoid reopening Map Builder for routine navigation. The original Center Board control still works.
- Improved: **Reset view** resets zoom and map position together. Choosing a focused tile or returning to the board also restores a usable view.
- Improved: unrelated room refreshes retain unchanged tile elements and keyboard focus. Floor selection and a player's independent floor browsing still work.
- Improved: the floating toolbar scrolls horizontally, and the tile picker stays compact on small screens.

## Acceptance and publication

Local implementation and regression verification: **complete**. Candidate pushed in [PR 133](https://github.com/perrenduerinck-ctrl/HomebrewGod/pull/133); current-head release checks, publication and independent live confirmation remain **pending** in this source checkpoint.

Validation: 46 browser tests passed across puzzle navigation, floors, fog, objects, puzzle interactions, map layout, game feel and performance. The final floor and authenticated navigation group passed 16/16 (including changing rooms without inheriting an old floor). Its three full authenticated journeys checked: actual images load, nonzero scrolling resets, room ticks retain the focused tile, saved floors can be revisited, ordinary maps survive reload, and a separate player follows board/tile/floor changes. Independent player floor browsing is covered separately. All 2,096 unit cases plus 8 puzzle and 8 object model cases passed, along with syntax, imports and catalog validation. The final focused map/cache group passed 7/7; its additional cache case was added after the full unit run.

The final visual follow-up passes 13 map/layout checks, including the three authenticated journeys with actual phone picker and first-column Focus clicks. Missing screen-reader-only styling no longer expands the floor toolbar. Phones keep one scrolling toolbar row; safe grid alignment keeps oversized boards reachable, and returning to the board no longer triggers a second delayed recenter. Desktop and phone screenshots were reviewed.

The new authenticated journeys are included in `test:stage8:browser`; they must run with Firestore and Auth emulators. Floor behavior and cache tests remain in the existing release gates. The new startup and floor imports invalidate older cached versions while retaining historical aliases and the existing spell module cohort.

No saved-content migration or security-rule change is included. This does not add a new floor/token transfer workflow or change puzzle solutions. Future improvements can address explicit tile-editing mode, fit-to-screen behavior for very large boards, image retry guidance, and navigation history after this repair is confirmed live.

Spell progress is unchanged by this batch: cantrips **45/45 Playable (100%)**, Level 1 **24/57 Playable (42.1%)**, catalog **75/368 Playable (20.4%)** in the released base. PR 132's additional two level-one spells remain a separate checked, open release; the Dissonant Whispers draft is preserved separately.
