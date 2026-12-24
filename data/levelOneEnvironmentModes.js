// Essential environment utilities retain the actual paid mode and a DM result.
// Existing inventory/terrain state is changed only through normal DM controls.
const mode=(id,label,instructions,prompts)=>({id,label,instructions,duration:{kind:'instantaneous',seconds:null,concentration:false,label:'Instantaneous — actual changes persist'},prompts});
const profile=modes=>({version:1,maxActive:null,recastEndsExisting:false,modes});
const waterPrompts=[
 'Review the actual point/container within 30 feet, original scene/floor and starting contents or fog. No creature body is an open container.',
 'Use the original paid slot: at level L, up to 10 × L gallons, or a cube with side 30 + 5 × (L − 1) feet. Select only this declared mode.',
 'Apply the actual container/environment changes using the normal DM controls or session record, then record the before/after quantities or bounded area and any reviewed consequences. This flow does not change creature HP or invent extra damage.',
 'The instantaneous spell ends after that recorded outcome. Retain its decision and actual environmental changes; do not undo created/destroyed water when time advances. A no-effect/cancelled ruling retains payment and history.'
];
export const LEVEL_ONE_ENVIRONMENT_MODES=Object.freeze({
 'create-or-destroy-water':profile([
  mode('create-container','Create clean water in an open container','Create up to 10 gallons of clean water in an actual open container within 30 feet. Higher slots add 10 gallons per slot above level 1. The DM checks the real container, capacity and resulting water; this is not an attack and does not create water inside a creature.',waterPrompts),
  mode('create-rain','Create rain in a cube','Instead of filling a container, cause rain in a 30-foot cube within 30 feet. Higher slots increase the cube side by 5 feet per slot above level 1. The DM reviews the actual area and records the rain/environmental outcome; no damage or unlisted condition is applied automatically.',waterPrompts),
  mode('destroy-container','Destroy water in an open container','Destroy up to 10 gallons of water in an actual open container within 30 feet. Higher slots add 10 gallons per slot above level 1. The DM reviews actual water and records the amount removed; this does not drain a living creature or arbitrarily destroy another substance.',waterPrompts),
  mode('destroy-fog','Destroy fog in a cube','Instead of removing container water, destroy fog in a 30-foot cube within 30 feet. Higher slots increase the cube side by 5 feet per slot above level 1. The DM reviews the real fog and bounded area, changes its actual marker/visibility as appropriate and records what cleared. This does not automatically dispel unrelated spells.',waterPrompts)
 ]),
 'purify-food-and-drink':profile([mode('purify','Purify nonmagical food and drink','Choose a point within 10 feet. All nonmagical food and drink in its 5-foot-radius sphere is purified and rendered free of poison and disease. The DM checks actual contents and magical status and records the changes. This does not cure a creature, restore HP, purify magical consumables or invent knowledge about secret contents. Higher slots do not expand the area.',[
  'Record the chosen point within 10 feet and its actual 5-foot-radius sphere, original map/floor and relevant nonmagical food/drink.',
  'Review actual poison/disease and magical status privately where needed. The safe shared decision should not disclose secret items or diagnoses.',
  'Apply the real food/drink changes with normal DM inventory/session controls, record the before/after result, and retain that permanent instantaneous outcome. No temporary effect or concentration remains.',
  'Normal casting uses one action and one spell slot. Ritual casting takes an additional ten minutes and no slot; the purification occurs only when casting completes.'
 ])])
});
