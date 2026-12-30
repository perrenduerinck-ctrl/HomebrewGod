import {SPELL_EFFECT_CACHE_VERSION,spellEffectCacheVersion} from './fixtures/spell-effect-release-cache.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BUILDER_STEPS,
  clampStepIndex,
  getExactBuilderStepById,
  getStepById,
  getStepIndex
} from "../characterCreator/configuration.js";
import {
  calculateAbilityModifier,
  calculateAbilityModifiers,
  calculateProficiencyBonus,
  calculateRuleManualHp,
  calculateRuleRolledHp,
  calculateRuleSavingThrowModifier,
  deriveAbilityBaseFromFinalScores
} from "../characterCreator/rulesMath.js";

const testDirectory = path.dirname(
  fileURLToPath(import.meta.url)
);
const root = path.join(
  testDirectory,
  ".."
);

function readSource(relativePath) {
  return fs.readFileSync(
    path.join(root, relativePath),
    "utf8"
  );
}

test("builder configuration is independent from the creator controller", () => {
  assert.deepEqual(
    BUILDER_STEPS.map((step) => step.id),
    [
      "basics",
      "class",
      "background",
      "species",
      "abilities",
      "equipment",
      "spells",
      "review",
      "save"
    ]
  );
  assert.equal(getStepById("missing").id, "basics");
  assert.equal(getExactBuilderStepById("missing"), null);
  assert.equal(getStepIndex("spells"), 6);
  assert.equal(clampStepIndex(Infinity), 0);
  assert.equal(clampStepIndex(999), 8);
});

test("standalone character calculations live in the rules module", () => {
  assert.equal(calculateAbilityModifier(18), 4);
  assert.deepEqual(
    calculateAbilityModifiers({
      str: 18,
      dex: 9
    }),
    {
      str: 4,
      dex: -1,
      con: 0,
      int: 0,
      wis: 0,
      cha: 0
    }
  );
  assert.deepEqual(
    deriveAbilityBaseFromFinalScores(
      { str: 18, dex: 11 },
      { str: 2, dex: 1 }
    ),
    {
      str: 16,
      dex: 10,
      con: 10,
      int: 10,
      wis: 10,
      cha: 10
    }
  );
  assert.equal(calculateProficiencyBonus(9), 4);
  assert.equal(
    calculateRuleSavingThrowModifier({
      abilityModifier: 3,
      proficiencyBonus: 2,
      proficient: true,
      bonus: 1
    }),
    6
  );
  assert.equal(
    calculateRuleRolledHp({
      hitDie: "d8",
      level: 3,
      constitutionModifier: 2,
      rolls: [8, 1]
    }),
    23
  );
  assert.equal(
    calculateRuleManualHp({
      manualOverride: 0
    }),
    1
  );
});

test("characterCreator/index.js remains the browser-facing coordinator", () => {
  const creator = readSource(
    "characterCreator/index.js"
  );
  const app = readSource("app.js");
  const index = readSource("index.html");

  assert.equal(
    fs.existsSync(
      path.join(root, "characterCreator.fixed.js")
    ),
    false
  );
  assert.match(
    creator,
    /from "\.\/configuration\.js"/
  );
  assert.match(
    creator,
    /from "\.\/realtimePersistence\.js"/
  );
  assert.match(
    creator,
    /from "\.\/catalogs\.js"/
  );
  assert.match(
    creator,
    /from "\.\/rendering\.js"/
  );
  [
    "basics",
    "class",
    "background",
    "species",
    "abilities",
    "equipment",
    "spells",
    "review",
    "finish"
  ].forEach((stepName) => {
    assert.match(
      creator,
      new RegExp(
        `\\./steps/${stepName}Step\\.js`
      )
    );
  });
  assert.doesNotMatch(
    creator,
    /const BUILDER_STEPS\s*=/
  );
  assert.doesNotMatch(
    creator,
    /deps\.onSnapshot\s*\(/
  );
  [
    "connectSection19Backgrounds",
    "connectSection19Characters",
    "connectSection19Classes",
    "connectSection19Listener",
    "connectSection19Species",
    "getSection19RoomCollection",
    "readSection19SnapshotRecords",
    "stopSection19Listener"
  ].forEach((removedHelper) => {
    assert.doesNotMatch(
      creator,
      new RegExp(`\\b${removedHelper}\\b`)
    );
  });
  assert.doesNotMatch(
    creator,
    /function calculateRule(?:ManualHp|RolledHp|SavingThrowModifier)/
  );
  assert.doesNotMatch(
    creator,
    /function calculateAbilityModifier/
  );
  assert.match(
    app,
    /import\(\s*"\.\/characterCreator\/index\.js(?:\?[^"']+)?"\s*\)/
  );
  const imports = JSON.parse(index.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  for (const path of ['./characterCreator/spellPicker.js', './characterCreator/steps/spellsStep.js', './characterCreator/viewPosition.js']) {
    const current = path + '?v=creator-spell-dropdown-20261229b';
    assert.equal(imports[path], current);
    for (const [key, value] of Object.entries(imports)) if (key.split('?')[0] === path) assert.equal(value, current, key);
  }
  assert.equal(imports['./characterCreator/index.js'],'./characterCreator/index.js?v='+spellEffectCacheVersion('characterCreator/index.js'));
  assert.equal(imports['./characterCreator/index.js?v=maximum-hp-core-20261209'],imports['./characterCreator/index.js']);
  assert.equal(imports['./characterCreator/fieldLimits.js?v=creator-fix-pass-20260730'],imports['./characterCreator/fieldLimits.js']);
  for (const [bare, legacy] of [
    ["./characterCreator/steps/reviewStep.js", "./characterCreator/steps/reviewStep.js?v=dm-preview-class-state-20260829"],
    ["./characterCreator/spellSources.js", "./characterCreator/spellSources.js?v=canonical-spell-sources-20260802"],
    ["./characterCreator/spellChoices.js", "./characterCreator/spellChoices.js?v=optional-spell-choices-20260803"],
    ["./characterCreator/steps/classStep.js", "./characterCreator/steps/classStep.js?v=class-workflow-20261024"],
      ["./characterCreator/steps/multiclassStep.js", "./characterCreator/steps/multiclassStep.js?v=dm-preview-class-state-20260829"],
    ["./characterCreator/steps/spellsStep.js", "./characterCreator/steps/spellsStep.js?v=dm-preview-class-state-20260829"],
    ["./characterCreator/classSpellReconciliation.js", "./characterCreator/classSpellReconciliation.js?v=class-workflow-20261024"],
    ["./characterCreator/persistence.base.js", "./characterCreator/persistence.base.js?source=initiative-reliability-20260905"],
    ["./characterCreator/steps/finishStep.js", "./characterCreator/steps/finishStep.js?v=dm-preview-class-state-20260829"]
  ]) {
    assert.equal(imports[bare], imports[legacy], bare + " must load one coordinated release module");
    const legacySuffix = bare.endsWith("spellSources.js") ? "?v=spell-targets-and-grants-20261124" : bare.endsWith("persistence.base.js") ? "?v=maximum-hp-core-20261209" : bare.endsWith("spellsStep.js") ? "?v=creator-spell-dropdown-20261229b" : bare.endsWith("/classStep.js") ? "?v=creator-choice-audit-20261122" : bare.endsWith("multiclassStep.js") ? "?v=bard-cleric-choices-20261122" : "?v=spell-readiness-20261121";
    assert.equal(imports[bare], bare+"?v="+spellEffectCacheVersion(bare,legacySuffix.slice(3)));
  }
});
