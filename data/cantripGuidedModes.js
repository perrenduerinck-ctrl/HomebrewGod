import {CONTROLLED_CANTRIP_PROFILES} from '../spells/controlledCantripProfiles.js';
// Catalog-backed modes. Environmental facts and narrative consequences remain
// explicit DM questions; selecting a mode never changes map objects by itself.
const instant={kind:'instantaneous',seconds:null,concentration:false,label:'Instantaneous'};
const timed=(seconds,label)=>({kind:'timed',seconds,concentration:false,label});
const mode=(id,label,instructions,duration=instant,prompts=[])=>({id,label,instructions,duration,prompts:[...prompts,'Identify the actual object or location, check range and prerequisites, and record the applied change or why it has no effect.']});
const profile=(maxActive,modes,recastEndsExisting=false)=>({version:1,maxActive,recastEndsExisting,modes});
const hour=timed(3600,'1 hour'),minute=timed(60,'1 minute');
export const CANTRIP_GUIDED_MODES=Object.freeze({
 ...CONTROLLED_CANTRIP_PROFILES,
 'control-flames':profile(3,[
  mode('expand','Expand flame','Choose nonmagical flame inside a 5-foot cube and nearby fuel. The DM checks fuel, the permitted expansion and any resulting fire.'),
  mode('extinguish','Extinguish flame','Extinguish nonmagical flame inside the chosen 5-foot cube.'),
  mode('light','Alter flame light','Alter the nonmagical flame’s light within the catalog rules. Record the original light settings for restoration.',hour),
  mode('shape','Simple flame shapes','Create simple shapes in the chosen nonmagical flame; record the shape and its original state.',hour)
 ]),
 'shape-water':profile(2,[
  mode('move','Move water','Move water within the chosen 5-foot cube. The DM checks the allowed direction, distance and lack of damaging force.'),
  mode('shape','Simple water shapes','Form simple shapes in the chosen water; record their location and motion.',hour),
  mode('appearance','Color or opacity','Change the chosen water’s color or opacity; record its original appearance.',hour),
  mode('freeze','Freeze water','Freeze the chosen water only if no creature is inside. Record the frozen region and restoration.',hour,['Confirm that no creature is inside the water.'])
 ]),
 'mold-earth':profile(2,[
  mode('excavate','Excavate loose earth','Choose loose earth in a 5-foot cube. The DM checks material, movement limits and support; record where it was deposited.'),
  mode('surface','Shapes or colors','Create shapes or colors on the chosen earth or stone; record the original appearance.',hour),
  mode('terrain','Difficult or normal terrain','Change the chosen ground’s terrain within the catalog rules; record the original terrain for cleanup.',hour,['Record any campaign ruling for duration or material limits where the abbreviated catalog is insufficient.'])
 ]),
 druidcraft:profile(null,[
  mode('weather','Weather sign','Create a harmless sign predicting local weather for the next 24 hours. The sign lasts one round; the forecast is a DM decision.',timed(6,'1 round (6 seconds)'),['The DM supplies the local forecast; the app does not invent future weather.']),
  mode('plant','Bloom or open a plant','Instantly make a flower bloom, a seed pod open, or a leaf bud bloom.'),
  mode('sensory','Harmless sensory effect','Create an instantaneous harmless sensory effect inside a 5-foot cube.'),
  mode('flame','Light or snuff a small flame','Light or snuff a candle, torch, or small campfire; identify the actual source.')
 ]),
 prestidigitation:profile(3,[
  mode('sensory','Harmless sensory effect','Create an instantaneous harmless sensory effect.'),
  mode('flame','Light or snuff a small flame','Light or snuff a candle, torch, or small campfire.'),
  mode('clean','Clean or soil','Instantly clean or soil an object no larger than 1 cubic foot.'),
  mode('temperature','Chill, warm, or flavor','Affect up to 1 cubic foot of nonliving material; record its original state.',hour),
  mode('mark','Color, mark, or symbol','Mark the chosen object or surface; record its original appearance.',hour),
  mode('trinket','Hand-sized trinket or image','Create a hand-sized nonmagical trinket or illusory image. End it at the end of the caster’s next turn. Automatic physical-turn cleanup is not yet connected for this mode.',{kind:'special',seconds:null,concentration:false,label:'Until the end of your next turn — DM tracks the turn'})
 ]),
 thaumaturgy:profile(3,[
  mode('voice','Booming voice','Make the caster’s voice up to three times as loud.',minute),
  mode('flame','Alter flame appearance','Make flames flicker, brighten, dim, or change color; record original settings.',minute),
  mode('tremors','Harmless tremors','Create harmless ground tremors.',minute),
  mode('sound','Instantaneous sound','Create a sound at a chosen point within range.'),
  mode('door','Open or shut','Open or slam shut an unlocked door or window; check the actual lock and object.'),
  mode('eyes','Alter eye appearance','Change the appearance of the caster’s eyes.',minute)
 ]),
 'minor-illusion':profile(1,[
  mode('sound','Illusory sound','Create a sound within the spell’s volume limits. Record its location, timing, observers and any later examination.',minute,['Resolve action-based Intelligence (Investigation) checks against the saved spell DC; record who discerns the illusion.']),
  mode('image','Illusory object image','Create an object image no larger than a 5-foot cube. It produces no sound, light, smell or other senses. Physical interaction reveals it; record which observers discern it.',minute,['Resolve action-based Intelligence (Investigation) checks against the saved spell DC. The app does not decide belief or edit individual visibility.'])
 ],true)
});
