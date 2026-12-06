import assert from "node:assert/strict";
import test from "node:test";
import {
  getDefaultSpellById
} from "../data/defaultSpells.js";
import {
  createSpellTemplateInstruction,
  formatSpellTemplateInstruction
} from "../battleMap/spellTemplates.js";

test("saved and copied homebrew spells derive targeting from range without mutating their record", () => {
  const spell = Object.freeze({ id: "gary-fireball-test", name: "Gary Fireball Test", source: "library", range: "120 feet", animations: { travel: "gary_missile" } });
  const instruction = createSpellTemplateInstruction(spell);
  assert.equal(instruction.supported, true);
  assert.equal(instruction.singleTarget, true);
  assert.equal(instruction.sourceTargetType, "creature");
  assert.equal(instruction.rangeFeet, 120);
  assert.equal(spell.targeting, undefined);
  assert.equal(createSpellTemplateInstruction({ ...spell, range: "Special" }).supported, false);
  assert.equal(createSpellTemplateInstruction({ ...spell, areaOfEffect: { type: "sphere", size: 20 } }).templateShape, "sphere");
});

test("Fire Bolt uses reusable single-target map placement", () => {
  const instruction = createSpellTemplateInstruction(
    getDefaultSpellById("fire-bolt")
  );

  assert.equal(instruction.supported, true);
  assert.equal(instruction.singleTarget, true);
  assert.equal(instruction.sourceShape, "single-target");
  assert.equal(instruction.sourceTargetType, "creature");
  assert.equal(instruction.templateShape, "circle");
  assert.equal(instruction.placementMode, "point");
  assert.equal(instruction.rangeFeet, 120);
  assert.equal(instruction.sizeFeet, 2.5);
  assert.equal(
    formatSpellTemplateInstruction(instruction),
    "Fire Bolt · Range 120 feet · single target"
  );
});

test("Fireball drives a point-placed sphere without merging cast range and radius", () => {
  const instruction = createSpellTemplateInstruction(
    getDefaultSpellById("fireball")
  );

  assert.equal(instruction.supported, true);
  assert.equal(instruction.templateShape, "sphere");
  assert.equal(instruction.placementMode, "point");
  assert.equal(instruction.rangeFeet, 150);
  assert.equal(instruction.sizeFeet, 20);
  assert.equal(instruction.heightFeet, 40);
  assert.equal(instruction.previewOnly, true);
  assert.equal(
    formatSpellTemplateInstruction(instruction),
    "Fireball · Range 150 feet · 20-ft radius"
  );
});

test("cylinder spells preserve their vertical height", () => {
  const instruction = createSpellTemplateInstruction(
    getDefaultSpellById("flame-strike")
  );
  const groundOnlyInstruction =
    createSpellTemplateInstruction(
      getDefaultSpellById("spike-growth")
    );

  assert.equal(instruction.supported, true);
  assert.equal(instruction.templateShape, "cylinder");
  assert.equal(instruction.sizeFeet, 10);
  assert.equal(instruction.heightFeet, 40);
  assert.equal(
    formatSpellTemplateInstruction(instruction),
    "Flame Strike · Range 60 feet · 10-ft radius × 40 ft high"
  );
  assert.equal(
    groundOnlyInstruction.templateShape,
    "cylinder"
  );
  assert.equal(
    groundOnlyInstruction.heightFeet,
    0
  );
});

test("cube areas preserve their side as all three dimensions", () => {
  const instruction = createSpellTemplateInstruction({
    id: "test-cube",
    name: "Test Cube",
    targeting: {
      range: {
        type: "distance",
        feet: 60,
        text: "60 feet"
      },
      target: { type: "point" },
      area: { shape: "cube", side: 15 }
    }
  });

  assert.equal(instruction.templateShape, "cube");
  assert.equal(instruction.sizeFeet, 15);
  assert.equal(instruction.heightFeet, 15);
});

test("Burning Hands drives a caster-origin cone", () => {
  const instruction = createSpellTemplateInstruction(
    getDefaultSpellById("burning-hands")
  );

  assert.equal(instruction.supported, true);
  assert.equal(instruction.templateShape, "cone");
  assert.equal(instruction.placementMode, "direction");
  assert.equal(instruction.rangeText, "Self");
  assert.equal(instruction.sizeFeet, 15);
});

test("Lightning Bolt drives a sized line", () => {
  const instruction = createSpellTemplateInstruction(
    getDefaultSpellById("lightning-bolt")
  );

  assert.equal(instruction.supported, true);
  assert.equal(instruction.templateShape, "line");
  assert.equal(instruction.sizeFeet, 100);
  assert.equal(instruction.widthFeet, 5);
  assert.equal(instruction.placementMode, "direction");
});

test("touch and self spells cast without an area and straight walls retain explicit geometry", () => {
  const cureWounds = createSpellTemplateInstruction(
    getDefaultSpellById("cure-wounds")
  );
  const wallOfFire = createSpellTemplateInstruction(
    getDefaultSpellById("wall-of-fire")
  );

  assert.equal(cureWounds.supported, true);
  assert.equal(cureWounds.singleTarget, true);
  assert.equal(cureWounds.rangeFeet, 5);
  const shield = createSpellTemplateInstruction(getDefaultSpellById("shield"));
  assert.equal(shield.supported, true);
  assert.equal(shield.targetType, "self");
  assert.equal(shield.requiresMapTarget, false);
  assert.equal(wallOfFire.supported, true);
  assert.match(wallOfFire.manualResolution, /Straight wall only/);
});

test('self-centered sphere selection uses its radius without treating unknown ranges as zero',async()=>{
 const {getCreatureSelectionRangeFeet:range}=await import('../battleMap/spellTemplates.js');const instruction=createSpellTemplateInstruction(getDefaultSpellById('destructive-wave'));assert.equal(instruction.rangeType,'self');assert.equal(range(instruction),30);assert.equal(range({rangeType:'distance',rangeFeet:60}),60);assert.equal(range({rangeFeet:null}),null);assert.equal(range({rangeType:'self',templateShape:'cube',sizeFeet:15,rangeFeet:null}),null);
});
