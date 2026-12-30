const operation=(id,label,ends=false)=>({id,label,cost:'free',ends});
const cleanup=(label,instructions,prompts)=>({version:1,label,instructions,prompts});
export const LEVEL_ONE_PERSISTENT_ENVIRONMENT_MODES=Object.freeze({
 'fog-cloud':{
  version:2,maxActive:1,recastEndsExisting:true,
  cleanup:cleanup('Restore the original fog and visibility changes','After the original hour, original concentration, dispersing wind or dispelling ends this cast, remove only its actual fog marker and visibility adjustments. Restore the recorded prior state. Do not remove other fog, lighting, conditions or newer casts.',[
   'Checked the original center, paid radius, map/floor and actual visibility changes recorded when this cast became active.',
   'Removed only this original fog and restored prior visibility; unrelated fog, lighting and effects remain.'
  ]),
  modes:[{
   id:'obscuring-fog',label:'Fixed obscuring fog',
   instructions:'Choose the actual center within 120 feet. The original sphere has radius 20 feet per paid slot level and spreads around corners. Its area is heavily obscured for up to one hour with concentration, or until wind of at least ten miles per hour disperses it. The DM applies the actual fog/visibility marker and checks each relevant creature’s current position and senses before resolving sight-dependent attacks. Fog is not a permanent Blinded condition. Higher slots enlarge the radius and do not extend duration or deal damage.',
   duration:{kind:'timed',seconds:3600,concentration:true,label:'Up to 1 hour — concentration'},
   environment:{version:1,shape:'sphere',rangeFeet:120,baseSizeFeet:20,sizePerExtraSlotFeet:20},
   prompts:[
    'Record the actual original point, map/floor, elevation and paid radius shown on this card. Check range and paths around corners; no creature saving throw or HP change occurs.',
    'Apply the actual fog/visibility controls or recorded table ruling and save prior visibility. Review actual sight, special senses and creature entry/exit before sight-dependent rolls; the app does not invent blindness or sight through the fog.',
    'Check real wind: at least ten miles per hour disperses this cast. Record ongoing visibility/wind changes or the actual dispersal. Original concentration ending and the original hour also stop the fog.',
    'On any ending, restore only this cast’s actual changes and record its separate environmental cleanup. Recasting uses a new paid cast; it never silently migrates or deletes the old cleanup.'
   ],
   control:{version:1,contextPolicy:'dm-fixed-effect',operations:[operation('visibility-review','Record actual obscurity, creature positions, senses and wind'),operation('wind-end','Record dispersing wind and ending',true),operation('end-concentration','End original concentration',true)]}
  }]
 },
 'floating-disk':{
  version:2,maxActive:null,recastEndsExisting:false,
  cleanup:cleanup('Remove the original disk and resolve its carried load','After the original hour, overload, excessive distance or dispelling ends this disk, remove its actual marker. Resolve where its real load goes using the normal map/inventory controls and a recorded DM ruling. Preserve other disks and unrelated objects; ending this spell never invents damage.',[
   'Identified the original disk, its actual location and its recorded current load.',
   'Removed only this disk and recorded the actual resting/falling load, keeping unrelated disks and objects.'
  ]),
  modes:[{
   id:'carrying-disk',label:'Following load-bearing disk',
   instructions:'Place a three-foot-diameter, one-inch-thick disk in an actual visible unoccupied space within thirty feet, floating three feet above the ground. It carries up to five hundred pounds; greater load ends it and the real load falls. It stays still while the caster is within twenty feet, otherwise following to stay within twenty feet. Review the actual route: it cannot cross an elevation change of ten feet or more. More than one hundred feet between original caster and disk ends it. It lasts one hour without concentration; higher slots add no benefit. Ritual casting uses its normal additional ten minutes without a slot.',
   duration:{kind:'timed',seconds:3600,concentration:false,label:'1 hour — no concentration'},
   environment:{version:1,shape:'disk',rangeFeet:30,baseSizeFeet:3,sizePerExtraSlotFeet:0},
   prompts:[
    'Check original visible unoccupied placement within thirty feet, original caster, map/floor, actual ground and three-foot floating height. Apply an actual disk marker using normal DM controls.',
    'Record the real carried objects and total load. More than five hundred pounds ends this disk; record where that actual load falls, without inventing damage.',
    'Review actual caster and disk positions after movement. It remains still within twenty feet and otherwise follows along a possible route. It cannot cross an elevation change of ten feet or more.',
    'A distance greater than one hundred feet ends this disk, including when an obstacle prevents following. Movement and load reviews cost no additional caster action or spell slot.',
    'Keep each original disk independent. At its original hour or earlier ending, remove its marker and record the actual load outcome through the separate cleanup decision.'
   ],
   control:{version:1,contextPolicy:'dm-fixed-effect',operations:[operation('load-route-review','Record actual load, route and caster/disk positions'),operation('overload-end','End disk carrying more than five hundred pounds',true),operation('distance-end','End disk more than one hundred feet from its caster',true),operation('dispelled-end','Record dispelling and original ending',true)]}
  }]
 }
});
