# Homebrew God Ruleset Policy

## Active rules mode

Homebrew God currently supports **Legacy 5e (2014)** only.

- Ruleset ID: `dnd5e-2014`
- Rules mode: `legacy-2014`
- Edition label: `2014`
- Current catalog policy: `srd-plus-labeled-legacy`

The character creator must not silently combine 2014 and 2024 mechanics.
Content explicitly labeled `2024` or `dnd5e-2024` is incompatible with the
active creator and must not appear as selectable 2014 content.

Future 2024 support must use a separate rules mode with separate validation,
progression tables, content metadata, and saved-character compatibility rules.

## Catalog scope

The built-in catalog includes:

1. SRD 5.1 material, labeled `SRD 5.1 (CC BY 4.0)`.
2. Additional legacy 5e catalog entries, labeled
   `Legacy 5e supplement (non-SRD)`.

The generic non-SRD label records the current provenance boundary without
claiming that an entry is part of SRD 5.1. Exact publication-level citations
can be added as the content audit proceeds, but an unlabeled non-SRD entry is
not permitted in the built-in catalog.

## Explicit Homebrew God spell selections

At the user's request, the additional subclass spell set may select 2014 or 2024 spell mechanics. Each selection carries a separate `mechanicsEdition` and reason, displayed as a homebrew choice. Character progression, eligibility, and multiclass slot calculations continue to use the active 2014 framework. This exception does not import 2024 class features or silently replace existing catalog spells. SRD 5.2.1 adaptations are attributed in `SRD-5.2.1-ATTRIBUTION.txt`.

## Explicit spell-weapon campaign rule (local development)

The public repeat-attack workflow has a versioned campaign choice for close-range
attack effects. The homebrew default measures proximity from the floating weapon;
the DM can instead select the caster. This is a visible Homebrew God resolution
choice, not a silent change to the selected spell or character rules edition.
Sight and fear checks belong to the caster. Attack statistics retain the class
source selected and paid for at the original casting; current roll modifiers and
conditions, including the caster's current body, still apply.

Owner requests bind the current rule. Launched attacks retain their saved rule and
positions when the campaign setting later changes. Known footprint distances can
resolve proximity; ambiguous vertical extent needs a DM decision. Unknown profile
versions are retained for review. This scoped setting does not constitute complete
campaign rules, components, 2024 support or private automation.

## Random movement and current creature conditions

Infestation follows its existing 2014 catalog entry. A failed save applies poison damage and a five-foot move selected by one d4. The four directions are north, south, east and west; a blocked rolled route leaves the creature in place. Map top is explicitly labeled north in the preview and confirmed by the DM. The move requires a usable speed of at least five feet, uses no remaining-turn movement and provokes no opportunity attack. The DM resolves other movement modes, unsupported surfaces, unmarked blockers and private context. Reference: [Infestation spell rules](https://www.aidedd.org/dnd/sorts.php?vo=infestation).

The transaction verifies the creature before damage and then applies the resulting eligibility. Temporary HP can absorb the hit without preventing movement. Damage can end Hypnotic Pattern's own restrictions before the move, while a creature reduced to zero HP cannot move. Original and current-body conditions and current public aura effects both count. Manual monster condition lists remain present through damage and rest and are included in casting restrictions. Preserved unfamiliar records remain available for DM review.
