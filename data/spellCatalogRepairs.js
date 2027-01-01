// Reviewed corrections applied before canonical spell normalization.
export function repairSpellCatalogData(source){
 const id=source.id;const fixes={
  // Basic Rules (2014), Heroism: higher slots add touched recipients, not HP.
  heroism:String(source.higherLevel||'').trim()?{}:{higherLevel:'Each slot level above 1st adds one willing touched creature. The original casting modifier, start-turn timing and concentration duration stay the same.'},
  // Basic Rules (2014), Animal Friendship: restore the omitted higher-slot text.
  // https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spells#AnimalFriendship
  'animal-friendship':String(source.higherLevel||'').trim()?{}:{higherLevel:'A slot above level 1 allows one additional beast for each extra slot level. Other spell limits and the 24-hour duration stay the same.'},
  // SRD 5.1 / Basic Rules (2014): the old text incorrectly used Dominate Monster's threshold.
  'dominate-beast':{higherLevel:'Slot level 5: up to 10 minutes; level 6: up to 1 hour; level 7 or higher: up to 8 hours. Concentration is required.'},
  'false-life':{healingBySlotLevel:null,temporaryHpBySlotLevel:Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,'1d4 + '+(4+5*i)]))},
  thunderwave:{excludeCaster:true},
  'sword-burst':{excludeCaster:true},
  thunderclap:{excludeCaster:true},
  'conjure-animals':{targetType:'point',placementOnly:true},
  'floating-disk':{targetType:'point',placementOnly:true},
  'unseen-servant':{targetType:'point',placementOnly:true},
  goodberry:{targetType:'self'},
  'hypnotic-pattern':{areaOfEffect:{type:'cube',size:30},targetType:'point'},
  'major-image':{areaOfEffect:{type:'cube',size:20},targetType:'point'},
  'create-bonfire':{areaOfEffect:{type:'cube',size:5},targetType:'point'},
  'flaming-sphere':{placementOnly:true,areaOfEffect:{type:'sphere',size:2.5},targetType:'point',saveAbility:'dex',saveSuccess:'half'},
  'lightning-lure':{range:'15 feet',targetType:'creature'},
  'primal-savagery':{range:'Touch',targetType:'creature'},
  'ice-storm':{damage:[{damageType:'bludgeoning',atSlotLevel:{4:'2d8',5:'3d8',6:'4d8',7:'5d8',8:'6d8',9:'7d8'}},{damageType:'cold',atSlotLevel:{4:'4d6'}}]},
  'flame-strike':{damage:[{damageType:'fire',atSlotLevel:{5:'4d6'}},{damageType:'radiant',atSlotLevel:{5:'4d6'}}]},
  disintegrate:{areaOfEffect:null,targetType:'creature',damage:[{damageType:'force',atSlotLevel:{6:'10d6 + 40',7:'13d6 + 40',8:'16d6 + 40',9:'19d6 + 40'}}]},
  'meteor-swarm':{damage:[{damageType:'fire',atSlotLevel:{9:'20d6'}},{damageType:'bludgeoning',atSlotLevel:{9:'20d6'}}]},
  'spirit-guardians':{areaOfEffect:{type:'sphere',size:15},saveAbility:'wis',saveSuccess:'half',damage:[{damageType:'radiant',atSlotLevel:{3:'3d8',4:'4d8',5:'5d8',6:'6d8',7:'7d8',8:'8d8',9:'9d8'}}]}
 };
 return {...source,...fixes[id]};
}
