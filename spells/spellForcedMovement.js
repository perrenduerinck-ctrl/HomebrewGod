import {normalizeMapObject,mapObjectMatchesContext} from '../battleMap/objectModel.js';
const sizes=Object.freeze({tiny:2.5,small:5,medium:5,large:10,huge:15,gargantuan:20});
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const position=p=>p&&finite(p.x)&&p.x>=0&&p.x<=100&&finite(p.y)&&p.y>=0&&p.y<=100&&(!Object.hasOwn(p,'elevation')||finite(p.elevation)&&Math.abs(p.elevation)<=10000);
export function captureSpellMovementOrigin(token={}){if(token.x==null||token.x===''||token.y==null||token.y==='')return null;const p={x:Number(token.x),y:Number(token.y),elevation:Number(token.elevation)||0};if(!position(p))return null;const size=spellMovementCreatureSize({},token);return {...p,...(size?{sizeCategory:size}:{})};}
export function validSpellForcedMovementCapture(c){return Boolean(c&&validForcedMovementProfile(c.profile)&&(c.origin===null||position(c.origin))&&(c.scale===null||validForcedMovementScale(c.scale)));}
export function validRandomMovementProfile(p){return Boolean(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===7&&Object.keys(p).every(k=>['version','direction','when','distanceFeet','minimumSpeedFeet','blocked','opportunityAttacks'].includes(k))&&p.version===2&&p.direction==='random-cardinal'&&p.when==='failed-save'&&Number.isInteger(p.distanceFeet)&&p.distanceFeet>=1&&p.distanceFeet<=100&&p.minimumSpeedFeet===p.distanceFeet&&p.blocked==='stay'&&p.opportunityAttacks===false);}
export function validReactionMovementProfile(p){return Boolean(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===6&&Object.keys(p).every(k=>['version','direction','when','distance','reaction','opportunityAttacks'].includes(k))&&p.version===3&&p.direction==='safe-away'&&p.when==='failed-save'&&p.distance==='speed'&&p.reaction===true&&p.opportunityAttacks==='dm-reviewed');}
export function validForcedMovementProfile(p){if(p?.version===3)return validReactionMovementProfile(p);if(p?.version===2)return validRandomMovementProfile(p);return Boolean(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).every(k=>['version','direction','when','distanceFeet','maximumSize','optional','path'].includes(k))&&(p.path===undefined||p.path==='spatial'&&p.direction==='pull')&&p.version===1&&['push','pull'].includes(p.direction)&&['hit','failed-save','always'].includes(p.when)&&Number.isInteger(p.distanceFeet)&&p.distanceFeet>=1&&p.distanceFeet<=1000&&(!p.maximumSize||Object.hasOwn(sizes,p.maximumSize))&&(!Object.hasOwn(p,'optional')||typeof p.optional==='boolean'));}
export function spellMovementDistance(profile,choice){
 const selected=profile.optional===true?choice??profile.distanceFeet:profile.distanceFeet;
 if(typeof selected==='string'&&!selected.trim()||!['number','string'].includes(typeof selected)||!Number.isFinite(Number(selected))||Number(selected)<0||Number(selected)>profile.distanceFeet)throw Error('Choose a distance within the spell movement limit.');
 return Number(selected);
}
export function captureForcedMovementScale(metrics={}){
 const {width,height,pixelsPerSquare,feetPerSquare}=metrics;
 if(![width,height,pixelsPerSquare,feetPerSquare].every(v=>finite(v)&&v>0)||width>100000||height>100000||pixelsPerSquare>10000||feetPerSquare>1000)return null;
 const scale={feetPerPercentX:width/100/pixelsPerSquare*feetPerSquare,feetPerPercentY:height/100/pixelsPerSquare*feetPerSquare};return validForcedMovementScale(scale)?scale:null;
}
export function validForcedMovementScale(s){return Boolean(s&&['feetPerPercentX','feetPerPercentY'].every(k=>finite(s[k])&&s[k]>0&&s[k]<=10000));}
export function spellMovementCreatureSize(actor={},token={}){
 for(const v of [token.sizeCategory,token.creatureSize,actor.size,actor.creatureSize,actor.species?.size]){const size=String(v||'').toLowerCase().match(/^(tiny|small|medium|large|huge|gargantuan)\b/)?.[1];if(size)return size;}return '';
}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function hull(points){const sorted=points.toSorted((a,b)=>a.x-b.x||a.y-b.y),lower=[],upper=[];for(const p of sorted){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=1e-9)lower.pop();lower.push(p);}for(const p of sorted.toReversed()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=1e-9)upper.pop();upper.push(p);}return [...lower.slice(0,-1),...upper.slice(0,-1)];}
function expandedObjectPolygon(object,scale,half){
 const t=object.transform,c={x:t.x*scale.feetPerPercentX,y:t.y*scale.feetPerPercentY},angle=t.rotation*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),points=[];
 for(const sx of [-1,1])for(const sy of [-1,1]){const x=sx*t.width*scale.feetPerPercentX/2,y=sy*t.height*scale.feetPerPercentY/2;for(const dx of [-half,half])for(const dy of [-half,half])points.push({x:c.x+x*cos-y*sin+dx,y:c.y+x*sin+y*cos+dy});}return hull(points);
}
function entersPolygon(start,end,polygon){
 let enter=0,leave=1;for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],epsilon=Math.hypot(b.x-a.x,b.y-a.y)*1e-7,from=cross(a,b,start)-epsilon,to=cross(a,b,end)-epsilon,delta=to-from;if(Math.abs(delta)<1e-10){if(from<0)return null;continue;}const t=-from/delta;if(delta>0)enter=Math.max(enter,t);else leave=Math.min(leave,t);if(enter>leave+1e-9)return null;}return enter>=0&&enter<=1&&leave>=0?Math.max(0,enter):null;
}
// Geometry uses a captured map scale, never the current browser's zoom. The
// swept footprint stops at physical map objects, including rotated doors. Sight
// walls are not silently treated as physical walls. Unmodeled facts need a DM.
export function proposeSpellForcedMovement({profile,origin,target,scale,objects=[],context={},distanceFeet=profile?.distanceFeet,sourceSize='',targetSize='',directionRoll}={}){
 if(profile?.version===3)throw Error('Review this speed-based reaction route before using the ordinary movement proposal.');
 if(sourceSize&&!Object.hasOwn(sizes,sourceSize)||targetSize&&!Object.hasOwn(sizes,targetSize))throw new Error('Confirm a supported creature footprint.');
 if(!validForcedMovementProfile(profile))throw new Error('Choose a valid forced-movement preset.');
 if(profile.version===2&&(!Number.isInteger(directionRoll)||directionRoll<1||directionRoll>4||distanceFeet!==profile.distanceFeet))throw Error('Random movement requires one d4 direction and its complete preset distance.');
 if(!position(origin)||!position(target)||!validForcedMovementScale(scale))throw new Error('Confirm the cast origin, target position and map scale before moving the creature.');
 if(!finite(distanceFeet)||distanceFeet<0||distanceFeet>profile.distanceFeet)throw new Error('Choose a distance within the spell movement limit.');
 if(!Array.isArray(objects)||objects.length>300)throw new Error('Review this route with the DM; there are too many map objects to check together.');
 const cardinal=profile.version===2?[null,{x:0,y:-1,name:'north'},{x:0,y:1,name:'south'},{x:1,y:0,name:'east'},{x:-1,y:0,name:'west'}][directionRoll]:null;
 const size=targetSize||spellMovementCreatureSize({},target),source=sourceSize||spellMovementCreatureSize({},origin),half=(sizes[size]||5)/2,from={x:target.x,y:target.y,elevation:Number(target.elevation)||0},start={x:from.x*scale.feetPerPercentX,y:from.y*scale.feetPerPercentY},sourcePoint={x:origin.x*scale.feetPerPercentX,y:origin.y*scale.feetPerPercentY},dx=cardinal?cardinal.x:start.x-sourcePoint.x,dy=cardinal?cardinal.y:start.y-sourcePoint.y,dz=from.elevation-(Number(origin.elevation)||0),length=Math.hypot(dx,dy,...(profile.path==='spatial'?[dz]:[])),reviews=[];
 if(!size)reviews.push('Confirm the target footprint; a 5-foot footprint is shown.');
 if(from.elevation!==(Number(origin.elevation)||0)||from.elevation!==0)reviews.push('Confirm elevation, support and whether the route is blocked at this height.');
 if(profile.maximumSize){if(!size)reviews.push('Confirm that this creature is no larger than '+profile.maximumSize+'.');else if(sizes[size]>sizes[profile.maximumSize])return {status:'ineligible',from,to:{...from},distanceFeet:0,requestedDistanceFeet:distanceFeet,reviews,reason:'The creature exceeds this spell’s size limit.'};}
 if(length<1e-8)return {status:'needs-direction',from,to:{...from},distanceFeet:0,requestedDistanceFeet:distanceFeet,reviews,reason:'The caster and target share a position. The DM must choose the direction.'};
 let distance=distanceFeet;if(profile.direction==='pull'){if(!source)reviews.push('Confirm the caster footprint; a 5-foot footprint is shown.');distance=Math.min(distance,Math.max(0,length-half-(sizes[source]||5)/2));}
 const sign=cardinal||profile.direction==='push'?1:-1,vector={x:dx/length*sign*distance,y:dy/length*sign*distance,z:profile.path==='spatial'?dz/length*sign*distance:0},end={x:start.x+vector.x,y:start.y+vector.y};let fraction=1,reason='';
 const limits={x:100*scale.feetPerPercentX,y:100*scale.feetPerPercentY};for(const axis of ['x','y']){if(start[axis]<half-1e-7||start[axis]>limits[axis]-half+1e-7){fraction=0;reason='The footprint begins outside the map. Review the position with the DM.';break;}if(vector[axis]>0){const t=(limits[axis]-half-start[axis])/vector[axis];if(t<fraction){fraction=Math.max(0,t);reason='Stopped at the map boundary.';}}else if(vector[axis]<0){const t=(half-start[axis])/vector[axis];if(t<fraction){fraction=Math.max(0,t);reason='Stopped at the map boundary.';}}}
 for(const raw of objects){const object=normalizeMapObject(raw,raw?.id);if(!object.blocksMovement||object.stateId==='destroyed'||!mapObjectMatchesContext(object,context))continue;const enter=entersPolygon(start,end,expandedObjectPolygon(object,scale,half));if(enter!=null&&enter<=fraction){fraction=Math.max(0,enter-(distance?0.0001/distance:0));reason='Stopped before a physical barrier.';}}
 if(cardinal&&fraction<1-1e-9)return {status:'blocked',from,to:{...from},attemptedTo:{x:end.x/scale.feetPerPercentX,y:end.y/scale.feetPerPercentY,elevation:from.elevation},distanceFeet:0,requestedDistanceFeet:distanceFeet,shortened:false,reviews,reason:'The rolled route is blocked; the creature stays in place.',requiresRouteConfirmation:true,direction:cardinal.name,directionRoll,opportunityAttacks:false};
 const actual=distance*fraction,to={x:(start.x+vector.x*fraction)/scale.feetPerPercentX,y:(start.y+vector.y*fraction)/scale.feetPerPercentY,elevation:from.elevation+vector.z*fraction};if(profile.direction==='pull'&&distance<distanceFeet&&!reason)reason='Stopped beside the caster’s footprint.';
 return {status:actual>1e-7?'ready':'blocked',from,to,distanceFeet:Math.round(actual*10000)/10000,requestedDistanceFeet:distanceFeet,shortened:actual<distanceFeet-0.0001,reviews,reason,requiresRouteConfirmation:true,...(cardinal?{direction:cardinal.name,directionRoll,opportunityAttacks:false}:{})};
}
