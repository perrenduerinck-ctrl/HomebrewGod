import {mobilityMemory} from './mobility-spells.mjs';
import {getDefaultSpellById} from '../../data/defaultSpells.js';
import {LEVEL_ONE_OUTLINE_PROFILES,LEVEL_ONE_OUTLINE_FOLLOW_UPS} from '../../data/levelOneOutlineProfiles.js';
import {getCharacterSpellSlotOptions} from '../../combat/characterCombatCommands.js';
import {createSpellOutcomeRequest} from '../../spells/spellOutcomes.js';
import {createTemplateGeometry} from '../../battleMap/templateGeometry.js';
export function outlineMemory({phased=false,catalog=false,slotLevel=1}={}){
 const f=mobilityMemory(),spell=catalog?getDefaultSpellById('faerie-fire'):{...getDefaultSpellById('faerie-fire'),id:'custom-faerie-outline',name:'Custom faerie outline',behavior:{version:1,family:'buff-defense',presets:['outline-on-save'],params:{outline:LEVEL_ONE_OUTLINE_PROFILES['faerie-fire'],maxTargets:24}}},source=f.read('characters','caster');source.magic.spellSources[0].selectedSpellIds.push(spell.id);source.magic.spellSources[0].spellStates[spell.id]={known:true,prepared:true};const slot=getCharacterSpellSlotOptions(source,spell).find(s=>s.kind==='normal'&&s.level===slotLevel&&s.castingSourceId==='druid'),geometry=createTemplateGeometry({shape:'cube',anchor:{x:300,y:100},sizeFeet:20,heightFeet:20,elevationFeet:0,pixelsPerSquare:50,feetPerSquare:5});
 if(phased&&!catalog)spell.behavior.params.followUps=LEVEL_ONE_OUTLINE_FOLLOW_UPS['faerie-fire'];
 const create=(extra={})=>createSpellOutcomeRequest({id:'outline-cast',spell,slot,casterToken:f.caster,tokens:[f.caster,f.target],target:{affectedTokens:[f.target],geometry,outlineColor:'blue'},mapId:'map',castingContext:{worldTime:f.read().worldTime,initiative:f.read().initiativeState},areaMetrics:{width:1000,height:1000,pixelsPerSquare:50,feetPerSquare:5,tokenPixels:50},...extra});
 return {...f,spell,slot,geometry,create,pay:(r=create())=>f.pay(r,spell,slot),apply:(extra={})=>f.apply({requestId:'outline-cast',decisions:{[f.target.id]:{outcome:'failed-save'}},...extra})};
}
