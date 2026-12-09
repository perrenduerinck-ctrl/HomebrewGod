import {visibleRepeatAttackMarkers} from '../spells/spellRepeatAttackMarkers.js';
import {elevationToVisualPixels,formatElevation} from './elevation.js?v=2d5-vfx-polish-20260902';
import {getTokenDepthSortValue} from '../vfx/effectLayers.js';

const styles=`
.hg-spell-weapon-layer{display:contents;pointer-events:none}
.hg-spell-weapon-marker{position:absolute;width:32px;height:32px;transform:translate(-50%,-50%);pointer-events:none;display:grid;place-items:center;color:#f0eaff}
.hg-spell-weapon-symbol{display:grid;place-items:center;width:30px;height:30px;border:2px solid #a894ff;border-radius:50%;background:#211a3ee8;box-shadow:0 0 13px #a88cff80;font-size:21px;line-height:1}
.hg-spell-weapon-label{position:absolute;bottom:34px;left:50%;transform:translateX(-50%);max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 5px;border-radius:5px;background:#151223df;color:#f2edff;font:600 10px/1.3 system-ui}
`;

// These position annotations share token anchors and elevation projection.
// They sit above creatures so an overlapping weapon remains visible, and use
// token depth order among annotations. They never become creature tokens.
export function renderSpellWeaponMarkers({layer,room={},mapId='',sceneId='',floorId='',worldTime,onError=()=>{}}={}){
 if(!layer)return;
 const document=layer.ownerDocument;
 if(!document.getElementById('spellWeaponMarkerStyles')){const style=document.createElement('style');style.id='spellWeaponMarkerStyles';style.textContent=styles;document.head.append(style);}
 let root=layer.querySelector('[data-spell-weapon-layer]');
 if(!root){root=document.createElement('div');root.dataset.spellWeaponLayer='';root.className='hg-spell-weapon-layer';layer.append(root);}
 let markers=[];
 try{markers=visibleRepeatAttackMarkers(room,{mapId,sceneId,floorId,worldTime});}catch(error){onError(error);}
 const wanted=new Set(markers.map(marker=>marker.id));for(const child of [...root.children])if(!wanted.has(child.dataset.spellWeaponMarker))child.remove();
 for(const marker of markers){
  let element=[...root.children].find(child=>child.dataset.spellWeaponMarker===marker.id);
  if(!element){element=document.createElement('div');element.className='hg-spell-weapon-marker';element.dataset.spellWeaponMarker=marker.id;element.setAttribute('role','img');const symbol=document.createElement('span');symbol.className='hg-spell-weapon-symbol';symbol.textContent='⚔';symbol.setAttribute('aria-hidden','true');const label=document.createElement('span');label.className='hg-spell-weapon-label';element.append(symbol,label);root.append(element);}
  element.dataset.spellWeaponRevision=String(marker.revision);element.dataset.spellWeaponElevation=String(marker.point.elevation);element.style.left=marker.point.x+'%';element.style.top=marker.point.y+'%';element.style.translate='0 '+(-elevationToVisualPixels(marker.point.elevation))+'px';element.style.zIndex=String(10000+getTokenDepthSortValue({y:marker.point.y*10,elevation:marker.point.elevation}));element.lastChild.textContent=marker.spellName;element.setAttribute('aria-label',marker.spellName+' spell weapon · '+formatElevation(marker.point.elevation));
 }
 return markers.length;
}
