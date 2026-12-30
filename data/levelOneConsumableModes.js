import {GOODBERRY_PROFILE} from '../spells/spellConsumables.js';
export const LEVEL_ONE_CONSUMABLE_MODES=Object.freeze({
 goodberry:{version:4,maxActive:null,recastEndsExisting:false,modes:[{
  id:'create-berries',label:'Create a finite berry supply',
  instructions:'Create up to 10 magical berries in the caster’s hands. A creature uses its own action to eat one berry, restoring 1 HP and receiving enough nourishment for one day. Any berry not consumed within 24 hours of the original casting loses its potency. Higher slots add no berries, healing or duration. Actual possession, transfer, feeding and food rulings are DM decisions; do not invent range, creature behavior or additional healing. Record already-resolved table uses separately so HP or actions are not charged twice.',
  prompts:['Choose the actual created quantity, from 1 to 10, in the original caster’s hands. Casting pays one action and the actual selected slot; no healing occurs during creation.','For ordinary eating, verify the actual public creature has and can eat a berry. Use its own real action and normal healing restrictions/current body. One berry is consumed even when healing is prevented or HP is already full.','Record one creature-day of nourishment with the actual use. Food, hunger and unusual feeding judgments remain with the DM; do not invent extra HP or automatic hunger/exhaustion changes.','The original casting starts 24-hour potency for this supply. Independent recasts do not replenish or extend an older supply. Preserve every actual use and ordinary completed world changes.'],
  duration:{kind:'timed',seconds:86400,concentration:false,label:'Berries potent for 24 hours — original casting is instantaneous'},consumable:GOODBERRY_PROFILE
 }]}
});
