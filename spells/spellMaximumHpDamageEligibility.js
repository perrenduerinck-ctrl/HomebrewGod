import {getDiseaseImmunityContext} from '../effects/diseaseImmunity.js';
import {validMaximumHpDamageProfile} from './spellMaximumHpDamage.js';

export function maximumHpDamageEligibility(profile,{actor=null,actorKey='',token=null,choice}={}){
  if(!validMaximumHpDamageProfile(profile))throw Error('Review the saved maximum-HP damage rules.');
  if(profile.diseaseImmunity==='not-applicable')return {needsReview:false,immune:false,source:'not-applicable',note:''};
  const fact=getDiseaseImmunityContext({actor,actorKey,token});
  if(fact.status!=='review')return {needsReview:false,immune:fact.immune,source:'current-creature',note:fact.immune?'Disease immunity prevents this spell.':''};
  if(!['immune','susceptible'].includes(choice))return {needsReview:true,immune:null,source:'unknown',note:fact.reason};
  return {needsReview:false,immune:choice==='immune',source:'dm-review',note:choice==='immune'?'DM confirmed disease immunity; this spell has no effect.':'DM confirmed this creature is not immune to disease.'};
}
