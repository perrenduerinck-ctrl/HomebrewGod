# Character creator spell-level menus

Spell-level sections can open and close repeatedly, including levels containing chosen spells and results expanded by search or the selected-only filter. An explicit close overrides automatic opening. Changing a filter starts a fresh result view; expanding/collapsing a level does not change spell selections or saved character data.

The creator previously restored every open section after replacing its contents, including the section the user had just closed. The position/focus restoration now excludes the disclosure being activated while preserving surrounding sections. The picker also remembers explicit closed levels rather than forcing selected/search groups back open. The delegated click cancels the duplicate native toggle, and the header retains keyboard focus.

Regression coverage exercises repeated opening/closing, empty and selected levels, changing searches, selected-only filtering, Enter/Space, chosen cantrip preservation and the actual creator at desktop/phone sizes. The original implementation failed at the first close in both viewport sizes.

This is a separate repair based on the published main branch. Paused spell-automation work and saved content remain intact. Spell coverage does not change: the published baseline has **41/57 Level 1 spells Playable (71.9%)**, **92/368 catalog spells Playable (25.0%)**, and **45/45 cantrips Playable**. Advanced/Complete remain zero. Source changes and release status are tracked by this repair's pull request.
